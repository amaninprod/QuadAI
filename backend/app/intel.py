"""Scam Intelligence: a structured, evidence-checked report from a message or conversation.

Every finding carries a status. "observed" survives only if its quote is really in
the (masked) material; otherwise it is downgraded to "inferred" and labelled as such.
"""

from __future__ import annotations

import hashlib
import logging
import re

from .analyzer import _clean_list, _clip, _TTLCache, clamp_score, evidence_in_text, generate_with_fallback
from .config import settings
from .demo import _RULES, _sentence_around, demo_analysis
from .prompt import INTEL_SYSTEM_PROMPT, build_intel_prompt
from .redact import redact
from .scambait import _IDENTITY, _NEXT_MOVE, _analysis_hint, _plain_move
from .schemas import (
    AiIntel,
    IntelClassification,
    IntelIdentity,
    IntelItem,
    IntelPrediction,
    IntelReport,
    IntelRequest,
    IntelStep,
    IntelTactic,
    IntelThreat,
    IntelUrgency,
)
from .tactics import TACTICS, risk_level_for

logger = logging.getLogger("scamsathi.intel")

MAX_MATERIAL_CHARS = 8000
_cache = _TTLCache(max_items=256, ttl_seconds=1800)

_SENSITIVE_ITEMS: list[tuple[str, re.Pattern[str]]] = [
    ("OTP", re.compile(r"\b(otp|one time password)\b", re.I)),
    ("UPI PIN", re.compile(r"\bupi pin\b", re.I)),
    ("CVV", re.compile(r"\bcvv\b", re.I)),
    ("Password", re.compile(r"\bpassword\b", re.I)),
    ("Aadhaar", re.compile(r"\baadha+r\b", re.I)),
    ("PAN", re.compile(r"\bpan( card)?\b", re.I)),
    ("Bank account", re.compile(r"\b(bank account|account (number|details))\b", re.I)),
    ("Card details", re.compile(r"\b(card (number|details)|debit card|credit card)\b", re.I)),
    ("Remote access", re.compile(r"\b(anydesk|teamviewer|quick ?support|screen ?shar\w*|apk)\b", re.I)),
]


def _checked(status: str, evidence: str, text: str) -> tuple[str, str | None]:
    """Applies the evidence rules to one finding."""
    evidence = _clip(evidence, 220)
    if status == "observed":
        if evidence_in_text(evidence, text):
            return "observed", evidence
        return ("inferred", f"Not an exact quote: {evidence}") if evidence else ("unknown", None)
    if status == "inferred" and evidence:
        return "inferred", evidence
    return "unknown", None


def _material(body: IntelRequest) -> str:
    if body.conversation:
        lines = [f"{'Scammer' if t.role == 'scammer' else 'User'}: {t.text}" for t in body.conversation]
        raw = "\n".join(lines)
        if body.text.strip() and body.text.strip() not in raw:
            raw = f"Original message: {body.text.strip()}\n{raw}"
    else:
        raw = body.text.strip()
    return raw[-MAX_MATERIAL_CHARS:]


def _xray_score(analysis: dict) -> int | None:
    score = analysis.get("riskScore") if isinstance(analysis, dict) else None
    return clamp_score(score) if isinstance(score, (int, float)) else None


def _from_ai(ai: AiIntel, text: str, model: str, xray_score: int | None) -> IntelReport:
    score = xray_score if xray_score is not None else clamp_score(ai.riskScore)
    id_status, id_evidence = _checked(ai.identityStatus, ai.identityEvidence, text)
    identity_value = _clip(ai.impersonatedIdentity, 100) or None

    def items(raw) -> list[IntelItem]:
        out = []
        for entry in raw[:8]:
            status, evidence = _checked(entry.status, entry.evidence, text)
            if _clip(entry.item, 60):
                out.append(IntelItem(item=_clip(entry.item, 60), status=status, evidence=evidence))
        return out

    threats = []
    for entry in ai.threatsAndPromises[:8]:
        status, evidence = _checked(entry.status, entry.evidence, text)
        threats.append(IntelThreat(type=entry.type, text=_clip(entry.text, 160), status=status, evidence=evidence))
    urgency = []
    for entry in ai.urgency[:6]:
        status, evidence = _checked(entry.status, entry.evidence, text)
        urgency.append(IntelUrgency(text=_clip(entry.text, 160), status=status, evidence=evidence))

    tactics, seen = [], set()
    for entry in ai.tactics:
        if entry.tactic in TACTICS and entry.tactic not in seen:
            seen.add(entry.tactic)
            verified = evidence_in_text(entry.evidence, text)
            tactics.append(
                IntelTactic(
                    id=entry.tactic,
                    name=TACTICS[entry.tactic]["name"],
                    evidence=_clip(entry.evidence, 220),
                    status="observed" if verified else "inferred",
                )
            )

    timeline = [
        IntelStep(
            step=i,
            actor=step.actor,
            summary=_clip(step.summary, 160),
            evidence=_clip(step.evidence, 220) if evidence_in_text(step.evidence, text) else None,
        )
        for i, step in enumerate(ai.timeline[:8], start=1)
    ]

    return IntelReport(
        executiveSummary=_clip(ai.executiveSummary, 600),
        classification=IntelClassification(
            category=_clip(ai.category, 60) or "Other Suspicious Message",
            riskLevel=risk_level_for(score),
            riskScore=score,
            confidence=ai.confidence,
        ),
        impersonatedIdentity=IntelIdentity(
            value=identity_value if id_status != "unknown" else None,
            status=id_status if identity_value else "unknown",
            evidence=id_evidence if identity_value else None,
        ),
        sensitiveInfoRequested=items(ai.sensitiveInfoRequested),
        paymentRequests=items(ai.paymentRequests),
        threatsAndPromises=threats,
        urgency=urgency,
        tactics=tactics,
        timeline=timeline,
        predictedNextAction=IntelPrediction(
            text=_plain_move(_clip(ai.predictedNextAction, 160)) or "More pressure to act quickly",
            rationale=_clip(ai.predictedRationale, 240),
        ),
        recommendedActions=_clean_list(ai.recommendedActions, 5, 240),
        evidenceSummary=_clean_list(ai.evidenceSummary, 6, 200),
        engine="gemini",
        model=model,
    )


def _offline(text: str, body: IntelRequest, xray_score: int | None) -> IntelReport:
    ai = demo_analysis(text)
    score = xray_score if xray_score is not None else ai.riskScore

    def first(pattern: re.Pattern[str]) -> str | None:
        match = pattern.search(text)
        return _sentence_around(text, match.start(), match.end()) if match else None

    sensitive = [
        IntelItem(item=name, status="observed", evidence=quote)
        for name, pattern in _SENSITIVE_ITEMS
        if (quote := first(pattern))
    ]
    pay_quote = first(_RULES["financial_pressure"][2])
    threat_quote = first(_RULES["fear_induction"][2])
    promise_quote = first(_RULES["reward_greed"][2])
    urgency_quote = first(_RULES["artificial_urgency"][2])
    identity = _IDENTITY.search(text)

    if body.conversation:
        steps = [
            IntelStep(
                step=i,
                actor="scammer" if t.role == "scammer" else "victim",
                summary=_clip(" ".join(redact(t.text)[0].split()[:14]), 160),
            )
            for i, t in enumerate(body.conversation[:8], start=1)
        ]
    else:
        steps = [IntelStep(step=1, actor="scammer", summary="Scammer sends the message.")]

    return IntelReport(
        executiveSummary=ai.summary,
        classification=IntelClassification(
            category=ai.scamCategory,
            riskLevel=risk_level_for(score),
            riskScore=score,
            confidence="MEDIUM" if ai.riskScore >= 60 else "LOW",
        ),
        impersonatedIdentity=IntelIdentity(
            value=_clip(identity.group(1), 100) if identity else None,
            status="observed" if identity else "unknown",
            evidence=_clip(identity.group(0), 220) if identity else None,
        ),
        sensitiveInfoRequested=sensitive,
        paymentRequests=[IntelItem(item="Payment demand", status="observed", evidence=pay_quote)] if pay_quote else [],
        threatsAndPromises=[
            *([IntelThreat(type="threat", text="Threat", status="observed", evidence=threat_quote)] if threat_quote else []),
            *([IntelThreat(type="promise", text="Promise", status="observed", evidence=promise_quote)] if promise_quote else []),
        ],
        urgency=[IntelUrgency(text="Pressure to act now", status="observed", evidence=urgency_quote)] if urgency_quote else [],
        tactics=[
            IntelTactic(id=t.tactic, name=TACTICS[t.tactic]["name"], evidence=t.evidence, status="observed")
            for t in ai.manipulationTactics
        ],
        timeline=steps,
        predictedNextAction=IntelPrediction(
            text=_NEXT_MOVE.get(ai.scamCategory, "More pressure to act quickly"),
            rationale="Typical next step for this scam pattern (rule-based prediction).",
        ),
        recommendedActions=ai.recommendedActions,
        evidenceSummary=[f"{TACTICS[t.tactic]['name']}: “{t.evidence}”" for t in ai.manipulationTactics][:6],
        engine="demo",
        model=None,
    )


async def build_report(body: IntelRequest) -> IntelReport:
    text = redact(_material(body))[0]
    xray_score = _xray_score(body.scamAnalysis)
    if not settings.ai_enabled:
        return _offline(text, body, xray_score)

    key = hashlib.sha256(repr((body.source, text, xray_score)).encode()).hexdigest()
    cached = _cache.get(key)
    if cached is not None:
        return cached

    try:
        ai, model = await generate_with_fallback(
            build_intel_prompt(text, body.source, _analysis_hint(body.scamAnalysis)),
            system=INTEL_SYSTEM_PROMPT,
            schema=AiIntel,
            chain=[(settings.gemini_model, None), *settings.gemini_fallback_models],
            total_timeout_seconds=settings.gemini_timeout_seconds + 2,
        )
    except Exception as exc:
        logger.warning("Intel report fell back to offline rules: %s %s", type(exc).__name__, getattr(exc, "code", ""))
        return _offline(text, body, xray_score)

    report = _from_ai(ai, text, model, xray_score)
    _cache.set(key, report)
    return report
