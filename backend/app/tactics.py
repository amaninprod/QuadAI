"""The manipulation-tactic taxonomy shared by the AI prompt, validation and demo mode."""

from __future__ import annotations

from typing import Literal

TacticId = Literal[
    "authority_impersonation",
    "fear_induction",
    "artificial_urgency",
    "isolation_secrecy",
    "trust_exploitation",
    "financial_pressure",
    "emotional_manipulation",
    "credential_harvesting",
    "reward_greed",
]

TACTICS: dict[str, dict[str, str]] = {
    "authority_impersonation": {
        "name": "Authority Impersonation",
        "description": "Pretending to be police, CBI, RBI, a bank, courier company or government office.",
        "why": "People tend to obey officials without questioning them, so scammers borrow that authority.",
    },
    "fear_induction": {
        "name": "Fear Induction",
        "description": "Threats of arrest, legal cases, blocked accounts, fines or disconnection.",
        "why": "Fear causes panic, and panicked people stop checking facts.",
    },
    "artificial_urgency": {
        "name": "Artificial Urgency",
        "description": "Tight deadlines such as 'within 2 hours', 'today itself' or 'immediately'.",
        "why": "A deadline leaves no time to verify the claim or ask someone for advice.",
    },
    "isolation_secrecy": {
        "name": "Isolation & Secrecy",
        "description": "Telling the victim not to inform family, to stay on the call, or to move to a private room.",
        "why": "Cutting the victim off from others removes the people most likely to spot the scam.",
    },
    "trust_exploitation": {
        "name": "Trust Exploitation",
        "description": "Posing as a relative, friend, employer or known brand, or using official-looking details.",
        "why": "We lower our guard with people and brands we already trust.",
    },
    "financial_pressure": {
        "name": "Financial Pressure",
        "description": "Demands to pay a fee, fine, deposit or 'verification' amount, or to transfer money.",
        "why": "Moving money is the scammer's real goal; everything else sets it up.",
    },
    "emotional_manipulation": {
        "name": "Emotional Manipulation",
        "description": "Playing on love, guilt, shame, sympathy or embarrassment.",
        "why": "Strong emotions override careful thinking and make the victim want to 'fix it' fast.",
    },
    "credential_harvesting": {
        "name": "OTP & Credential Harvesting",
        "description": "Asking for OTPs, PINs, passwords, card details, KYC documents, or remote-access apps.",
        "why": "With these, a scammer can empty accounts directly, without needing the victim to send money.",
    },
    "reward_greed": {
        "name": "Reward & Greed Exploitation",
        "description": "Prizes, lotteries, refunds, easy jobs or guaranteed high returns.",
        "why": "An attractive reward makes the victim overlook warning signs to avoid 'missing out'.",
    },
}

TACTIC_IDS: list[str] = list(TACTICS.keys())

SCAM_CATEGORIES: list[str] = [
    "Digital Arrest Scam",
    "Bank / KYC / OTP Scam",
    "Courier / Parcel Scam",
    "Job / Task Scam",
    "Investment / Trading Scam",
    "Lottery / Prize / Refund Scam",
    "Family Emergency / Impersonation Scam",
    "Remote Access / Tech Support Scam",
    "Utility Disconnection Scam",
    "Phishing Link Scam",
    "Other Suspicious Message",
    "No Clear Scam Indicators",
]

RISK_BANDS: list[tuple[int, str]] = [(80, "CRITICAL"), (60, "HIGH"), (30, "MEDIUM"), (0, "LOW")]


def risk_level_for(score: int) -> str:
    for threshold, level in RISK_BANDS:
        if score >= threshold:
            return level
    return "LOW"


REPORTING_ADVICE = (
    "For suspected financial cyber fraud in India, call the National Cyber Crime Helpline 1930 "
    "as soon as possible (ideally within the first hour) or report at cybercrime.gov.in. "
    "Also inform your bank immediately using the number on your card or the bank's official website."
)

LOW_RISK_REPORTING_ADVICE = (
    "No report seems necessary right now. If anything about this message changes, or someone asks for "
    "money, OTPs or PINs, you can call 1930 or report at cybercrime.gov.in."
)
