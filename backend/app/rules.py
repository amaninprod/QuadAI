"""Deterministic, rule-based analyser used for DEMO MODE.

It runs when no Gemini API key is configured, or when the AI call fails. Its
results are always labelled engine="demo" so they are never shown as live AI
output. The rules target the psychological levers of "hook stage" scams.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from .tactics import (
    LOW_RISK_REPORTING_ADVICE,
    REPORTING_ADVICE,
    TACTIC_IDS,
    TACTICS,
    risk_level_for,
)


@dataclass(frozen=True)
class _Rule:
    tactic: str
    weight: int
    pattern: re.Pattern[str]


def _r(tactic: str, weight: int, pattern: str) -> _Rule:
    return _Rule(tactic, weight, re.compile(pattern, re.IGNORECASE))


# Within a tactic only the strongest matching rule counts, so repeating a word cannot inflate the score.
_RULES: list[_Rule] = [
    _r("authority_impersonation", 25, r"\b(cbi|ncb|enforcement directorate|crime branch|cyber ?(crime|cell|police)|police (station|officer|inspector|headquarters)|inspector|dcp|ips officer|customs|trai|telecom regulatory|rbi|reserve bank|income tax (department|officer)|narcotics|interpol|supreme court|high court|magistrate)\b"),
    _r("authority_impersonation", 15, r"\b(calling from (your|the) bank|bank (manager|officer|executive)|fedex|dhl|blue ?dart|india post|customer care|electricity (board|department|office)|sim (department|team)|hr (team|department|manager))\b"),
    _r("trust_exploitation", 25, r"\b(it'?s me,? (your|mom|mum|ma|papa|dad|beta)|this is my new number|my new number|i lost my phone)\b"),
    _r("trust_exploitation", 15, r"\b(dear (customer|user|sir|madam)|official|verified|government approved|registered company|trusted (by|partner))\b"),
    _r("artificial_urgency", 20, r"\b(immediately|right now|urgent(ly)?|within (\d+|one|two|three|24|twenty[- ]four) (minutes?|hours?|hrs?)|in the next \d+ (minutes?|hours?)|today itself|before (midnight|tonight|evening)|last (chance|warning|reminder)|expir(es|ing) (today|tonight)|asap|hurry|limited (slots|seats|time))\b"),
    _r("fear_induction", 25, r"\b(arrest(ed)?|warrant|fir|case (has been |is )?(registered|filed|booked)|money laundering|drugs|mdma|narcotics|illegal (items|parcel|transactions?)|jail|prison|legal action|seized)\b"),
    _r("fear_induction", 15, r"\b((account|card|sim|number|connection|electricity|power) (will be |has been |is )?(blocked|suspended|frozen|deactivated|disconnected|cut)|penalty|criminal|on hold)\b"),
    _r("isolation_secrecy", 30, r"\b(digital arrest|(don'?t|do not|never) (tell|inform|share this with|discuss (this|it) with)|keep (this|it) (secret|confidential|between us)|stay on (the |this )?(video )?(call|line)|(don'?t|do not) (disconnect|cut|hang up|end)( the| this)?( call)?|(go|move) (in)?to a (private|closed|separate|empty) room|national security|under surveillance)\b"),
    _r("credential_harvesting", 35, r"(?<!not )(?<!n't )(?<!never )\b(share|send|tell|give|provide|forward|read out|enter|confirm)\b[^.\n]{0,30}\b(otp|one[- ]time password|upi pin|pin|cvv|password|code)\b"),
    _r("credential_harvesting", 35, r"\b(anydesk|teamviewer|quick ?support|rustdesk|screen ?shar(e|ing)|remote access|apk)\b"),
    _r("credential_harvesting", 15, r"\b(otp|one[- ]time password|upi pin|cvv|atm pin|net ?banking password)\b"),
    _r("credential_harvesting", 25, r"\b((update|complete|verify) (your )?(kyc|pan|aadhaar)|kyc (has )?(expired|pending|update)|share (your )?(aadhaar|pan|bank) (details|number))\b"),
    _r("financial_pressure", 25, r"\b(safe account|(rbi|verification|secure) (account|amount|fee)|transfer|send (the |me )?money|deposit|processing fee|registration fee|security deposit|customs (duty|fee)|pay (now|rs\.?|₹|inr|a fine|the fine|a fee|the fee|penalty)|gift cards?|bitcoin|crypto|usdt)"),
    _r("financial_pressure", 15, r"(click (on )?(this|the) link|scan (this|the) qr|install (this|the) app|https?://\S*(\.(top|xyz|icu|click|link|online|site|live|shop|buzz)\b|bit\.ly|tinyurl))"),
    _r("emotional_manipulation", 20, r"\b((had|met with) an accident|in (the )?hospital|i(?:'?m| am) in trouble|please help|help me|your (son|daughter|family|reputation)|shame|embarrass|disappoint|only you can)\b"),
    _r("reward_greed", 20, r"\b(lottery|lucky draw|kbc|you(?:'ve| have) won|prize|cashback|refund|work from home|part[- ]time job|earn (rs\.?|₹|inr|\d+)|per day|daily (income|earning)|guaranteed (returns?|profit)|double your money|high returns|investment (plan|scheme|opportunity)|like (youtube )?videos|rate (hotels|products)|telegram task)\b"),
]

_SENTENCE_END = re.compile(r"[.!?\n]")


def _sentence_around(text: str, start: int, end: int) -> str:
    """Returns the sentence around a match so the evidence is the sender's own words."""
    s = start
    while s > 0 and not _SENTENCE_END.match(text[s - 1]) and start - s < 120:
        s -= 1
    e = end
    while e < len(text) and not _SENTENCE_END.match(text[e]) and e - end < 160:
        e += 1
    return text[s:e].strip()


def _guess_category(text: str, found: set[str], score: int) -> str:
    if score < 30:
        return "No Clear Scam Indicators"
    t = text.lower()
    if "digital arrest" in t or {"authority_impersonation", "fear_induction"} <= found and (
        "isolation_secrecy" in found or "financial_pressure" in found
    ):
        return "Digital Arrest Scam"
    if re.search(r"\b(anydesk|teamviewer|quick ?support|rustdesk|screen ?shar)", t):
        return "Remote Access / Tech Support Scam"
    if re.search(r"\b(parcel|courier|fedex|dhl|blue ?dart|india ?post|package|delivery|shipment)\b", t):
        return "Courier / Parcel Scam"
    if re.search(r"\b(electricity|power|bill)\b", t):
        return "Utility Disconnection Scam"
    if re.search(r"\b(kyc|bank|sim|aadhaar|pan|otp|account)\b", t):
        return "Bank / KYC / OTP Scam"
    if re.search(r"\b(job|task|work from home|part[- ]time|hiring|salary)\b", t):
        return "Job / Task Scam"
    if re.search(r"\b(invest|returns|trading|stock|crypto|profit)\b", t):
        return "Investment / Trading Scam"
    if re.search(r"\b(lottery|prize|won|refund|cashback|kbc)\b", t):
        return "Lottery / Prize / Refund Scam"
    if "trust_exploitation" in found or "emotional_manipulation" in found:
        return "Family Emergency / Impersonation Scam"
    return "Other Suspicious Message"


def _severity(weight: int) -> str:
    if weight >= 30:
        return "HIGH"
    if weight >= 20:
        return "MEDIUM"
    return "LOW"


def _actions(level: str, found: set[str]) -> list[str]:
    if level == "LOW":
        return [
            "No strong warning signs were found, but stay alert.",
            "Never share an OTP, UPI PIN, CVV or password with anyone, even if they sound official.",
            "If you are unsure, ask a family member or call the organisation on its official number.",
        ]
    actions = ["Do not send money, pay any fee or scan any QR code."]
    if "credential_harvesting" in found:
        actions.append("Never share OTPs, PINs, passwords or install any app the sender asks for.")
    if "authority_impersonation" in found:
        actions.append("Hang up or stop replying. Call the organisation on an official number you look up yourself.")
    else:
        actions.append("Do not click links or call numbers given in the message. Verify on the official website or app.")
    if "isolation_secrecy" in found or level in ("HIGH", "CRITICAL"):
        actions.append("Tell a family member or someone you trust right now. Real officials never demand secrecy.")
    if level in ("HIGH", "CRITICAL"):
        actions.append("If you already shared details or paid, call 1930 immediately and inform your bank.")
    return actions[:5]


def analyze_with_rules(text: str) -> dict:
    """Scores a message and returns a dict shaped like the public AnalysisResponse."""
    normalized = text.replace("‘", "'").replace("’", "'")
    found: dict[str, tuple[int, str]] = {}

    for rule in _RULES:
        match = rule.pattern.search(normalized)
        if not match:
            continue
        previous = found.get(rule.tactic)
        if previous is None or rule.weight > previous[0]:
            found[rule.tactic] = (rule.weight, _sentence_around(normalized, match.start(), match.end()))

    ids = set(found)
    score = sum(weight for weight, _ in found.values())
    # Combinations are far more telling than any single word.
    if {"authority_impersonation", "fear_induction"} <= ids and ids & {"isolation_secrecy", "financial_pressure"}:
        score += 15
    if "credential_harvesting" in ids and ids & {"artificial_urgency", "fear_induction"}:
        score += 10
    if "reward_greed" in ids and "financial_pressure" in ids:
        score += 10
    score = max(0, min(100, score))
    level = risk_level_for(score)
    category = _guess_category(normalized, ids, score)

    tactics = [
        {
            "id": tid,
            "name": TACTICS[tid]["name"],
            "evidence": found[tid][1],
            "explanation": f"{TACTICS[tid]['description']} {TACTICS[tid]['why']}",
            "severity": _severity(found[tid][0]),
            "evidenceVerified": True,
        }
        for tid in TACTIC_IDS
        if tid in found
    ]

    if level == "LOW":
        summary = "The demo rules found no strong manipulation signals in this message."
    else:
        names = ", ".join(t["name"].lower() for t in tactics[:3])
        summary = f"The demo rules found warning signs of a {category.lower()}, including {names}."

    return {
        "riskScore": score,
        "riskLevel": level,
        "scamCategory": category,
        "summary": summary,
        "isSuspicious": score >= 30,
        "insufficientContent": len(normalized.split()) < 6,
        "manipulationTactics": tactics,
        "redFlags": [TACTICS[t["id"]]["description"] for t in tactics][:6],
        "recommendedActions": _actions(level, ids),
        "reportingAdvice": REPORTING_ADVICE if score >= 30 else LOW_RISK_REPORTING_ADVICE,
        "limitations": "Demo mode matches known scam phrases only. It cannot understand context the way the AI can.",
    }
