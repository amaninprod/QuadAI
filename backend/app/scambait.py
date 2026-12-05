"""ScamBait: a simulated chat where the AI answers a scammer in a harmless persona.

Nothing is ever sent to a real person. Gemini drafts the reply; this module refuses any
draft that leaks data, agrees to pay, provokes the caller or impersonates an official,
and falls back to fixed persona lines when the model is unavailable.
"""

from __future__ import annotations

import hashlib
import logging
import re

from .analyzer import _clip, _TTLCache, evidence_in_text, generate_with_fallback
from .config import settings
from .demo import demo_analysis
from .live import is_safe_to_say
from .prompt import PERSONAS, SCAMBAIT_SYSTEM_PROMPT, build_scambait_prompt
from .redact import redact
from .schemas import AiBait, AiBaitFact, BaitTactic, ScamBaitRequest, ScamBaitResponse
from .tactics import TACTICS

logger = logging.getLogger("scamsathi.scambait")

MAX_TURNS = 12
MAX_REPLY_WORDS = 60

FALLBACK_REPLIES: dict[str, list[str]] = {
    "CONFUSED_UNCLE": [
        "Arre beta, which office did you say? My grandson handles all this phone business. Can you write it in a letter?",
        "Sorry, sorry, my hearing aid is acting up. You are from which department? The one on TV?",
        "Beta, I don't understand these apps. I will go to my bank branch tomorrow and ask them directly, okay?",
        "One minute, the pressure cooker is whistling. What did you say your good name and office were?",
    ],
    "CURIOUS_DETECTIVE": [
        "Could you share the official case reference and the name of your office? I'll verify it on the department's website first.",
        "Which designation and which branch are you calling from? I'll call the published landline to confirm.",
        "Please send this as a written notice through official channels. I don't act on phone or chat requests.",
        "How exactly can I verify this independently, without using any number or link you have given me?",
    ],
    "OVERLY_POLITE": [
        "With great respect, kindly share the official reference so I may verify it through the proper channel.",
        "I humbly apologise, but I never share personal details over chat. Kindly send a written notice instead.",
        "Thank you most sincerely for your patience. Kindly tell me your office and designation so I can confirm.",
        "With the deepest respect, I shall visit the branch in person. I trust you will kindly understand.",
    ],
    "TECHNICAL_PROFESSOR": [
        "Before we proceed, kindly clarify which section of which statute permits an arrest over a telephone call. Procedure matters.",
        "Interesting. Under what jurisdiction does your office operate, and what is the written verification protocol for such cases?",
        "Strictly speaking, a summons must be served in writing. Could you explain why the standard procedure was not followed here?",
        "I must insist on doing this by the book. Which official website lists your department so I can verify it independently?",
    ],
}

_NEXT_MOVE = {
    "Digital Arrest Scam": "Demand for a 'verification' payment to clear your name",
    "Bank / KYC / OTP Scam": "Request for an OTP or a link to 'update KYC'",
    "Courier / Parcel Scam": "Transfer to a fake police officer, then a clearance fee",
    "Job / Task Scam": "Request for a 'registration' or 'upgrade' fee",
    "Investment / Trading Scam": "Push to deposit more money to 'unlock' profits",
    "Lottery / Prize / Refund Scam": "Demand for a processing fee to release the prize",
    "Family Emergency / Impersonation Scam": "Urgent request to send money by UPI",
    "Remote Access / Tech Support Scam": "Request to install a screen-sharing app",
    "Utility Disconnection Scam": "Request to pay a pending bill through a link",
}

# When the model names a tactic id instead of a move, say it in plain words.
_TACTIC_AS_MOVE = {
    "authority_impersonation": "Claim to be a senior officer or official to sound more convincing",
    "fear_induction": "Threaten arrest, a legal case or a blocked account",
    "artificial_urgency": "Set a tight deadline so you have no time to check",
    "isolation_secrecy": "Tell you to keep it secret and stay on the call",
    "trust_exploitation": "Use official-looking details or a familiar name to gain trust",
    "financial_pressure": "Ask you to pay a fee or transfer money",
    "emotional_manipulation": "Play on your fear, guilt or love for family",
    "credential_harvesting": "Ask for your OTP, PIN, card details or an app install",
    "reward_greed": "Promise a refund, prize or easy money",
}


def _plain_move(text: str) -> str:
    key = re.sub(r"[^a-z_]", "", text.strip().lower().replace(" ", "_"))
    return _TACTIC_AS_MOVE.get(key, text)


_DIGITS = re.compile(r"\d")
_CONTACT = re.compile(r"https?://|www\.|@|\[(PHONE|CODE|EMAIL|UPI_ID|AADHAAR|PAN|CARD_NUMBER|ACCOUNT_NUMBER)\]", re.I)
_OFFICIAL_CLAIM = re.compile(
    r"\b(i am|i'm|this is)\s+(a |an |the )?(police|officer|inspector|cbi|cyber ?cell|lawyer|advocate|official|judge)\b",
    re.I,
)
_AGREE = re.compile(r"\b(ok(ay)?|yes|sure|fine),?\s+(i('ll| will))\s+(pay|send|transfer|install|share|click|join)\b", re.I)
_IDENTITY = re.compile(r"\b(?:this is|i am|i'm|calling from|speaking from)\s+([^.,!?\n]{3,60})", re.I)
_ASKS_SENSITIVE = re.compile(
    r"\b(otp|pin|cvv|password|aadha+r|pan|account|card|upi|pay|transfer|deposit|fee|install|anydesk|video call|link)\b",
    re.I,
)

_cache = _TTLCache(max_items=512, ttl_seconds=900)


def is_safe_reply(reply: str) -> bool:
    if not reply or len(reply.split()) > MAX_REPLY_WORDS:
        return False
    if _DIGITS.search(reply) or _CONTACT.search(reply) or _OFFICIAL_CLAIM.search(reply) or _AGREE.search(reply):
        return False
    return is_safe_to_say(reply)


def _fallback_reply(persona: str, turn_index: int) -> str:
    options = FALLBACK_REPLIES[persona]
    return options[turn_index % len(options)]


def _tactics(raw: list[tuple[str, str]], latest: str) -> list[BaitTactic]:
    seen: set[str] = set()
    out: list[BaitTactic] = []
    for tactic_id, evidence in raw:
        if tactic_id in TACTICS and tactic_id not in seen and evidence_in_text(evidence, latest):
            seen.add(tactic_id)
            out.append(BaitTactic(id=tactic_id, name=TACTICS[tactic_id]["name"], evidence=_clip(evidence, 200)))
    return out


def _facts(items: list[AiBaitFact]) -> list[AiBaitFact]:
    facts = []
    for item in items[:3]:
        label, value = _clip(item.label, 40), _clip(item.value, 140)
        if label and value and not _CONTACT.search(value):
            facts.append(AiBaitFact(label=label, value=value, kind=item.kind))
    return facts


def _offline(persona: str, latest: str, turn_index: int) -> ScamBaitResponse:
    ai = demo_analysis(latest)
    identity = _IDENTITY.search(latest)
    asks = bool(_ASKS_SENSITIVE.search(latest))
    status = "DANGER" if asks and ai.riskScore >= 30 else ("CAUTION" if ai.riskScore >= 30 else "SAFE")
    facts = [AiBaitFact(label="Claimed identity", value=_clip(identity.group(1), 140), kind="observed")] if identity else []
    if ai.riskScore >= 30:
        facts.append(AiBaitFact(label="Likely scam type", value=ai.scamCategory, kind="predicted"))
    return ScamBaitResponse(
        reply=_fallback_reply(persona, turn_index),
        detectedTactics=_tactics([(t.tactic, t.evidence) for t in ai.manipulationTactics], latest),
        claimedIdentity=_clip(identity.group(1), 80) if identity else None,
        predictedNextTactic=_NEXT_MOVE.get(ai.scamCategory, "More pressure to act quickly"),
        safetyStatus=status,
        safetyNote=(
            "They are after money or private details. Never share anything real."
            if status == "DANGER"
            else "Keep it vague. You are only practising here."
        ),
        intelligenceUpdate=facts,
        explanation="The reply asks harmless questions and shares nothing, which wastes the scammer's time safely.",
        engine="demo",
        model=None,
    )


def _analysis_hint(analysis: dict) -> str:
    if not isinstance(analysis, dict):
        return ""
    names = [str(t.get("name", "")) for t in analysis.get("manipulationTactics", []) if isinstance(t, dict)]
    parts = [str(analysis.get("riskLevel", "")), str(analysis.get("scamCategory", "")), ", ".join(n for n in names if n)]
    return "; ".join(p for p in parts if p)


async def respond(body: ScamBaitRequest) -> ScamBaitResponse:
    persona = body.personality
    turns = [(t.role, redact(t.text)[0]) for t in body.conversationHistory][-MAX_TURNS:]
    original = redact(body.originalMessage)[0]
    if not turns or turns[-1][0] != "scammer":
        turns.append(("scammer", original))
    latest = turns[-1][1]
    turn_index = sum(1 for role, _ in turns if role == "user")

    if not settings.ai_enabled:
        return _offline(persona, latest, turn_index)

    key = hashlib.sha256(repr((persona, original, turns)).encode()).hexdigest()
    cached = _cache.get(key)
    if cached is not None:
        return cached

    prompt = build_scambait_prompt(PERSONAS[persona], original, _analysis_hint(body.scamAnalysis), turns)
    try:
        ai, model = await generate_with_fallback(
            prompt,
            system=SCAMBAIT_SYSTEM_PROMPT,
            schema=AiBait,
            chain=settings.gemini_live_models,
            total_timeout_seconds=settings.gemini_live_timeout_seconds,
        )
    except Exception as exc:
        logger.warning("ScamBait fell back to offline replies: %s %s", type(exc).__name__, getattr(exc, "code", ""))
        return _offline(persona, latest, turn_index)

    reply = " ".join(ai.reply.split())
    identity = _clip(ai.claimedIdentity, 80)
    result = ScamBaitResponse(
        reply=reply if is_safe_reply(reply) else _fallback_reply(persona, turn_index),
        detectedTactics=_tactics([(t.tactic, t.evidence) for t in ai.detectedTactics], latest),
        claimedIdentity=identity if identity and not _CONTACT.search(identity) else None,
        predictedNextTactic=_plain_move(_clip(ai.predictedNextTactic, 120)) or "More pressure to act quickly",
        safetyStatus=ai.safetyStatus,
        safetyNote=_clip(ai.safetyNote, 160),
        intelligenceUpdate=_facts(ai.intelligenceUpdate),
        explanation=_clip(ai.explanation, 300),
        engine="gemini",
        model=model,
    )
    _cache.set(key, result)
    return result
