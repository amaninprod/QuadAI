"""Live Call Shield: real-time coaching from a rolling speakerphone transcript.

Gemini proposes what to say; this module decides what is safe to show. Lines that
could leak secrets, provoke the caller or keep a dangerous call going are replaced
with fixed safe lines, and the offline rules take over if the model is slow or down.
"""

from __future__ import annotations

import hashlib
import logging
import re


from .analyzer import _clip, _TTLCache, clamp_score, generate_with_fallback, verified_tactics
from .config import settings
from .demo import demo_analysis
from .prompt import LIVE_SYSTEM_PROMPT, build_live_prompt
from .redact import redact
from .schemas import AiCoach, LiveCoachResponse
from .tactics import risk_level_for

logger = logging.getLogger("scamsathi.live")

MIN_TRANSCRIPT_CHARS = 25

# The page polls every few seconds; an unchanged transcript must not cost another model call.
_cache = _TTLCache(max_items=512, ttl_seconds=300)
# Once a call is judged HIGH or CRITICAL the advice is "hang up"; later updates reuse it for free.
# A call is recognised by the start of its rolling transcript.
_sticky = _TTLCache(max_items=512, ttl_seconds=600)
_CALL_FINGERPRINT_CHARS = 160
# ...but once the caller has said this much more, ask again so the category and tactics stay current.
STICKY_REFRESH_CHARS = 300

LINES: dict[str, dict] = {
    "en": {
        "exit": "I will verify this with the official number myself. Goodbye.",
        "neutral": "Please tell me your full name, department and office landline. I will call back myself.",
        "ask": [
            "What is your full name and badge or employee number?",
            "Which office are you calling from? Give me its landline so I can call back.",
            "Can you send this to me as a written notice?",
        ],
        "doNot": [
            "Do not share any OTP, PIN or bank details.",
            "Do not install any app or share your screen.",
            "Do not send money to 'verify' anything.",
        ],
        "alert": {
            "CRITICAL": "This looks like a scam call. Do not pay or share anything. Hang up now.",
            "HIGH": "This call shows strong scam signs. Do not pay or share anything. Hang up.",
            "MEDIUM": "Warning signs on this call. Do not share anything until you verify.",
            "LOW": "No clear scam signs yet. Keep listening, and never share an OTP.",
        },
        "listening": "Listening. Not enough of the call yet to judge.",
        "busy": "The AI is slow right now, so these tips come from ScamSathi's offline safety rules.",
        "offline": "Offline mode: these tips come from ScamSathi's built-in safety rules.",
    },
    "hi": {
        "exit": "हम आधिकारिक नंबर पर खुद पुष्टि करेंगे। नमस्ते।",
        "neutral": "कृपया अपना पूरा नाम, विभाग और ऑफिस का लैंडलाइन नंबर बताइए। हम खुद वापस कॉल करेंगे।",
        "ask": [
            "आपका पूरा नाम और बैज या कर्मचारी नंबर क्या है?",
            "आप किस ऑफिस से बोल रहे हैं? उसका लैंडलाइन नंबर बताइए।",
            "क्या आप यह बात लिखित नोटिस में भेज सकते हैं?",
        ],
        "doNot": [
            "कोई OTP, PIN या बैंक जानकारी न बताएँ।",
            "कोई ऐप इंस्टॉल न करें, स्क्रीन शेयर न करें।",
            "'जाँच' के नाम पर कोई पैसा न भेजें।",
        ],
        "alert": {
            "CRITICAL": "यह धोखाधड़ी वाली कॉल लगती है। पैसे न भेजें, कुछ न बताएँ। फ़ोन काट दें।",
            "HIGH": "इस कॉल में धोखाधड़ी के पक्के संकेत हैं। कुछ न बताएँ, फ़ोन काट दें।",
            "MEDIUM": "इस कॉल में खतरे के संकेत हैं। पुष्टि होने तक कुछ भी न बताएँ।",
            "LOW": "अभी कोई साफ़ खतरा नहीं दिखा। सुनते रहें और कभी OTP न बताएँ।",
        },
        "listening": "सुन रहे हैं। अभी फ़ैसला करने के लिए कॉल का पूरा हिस्सा नहीं मिला।",
        "busy": "AI अभी धीमा है, इसलिए ये सुझाव ScamSathi के ऑफ़लाइन नियमों से हैं।",
        "offline": "ऑफ़लाइन मोड: ये सुझाव ScamSathi के सुरक्षा नियमों से हैं।",
    },
}

_SECRET = re.compile(
    r"\b(otp|pin|cvv|password|aadha+r|pan|card (number|details)|account (number|details)|upi|bank details)\b"
    r"|ओटीपी|पिन|आधार|पासवर्ड",
    re.IGNORECASE,
)
_RISKY_ACTION = re.compile(
    r"\b(pay|transfer|send money|install|download|anydesk|teamviewer|screen ?shar\w*|idiot|stupid|liar|cheat(er)?|"
    r"i('| wi)ll report you|you will go to jail|police will catch)\b",
    re.IGNORECASE,
)
_NEGATION = re.compile(r"\b(not|never|no|won't|don't|cannot|can't)\b|नहीं|मत|\sन\s", re.IGNORECASE)
_EXIT = re.compile(r"goodbye|\bbye\b|hang(ing)? up|disconnect|end(ing)? (this|the) call|नमस्ते|अलविदा|फ़ोन रख|कॉल काट", re.IGNORECASE)


_NEG_START = re.compile(
    r"^\s*(do not|don't|never|no one|nobody|not)\b|\bi (will never|won't|will not|do not|don't|never)\b", re.IGNORECASE
)
_TURN = re.compile(r"[,;.]\s*(but|just|only|please|instead|then)\b|\binstead\b", re.IGNORECASE)
_HINDI_NEG = re.compile(r"नहीं|मत|(^|\s)न(\s|$)")
_DEVANAGARI = re.compile(r"[ऀ-ॿ]")


def is_safe_to_say(line: str) -> bool:
    """A line that mentions a secret or a risky action is safe only as a plain refusal or warning.

    "Do not share any OTP" and "I will never share my OTP" pass; "Do not hang up, just send the OTP" does not.
    """
    if not line:
        return False
    if not (_SECRET.search(line) or _RISKY_ACTION.search(line)):
        return True
    if _TURN.search(line):
        return False
    if _DEVANAGARI.search(line):
        return bool(_HINDI_NEG.search(line))
    return bool(_NEG_START.search(line))


def _pick(items: list[str], fallback: list[str], *, require_negation: bool = False) -> list[str]:
    chosen: list[str] = []
    for item in items:
        line = _clip(item, 140)
        if not is_safe_to_say(line) or (require_negation and not _NEGATION.search(line)):
            continue
        if line.lower() not in {c.lower() for c in chosen}:
            chosen.append(line)
    for line in fallback:  # always give the user at least two options
        if len(chosen) >= 2:
            break
        if line not in chosen:
            chosen.append(line)
    return chosen[:3]


def _say_this(proposed: str, hang_up: bool, lines: dict) -> str:
    line = _clip(proposed, 160)
    words = len(line.split())
    if not is_safe_to_say(line) or not 3 <= words <= 20 or (hang_up and not _EXIT.search(line)):
        return lines["exit"] if hang_up else lines["neutral"]
    return line


def _recent(transcript: str, limit: int) -> str:
    """Keeps the latest part of a rolling transcript, cut on a word boundary."""
    text = transcript.strip()
    if len(text) <= limit:
        return text
    tail = text[-limit:]
    space = tail.find(" ")
    return tail[space + 1 :] if 0 <= space < 40 else tail


def _offline(text: str, redactions: int, language: str, notice: str) -> LiveCoachResponse:
    lines = LINES[language]
    ai = demo_analysis(text)
    level = risk_level_for(ai.riskScore)
    hang_up = level in ("HIGH", "CRITICAL")
    return LiveCoachResponse(
        riskScore=ai.riskScore,
        riskLevel=level,
        scamCategory=ai.scamCategory,
        manipulationTactics=verified_tactics(ai.manipulationTactics, text),
        alert=lines["alert"][level],
        sayThis=lines["exit"] if hang_up else lines["neutral"],
        askThis=lines["ask"],
        doNot=lines["doNot"],
        shouldHangUp=hang_up,
        engine="demo",
        notice=notice,
        redactions=redactions,
        analyzedText=text,
    )


async def ask_gemini_live(prompt: str) -> AiCoach:
    result, _model = await generate_with_fallback(
        prompt,
        system=LIVE_SYSTEM_PROMPT,
        schema=AiCoach,
        chain=settings.gemini_live_models,
        total_timeout_seconds=settings.gemini_live_timeout_seconds,
    )
    return result


async def coach_call(transcript: str, language: str = "en") -> LiveCoachResponse:
    lines = LINES.get(language, LINES["en"])
    language = language if language in LINES else "en"
    text, redactions = redact(_recent(transcript, settings.max_live_chars))

    if len(text) < MIN_TRANSCRIPT_CHARS:
        return _offline(text, redactions, language, lines["listening"])
    if not settings.ai_enabled:
        return _offline(text, redactions, language, lines["offline"])

    key = hashlib.sha256(f"{language}|{text}".encode()).hexdigest()
    cached = _cache.get(key)
    if cached is not None:
        return cached
    call_key = hashlib.sha256(f"{language}|{text[:_CALL_FINGERPRINT_CHARS]}".encode()).hexdigest()
    sticky = _sticky.get(call_key) if len(text) > _CALL_FINGERPRINT_CHARS else None
    if sticky is not None and len(text) - len(sticky.analyzedText) < STICKY_REFRESH_CHARS:
        return sticky.model_copy(update={"analyzedText": text, "redactions": redactions})

    try:
        ai = await ask_gemini_live(build_live_prompt(text, language))
    except Exception as exc:  # timeout, quota, malformed output: the caller is still on the line
        logger.warning("Live coach fell back to offline rules: %s %s", type(exc).__name__, getattr(exc, "code", ""))
        if sticky is not None:  # a known high-risk verdict beats generic offline rules
            return sticky.model_copy(update={"analyzedText": text, "redactions": redactions})
        return _offline(text, redactions, language, lines["busy"])

    score = clamp_score(ai.riskScore)
    if sticky is not None:  # a call already judged HIGH never drops below HIGH
        score = max(score, 60)
    level = risk_level_for(score)
    hang_up = level in ("HIGH", "CRITICAL")
    alert = _clip(ai.alert, 200)
    result = LiveCoachResponse(
        riskScore=score,
        riskLevel=level,
        scamCategory=_clip(ai.scamCategory, 60) or "Other Suspicious Message",
        manipulationTactics=verified_tactics(ai.manipulationTactics, text),
        alert=alert if is_safe_to_say(alert) else lines["alert"][level],
        sayThis=_say_this(ai.sayThis, hang_up, lines),
        askThis=_pick(ai.askThis, lines["ask"]),
        doNot=_pick(ai.doNot, lines["doNot"], require_negation=True),
        shouldHangUp=hang_up,
        engine="gemini",
        notice=None,
        redactions=redactions,
        analyzedText=text,
    )
    _cache.set(key, result)
    if hang_up and len(text) > _CALL_FINGERPRINT_CHARS:
        _sticky.set(call_key, result)
    return result
