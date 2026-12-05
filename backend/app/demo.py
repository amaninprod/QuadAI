"""Offline, rule-based analysis used when Gemini is unavailable or no API key is set.

It produces the same AiAnalysis shape as the model, so the API response and the
evidence checks are identical for both engines. Evidence is always a verbatim
slice of the message.
"""

from __future__ import annotations

import re

from .schemas import AiAnalysis, AiTactic
from .tactics import TACTICS

_I = re.IGNORECASE

# (weight, severity when present, pattern)
_RULES: dict[str, tuple[int, str, re.Pattern[str]]] = {
    "authority_impersonation": (
        18,
        "HIGH",
        re.compile(
            r"\b(cbi|police|cyber ?cell|crime branch|enforcement directorate|ncb|narcotics|customs|trai|rbi|"
            r"reserve bank|income tax|court|judge|officer|inspector|government|ministry|sbi|hdfc|icici|"
            r"axis bank|bank manager|fedex|dhl|blue ?dart|india post|telecom department)\b",
            _I,
        ),
    ),
    "fear_induction": (
        16,
        "HIGH",
        re.compile(
            r"\b(arrest(ed)?|warrant|fir|legal action|case (has been )?(registered|filed)|money laundering|drugs?|"
            r"illegal|blocked|suspended|deactivated|disconnect(ed|ion)?|penalty|jail|seized|frozen|freeze|"
            r"terminated|criminal)\b",
            _I,
        ),
    ),
    "artificial_urgency": (
        14,
        "MEDIUM",
        re.compile(
            r"\b(urgent(ly)?|immediately|right now|within \d+\s*(minutes?|mins?|hours?|hrs?)|today itself|tonight|"
            r"last (chance|date|warning|reminder)|expir(es|ing)|asap|in \d+ (minutes?|hours?)|final notice|act now|"
            r"limited (slots|seats|time|period|offer)|(reply|pay|act|join|respond)( yes| now)? today)\b",
            _I,
        ),
    ),
    "isolation_secrecy": (
        18,
        "HIGH",
        re.compile(
            r"((don'?t|do not|never) (tell|inform|discuss (this )?with) (anyone|anybody|your family|family|relatives|friends|the bank)"
            r"|stay on (the )?(call|line|video)|keep (this|it) (a )?(secret|confidential)|private room|"
            r"don'?t disconnect)",
            _I,
        ),
    ),
    "trust_exploitation": (
        8,
        "MEDIUM",
        re.compile(
            r"\b(mom|mum|maa|papa|dad|beta|beti|uncle|aunty|bhai|didi|dear customer|customer care|support team|"
            r"helpdesk|hr team|recruiter|new number)\b",
            _I,
        ),
    ),
    "financial_pressure": (
        18,
        "HIGH",
        re.compile(
            r"\b(pay( now| the| a| rs| ₹)?|make (a )?payment|transfer|send (rs|inr|₹|money|the amount|\d)|deposit|"
            r"(processing|registration|verification|clearance|customs|refundable( registration)?) (fee|charges|amount)|"
            r"security deposit|fee of)\b",
            _I,
        ),
    ),
    "emotional_manipulation": (
        12,
        "MEDIUM",
        re.compile(
            r"\b(accident|hospital|emergency|help me|please help|in trouble|shame|embarrass(ed|ing)?|ashamed|"
            r"kidnap(ped)?|dying|stuck)\b",
            _I,
        ),
    ),
    "credential_harvesting": (
        22,
        "HIGH",
        re.compile(
            r"\b(otp|one time password|upi pin|pin|cvv|password|card (number|details)|kyc|aadhaar|pan card|anydesk|"
            r"teamviewer|quick ?support|screen ?shar(e|ing)|apk|download (the|this) app|verify your (account|details|identity)|"
            r"click (the|this|on (the|this)) link)\b",
            _I,
        ),
    ),
    "reward_greed": (
        14,
        "MEDIUM",
        re.compile(
            r"\b(you (have )?won|winner|lottery|prize|lucky draw|kbc|cash ?back|reward|bonus|guaranteed (returns?|profit)|"
            r"double your|work from home|part[- ]time job|daily (income|earning)|per day|like (videos|youtube)|"
            r"rate (hotels|products)|gift)\b",
            _I,
        ),
    ),
}

# A genuine OTP alert warns you NOT to share it; that should not count as harvesting.
_PROTECTIVE = re.compile(r"\b(do not|don'?t|never) (share|disclose)\b", _I)
_ASK_FOR_SECRET = re.compile(
    r"\b(share|send|tell|give|reply with|provide|enter|forward)\b.{0,25}?\b(otp|pin|cvv|password|code)\b", _I
)
_NEGATION_BEFORE = re.compile(r"(not|n't|never)\s*$", _I)
_LINK = re.compile(r"(https?://|www\.|bit\.ly|tinyurl)", _I)

_CATEGORY_RULES: list[tuple[str, re.Pattern[str]]] = [
    ("Digital Arrest Scam", re.compile(r"digital arrest|\bcbi\b|narcotics|\bncb\b|money laundering|enforcement directorate|arrest warrant", _I)),
    ("Remote Access / Tech Support Scam", re.compile(r"anydesk|teamviewer|quick ?support|screen ?shar|remote access", _I)),
    ("Courier / Parcel Scam", re.compile(r"courier|parcel|fedex|\bdhl\b|blue ?dart|shipment|package", _I)),
    ("Utility Disconnection Scam", re.compile(r"electricity|power (supply|connection)|light bill", _I)),
    ("Job / Task Scam", re.compile(r"\bjob\b|\btask|part[- ]time|work from home|hiring|recruit|like (videos|youtube)|rate (hotels|products)|telegram", _I)),
    ("Investment / Trading Scam", re.compile(r"invest|trading|stock|crypto|guaranteed (returns?|profit)|double your", _I)),
    ("Lottery / Prize / Refund Scam", re.compile(r"lottery|prize|lucky draw|\bkbc\b|winner|you (have )?won|refund|cash ?back|gift", _I)),
    ("Family Emergency / Impersonation Scam", re.compile(r"\b(mom|mum|maa|papa|dad|beta|beti)\b|accident|hospital|new number", _I)),
    ("Bank / KYC / OTP Scam", re.compile(r"\bkyc\b|\botp\b|\bpan\b|\bbank\b|account|\bcard\b|\bupi\b|\bsim\b", _I)),
    ("Phishing Link Scam", _LINK),
]

_RED_FLAGS = {
    "authority_impersonation": "Claims to be from police, a bank or a government office",
    "fear_induction": "Threatens arrest, blocking or penalties",
    "artificial_urgency": "Pushes you to act immediately",
    "isolation_secrecy": "Asks you to keep it secret or stay on the call",
    "trust_exploitation": "Uses a familiar name or relationship to gain trust",
    "financial_pressure": "Asks for money, a fee or a transfer",
    "emotional_manipulation": "Plays on your emotions to rush you",
    "credential_harvesting": "Asks for OTP, PIN, KYC details or an app install",
    "reward_greed": "Promises prizes, refunds or easy money",
}


def _sentence_around(text: str, start: int, end: int, max_words: int = 25) -> str:
    """Returns the verbatim sentence containing the match, trimmed to about max_words."""
    left = max(text.rfind(c, 0, start) for c in ".!?\n") + 1
    rights = [i for i in (text.find(c, end) for c in ".!?\n") if i != -1]
    right = (min(rights) + 1) if rights else len(text)
    sentence = text[left:right].strip()
    if len(sentence.split()) <= max_words:
        return sentence
    window = text[max(left, start - 70) : min(right, end + 70)].strip()
    words = window.split()
    return " ".join(words[:max_words])


def _asks_for_secret(text: str) -> bool:
    for match in _ASK_FOR_SECRET.finditer(text):
        if not _NEGATION_BEFORE.search(text[max(0, match.start() - 12) : match.start()]):
            return True
    return False


def _category(text: str) -> str:
    for name, pattern in _CATEGORY_RULES:
        if pattern.search(text):
            return name
    return "Other Suspicious Message"


def _actions(level_score: int, category: str) -> list[str]:
    if level_score >= 60:
        first = (
            "Hang up. Police and CBI never arrest anyone over a call or ask for money to clear your name."
            if category == "Digital Arrest Scam"
            else "Stop. Do not pay, reply, or share any OTP, PIN or password."
        )
        return [
            first,
            "Do not click links or call numbers given in this message.",
            "Verify using the official number on your card or the organisation's own website.",
            "Call 1930 or report at cybercrime.gov.in, especially if you already paid or shared details.",
            "Tell a family member or friend you trust what happened.",
        ]
    if level_score >= 30:
        return [
            "Pause and do not act on this message yet.",
            "Verify through an official number you look up yourself.",
            "Never share OTPs, PINs, passwords or card details.",
            "Ask someone you trust for a second opinion.",
        ]
    return [
        "No action seems needed right now.",
        "Never share OTPs, PINs or passwords with anyone.",
        "If the sender later asks for money or codes, check again here.",
    ]


def demo_analysis(text: str, channel: str = "auto") -> AiAnalysis:
    """Scores a (redacted) message with keyword rules. Deterministic and offline."""
    found: list[AiTactic] = []
    protective = bool(_PROTECTIVE.search(text))
    asks_secret = _asks_for_secret(text)

    for tactic_id, (_, severity, pattern) in _RULES.items():
        match = pattern.search(text)
        if not match:
            continue
        if tactic_id == "credential_harvesting" and protective and not asks_secret:
            continue
        found.append(
            AiTactic(
                tactic=tactic_id,
                evidence=_sentence_around(text, match.start(), match.end()),
                explanation=TACTICS[tactic_id]["why"],
                severity=severity,
            )
        )

    ids = {t.tactic for t in found}
    score = sum(_RULES[t][0] for t in ids)
    if ids & {"credential_harvesting", "financial_pressure"} and ids & {"fear_induction", "artificial_urgency", "isolation_secrecy"}:
        score += 15
    if {"isolation_secrecy", "authority_impersonation"} <= ids:
        score += 10
    if {"reward_greed", "financial_pressure"} <= ids:  # pay-to-receive is the advance-fee pattern
        score += 10
    if len(ids) == 1 and not asks_secret:
        score = min(score, 28)
    score = 8 if not ids else min(score, 97)

    if score < 30:
        for tactic in found:
            tactic.severity = "LOW"

    suspicious = score >= 30
    category = _category(text) if suspicious else "No Clear Scam Indicators"
    red_flags = [_RED_FLAGS[t.tactic] for t in found][:5]
    if suspicious and _LINK.search(text):
        red_flags.append("Contains a link you should not open")

    if score >= 60:
        summary = (
            f"This message uses {len(found)} common manipulation tricks seen in a {category.lower()}. "
            "Do not pay, share codes or click links until you verify it yourself."
        )
    elif suspicious:
        summary = "This message has some warning signs. Check it through an official number before you do anything."
    else:
        summary = "No strong manipulation signals were found. Stay careful and never share OTPs, PINs or passwords."

    return AiAnalysis(
        riskScore=score,
        scamCategory=category,
        summary=summary,
        isSuspicious=suspicious,
        insufficientContent=len(text.split()) < 6,
        manipulationTactics=found,
        redFlags=red_flags if suspicious else [],
        recommendedActions=_actions(score, category),
        limitations="This offline check looks for known scam wording only. It cannot verify the sender, phone numbers or links.",
    )
