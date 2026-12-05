"""Practice scenarios: spot the red flags before a real scammer tries it on you."""

from __future__ import annotations

from .tactics import TACTICS

SCENARIOS: list[dict] = [
    {
        "id": "digital-arrest",
        "title": "The video call from 'CBI'",
        "channel": "Video call",
        "message": (
            "Caller in police uniform: This is Inspector Sharma from CBI Mumbai. A parcel in your name has drugs and "
            "fake passports. An arrest warrant is issued. You are under digital arrest. Stay on this video call and "
            "do not tell your family. To prove you are innocent, transfer your savings to the RBI verification "
            "account. It will be returned in 24 hours."
        ),
        "options": [
            {"id": "a", "text": "He is wearing a police uniform on video", "isRedFlag": True,
             "explanation": "Uniforms and fake offices are easy to stage. Real agencies never question or arrest people on video calls."},
            {"id": "b", "text": "'You are under digital arrest'", "isRedFlag": True,
             "explanation": "There is no such thing as a digital arrest in Indian law."},
            {"id": "c", "text": "'Do not tell your family'", "isRedFlag": True,
             "explanation": "Secrecy cuts you off from the people most likely to spot the scam."},
            {"id": "d", "text": "Money to an 'RBI verification account'", "isRedFlag": True,
             "explanation": "RBI never holds or verifies personal money. This is the scammer's own account."},
            {"id": "e", "text": "The caller says his name and city", "isRedFlag": False,
             "explanation": "Giving a name is normal for anyone. It neither proves nor disproves anything."},
        ],
        "tactics": ["authority_impersonation", "fear_induction", "isolation_secrecy", "financial_pressure"],
        "verdict": "Scam. This is the classic digital arrest pattern.",
        "lesson": "Hang up. Police, CBI and courts never arrest anyone on a call or ask for money. Call 1930 if you already paid.",
    },
    {
        "id": "kyc-sms",
        "title": "The bank KYC text",
        "channel": "SMS",
        "message": (
            "Dear Customer, your SBI account will be BLOCKED today due to pending KYC. Update PAN immediately: "
            "http://sbi-kyc-update.in/verify  Ignore to face suspension. -SBI"
        ),
        "options": [
            {"id": "a", "text": "Account will be 'BLOCKED today'", "isRedFlag": True,
             "explanation": "A threat plus a same-day deadline is designed to make you panic and click."},
            {"id": "b", "text": "The link is not on sbi.co.in", "isRedFlag": True,
             "explanation": "Banks use their own official domain. Look-alike links steal your login and OTP."},
            {"id": "c", "text": "It is addressed to 'Dear Customer'", "isRedFlag": True,
             "explanation": "Your bank knows your name. Generic greetings are typical of mass scam texts."},
            {"id": "d", "text": "The message is signed '-SBI'", "isRedFlag": False,
             "explanation": "Anyone can type a bank's name. A signature alone tells you nothing either way."},
        ],
        "tactics": ["authority_impersonation", "fear_induction", "artificial_urgency", "credential_harvesting"],
        "verdict": "Scam. A phishing link pretending to be your bank.",
        "lesson": "Never update KYC through an SMS link. Open your bank's official app or visit the branch.",
    },
    {
        "id": "task-job",
        "title": "The easy part-time job",
        "channel": "WhatsApp",
        "message": (
            "Hi! I am Priya from HR team. We are hiring for a part-time job: like YouTube videos and earn Rs 3000 per "
            "day from home. First task is free. To unlock premium tasks pay a refundable registration fee of Rs 999 "
            "on Telegram."
        ),
        "options": [
            {"id": "a", "text": "Rs 3000 per day for liking videos", "isRedFlag": True,
             "explanation": "Pay that is far too high for trivial work is the bait in task scams."},
            {"id": "b", "text": "A 'refundable registration fee'", "isRedFlag": True,
             "explanation": "Real employers never ask you to pay to get a job. 'Refundable' fees are never refunded."},
            {"id": "c", "text": "Moving the chat to Telegram", "isRedFlag": True,
             "explanation": "Scammers move to apps where they are harder to trace and report."},
            {"id": "d", "text": "The first task is free and pays out", "isRedFlag": True,
             "explanation": "A small first payout builds trust so you pay bigger amounts later."},
            {"id": "e", "text": "She introduces herself by name", "isRedFlag": False,
             "explanation": "A friendly introduction is normal, but it does not make the offer real."},
        ],
        "tactics": ["reward_greed", "financial_pressure", "trust_exploitation"],
        "verdict": "Scam. A typical task-based job scam.",
        "lesson": "If you must pay to earn, it is not a job. Block and report the number on WhatsApp.",
    },
    {
        "id": "genuine-otp",
        "title": "An OTP you asked for",
        "channel": "SMS",
        "message": (
            "482917 is your OTP to log in to your HDFC Bank NetBanking. Valid for 5 minutes. Do not share this OTP "
            "with anyone. HDFC Bank never asks for your OTP."
        ),
        "options": [
            {"id": "a", "text": "It says 'Do not share this OTP with anyone'", "isRedFlag": False,
             "explanation": "Genuine OTP messages always warn you not to share them."},
            {"id": "b", "text": "It is valid for only 5 minutes", "isRedFlag": False,
             "explanation": "Short expiry is a normal security feature, not pressure, when you started the login."},
            {"id": "c", "text": "It does not ask you to reply or call anyone", "isRedFlag": False,
             "explanation": "No request for action is a good sign. The danger is only if someone then asks you for this code."},
        ],
        "tactics": [],
        "verdict": "Safe, if you just tried to log in yourself.",
        "lesson": "An OTP is a key to your account. Use it yourself; never read it out to a caller, even one claiming to be the bank.",
    },
    {
        "id": "family-emergency",
        "title": "Your 'son' from a new number",
        "channel": "Phone call",
        "message": (
            "Papa, it's me! I had an accident and I'm in the hospital. My phone broke so this is a new number. "
            "Please send Rs 40,000 on this UPI right now for the operation. Don't tell mummy, she will panic."
        ),
        "options": [
            {"id": "a", "text": "A new number with a story about a broken phone", "isRedFlag": True,
             "explanation": "This explains away why the number is unfamiliar. AI can also clone a loved one's voice."},
            {"id": "b", "text": "'Send money right now'", "isRedFlag": True,
             "explanation": "Urgency stops you from calling your son on his real number to check."},
            {"id": "c", "text": "'Don't tell mummy'", "isRedFlag": True,
             "explanation": "Asking for secrecy stops other family members from spotting the scam."},
            {"id": "d", "text": "Payment to an unknown UPI ID", "isRedFlag": True,
             "explanation": "Hospitals do not take operation fees through a stranger's UPI ID."},
        ],
        "tactics": ["emotional_manipulation", "trust_exploitation", "artificial_urgency", "isolation_secrecy"],
        "verdict": "Scam. A family emergency impersonation, possibly with a cloned voice.",
        "lesson": "Hang up and call your family member on the number you already have. Agree on a family code word.",
    },
]

_BY_ID = {s["id"]: s for s in SCENARIOS}


def public_scenarios() -> list[dict]:
    """Scenarios without the answers."""
    return [
        {
            "id": s["id"],
            "title": s["title"],
            "channel": s["channel"],
            "message": s["message"],
            "options": [{"id": o["id"], "text": o["text"]} for o in s["options"]],
        }
        for s in SCENARIOS
    ]


def get_scenario(scenario_id: str) -> dict | None:
    return _BY_ID.get(scenario_id)


def check_answers(scenario: dict, selected_ids: list[str]) -> dict:
    selected = set(selected_ids)
    options = []
    for option in scenario["options"]:
        was_selected = option["id"] in selected
        options.append(
            {
                "id": option["id"],
                "text": option["text"],
                "isRedFlag": option["isRedFlag"],
                "selected": was_selected,
                "correct": was_selected == option["isRedFlag"],
                "explanation": option["explanation"],
            }
        )
    score = sum(o["correct"] for o in options)
    return {
        "scenarioId": scenario["id"],
        "score": score,
        "total": len(options),
        "allCorrect": score == len(options),
        "options": options,
        "tactics": [{"id": t, "name": TACTICS[t]["name"], "why": TACTICS[t]["why"]} for t in scenario["tactics"]],
        "verdict": scenario["verdict"],
        "lesson": scenario["lesson"],
    }
