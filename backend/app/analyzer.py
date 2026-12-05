"""Analysis pipeline: redact -> Gemini -> validate and ground evidence -> respond.

Falls back to clearly labelled demo mode (rule-based) when there is no API key
or the AI call fails. Messages are never written to disk or logs; only a hash
of the redacted text is kept in a small in-memory cache.
"""

from __future__ import annotations

import hashlib
import logging
import re
from collections import OrderedDict

from .config import Settings
from .gemini_client import GeminiAnalyzer, GeminiError
from .redact import redact
from .rules import analyze_with_rules
from .schemas import AiAnalysis, AnalysisResponse
from .tactics import LOW_RISK_REPORTING_ADVICE, REPORTING_ADVICE, TACTICS, risk_level_for

log = logging.getLogger("scamsathi")

_PLACEHOLDER = re.compile(r"\[(EMAIL|UPI_ID|CARD_NUMBER|PHONE|AADHAAR|PAN|ACCOUNT_NUMBER|CODE)\]")
_QUOTES = str.maketrans({"‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-"})
_HELPLINE = re.compile(r"1930|cybercrime\.gov\.in", re.IGNORECASE)
_SEVERITY_ORDER = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.translate(_QUOTES)).strip().lower().strip(" .,!?\"'")


def evidence_is_grounded(evidence: str, source: str) -> bool:
    """True when the quoted evidence really appears in the submitted message.

    Masked placeholders and "..." gaps are allowed: every remaining fragment
    of meaningful length must appear in the source text.
    """
    norm_source = _normalize(_PLACEHOLDER.sub(" ", source))
    pieces = re.split(r"\.\.\.|…", _PLACEHOLDER.sub("...", evidence))
    fragments = [_normalize(p) for p in pieces]
    fragments = [f for f in fragments if len(f) >= 4]
    return bool(fragments) and all(f in norm_source for f in fragments)


def _clean_list(items: list[str], limit: int) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        text = item.strip()
        key = text.lower()
        if text and key not in seen:
            seen.add(key)
            out.append(text)
    return out[:limit]


def build_response_from_ai(ai: AiAnalysis, redacted_text: str, model: str) -> dict:
    score = max(0, min(100, int(ai.riskScore)))
    level = risk_level_for(score)

    tactics: list[dict] = []
    used: set[str] = set()
    for t in ai.manipulationTactics:
        evidence = t.evidence.strip().strip('"')
        if t.tactic in used or not evidence:
            continue
        used.add(t.tactic)
        tactics.append(
            {
                "id": t.tactic,
                "name": TACTICS[t.tactic]["name"],
                "evidence": evidence,
                "explanation": t.explanation.strip(),
                "severity": t.severity,
                "evidenceVerified": evidence_is_grounded(evidence, redacted_text),
            }
        )
    # Strongest, verified evidence first.
    tactics.sort(key=lambda t: (not t["evidenceVerified"], _SEVERITY_ORDER[t["severity"]]))

    actions = _clean_list(ai.recommendedActions, 5)
    if score >= 60 and not any(_HELPLINE.search(a) for a in actions):
        actions = actions[:4] + ["If you have shared details or paid money, call 1930 or report at cybercrime.gov.in."]
    if not actions:
        actions = ["Never share an OTP, UPI PIN, CVV or password with anyone."]

    category = ai.scamCategory.strip() or ("No Clear Scam Indicators" if score < 30 else "Other Suspicious Message")
    if score < 30 and not tactics:
        category = "No Clear Scam Indicators"

    return {
        "riskScore": score,
        "riskLevel": level,
        "scamCategory": category,
        "summary": ai.summary.strip(),
        "isSuspicious": score >= 30,
        "insufficientContent": ai.insufficientContent,
        "manipulationTactics": tactics,
        "redFlags": _clean_list(ai.redFlags, 6),
        "recommendedActions": actions,
        "reportingAdvice": REPORTING_ADVICE if score >= 30 else LOW_RISK_REPORTING_ADVICE,
        "limitations": ai.limitations.strip(),
        "engine": "gemini",
        "model": model,
        "notice": None,
    }


class Analyzer:
    def __init__(self, settings: Settings, gemini: GeminiAnalyzer | None = None, cache_size: int = 128) -> None:
        self._settings = settings
        self._gemini = gemini
        if self._gemini is None and settings.ai_enabled:
            self._gemini = GeminiAnalyzer(settings.gemini_api_key, settings.gemini_model, settings.gemini_timeout_seconds)
        self._cache: OrderedDict[str, dict] = OrderedDict()
        self._cache_size = cache_size

    @property
    def ai_enabled(self) -> bool:
        return self._gemini is not None

    def _cache_get(self, key: str) -> dict | None:
        if key in self._cache:
            self._cache.move_to_end(key)
            return self._cache[key]
        return None

    def _cache_set(self, key: str, value: dict) -> None:
        self._cache[key] = value
        self._cache.move_to_end(key)
        while len(self._cache) > self._cache_size:
            self._cache.popitem(last=False)

    async def analyze(self, message: str, channel: str = "auto", category_hint: str | None = None) -> AnalysisResponse:
        redacted, redactions = redact(message)

        if self._gemini is None:
            demo = analyze_with_rules(redacted)
            demo.update(
                engine="demo",
                model=None,
                notice="Demo mode: no Gemini API key is configured, so this result comes from built-in scam-phrase rules, not live AI.",
            )
            return AnalysisResponse(**demo, redactions=redactions)

        key = hashlib.sha256(f"{channel}\0{category_hint or ''}\0{redacted}".encode()).hexdigest()
        cached = self._cache_get(key)
        if cached is not None:
            return AnalysisResponse(**cached, redactions=redactions, cached=True)

        try:
            ai = await self._gemini.analyze(redacted, channel, category_hint)
            result = build_response_from_ai(ai, redacted, self._gemini.model)
        except GeminiError as exc:
            log.warning("Gemini unavailable, falling back to demo rules: %s", exc)
            demo = analyze_with_rules(redacted)
            demo.update(
                engine="demo",
                model=None,
                notice=f"{exc} Showing a backup result from built-in scam-phrase rules instead. This is not a live AI result.",
            )
            return AnalysisResponse(**demo, redactions=redactions)

        self._cache_set(key, result)  # only successful AI results are cached
        return AnalysisResponse(**result, redactions=redactions)
