"""Sample scam scenarios for the analyzer, and the awareness-simulator quiz bank.

All names, numbers and links below are fictional and for demonstration only.
"""

from __future__ import annotations

from .tactics import TACTICS

SAMPLES: list[dict] = [
    {
        "id": "cbi-digital-arrest",
        "title": "Fake CBI digital arrest",
        "channel": "call_transcript",
        "category": "Digital Arrest Scam",
        "message": (
            "Caller: Good afternoon, I am Inspector Rajesh Sharma calling from CBI Mumbai cyber crime branch. "
            "A parcel booked on your Aadhaar was seized by customs and it contained MDMA drugs and 5 fake passports. "
            "A money laundering case has been registered against you and an arrest warrant is issued. "
            "You are now under digital arrest. Stay on this video call and do not disconnect. "
            "Do not tell your family, this is a matter of national security. "
            "To prove your innocence you must transfer your savings to the RBI verification account within 2 hours. "
            "The money will be refunded after verification, otherwise officers will reach your house today."
        ),
    },
    {
        "id": "bank-kyc-otp",
        "title": "Bank KYC and OTP theft",
        "channel": "sms",
        "category": "Bank / KYC / OTP Scam",
        "message": (
            "Dear Customer, your SBI YONO account will be BLOCKED today due to pending KYC update. "
            "Update your PAN immediately at http://sbi-kyc-update.top/verify to avoid suspension. "
            "Our executive will call you, please share the OTP received to complete verification. - SBI Team"
        ),
    },
    {
        "id": "courier-customs",
        "title": "Courier delivery scam",
        "channel": "sms",
        "category": "Courier / Parcel Scam",
        "message": (
            "India Post: Your package is held at our warehouse due to incomplete address. "
            "Pay a redelivery fee of Rs 25 within 12 hours or the parcel will be returned to sender. "
            "Update details here: https://indiapost-redelivery.xyz/track"
        ),
    },
    {
        "id": "wfh-job",
        "title": "Fake work-from-home job",
        "channel": "whatsapp",
        "category": "Job / Task Scam",
        "message": (
            "Hello! I am Priya from Amazon HR team. We are hiring part-time work from home. "
            "Just like YouTube videos and rate hotels, earn Rs 3000 to 8000 per day. No experience needed. "
            "Limited slots available, reply YES today. After joining our Telegram task group, "
            "pay a refundable registration fee of Rs 1500 to unlock premium tasks."
        ),
    },
    {
        "id": "investment",
        "title": "Fake investment opportunity",
        "channel": "whatsapp",
        "category": "Investment / Trading Scam",
        "message": (
            "Congratulations! You have been selected for our exclusive VIP stock trading group run by SEBI-registered experts. "
            "Members are getting guaranteed returns of 300% in 30 days. Double your money with zero risk. "
            "Only 5 seats left, offer closes tonight. Install our trading app from the link and deposit minimum Rs 10,000 to start. "
            "Don't discuss with others, this tip is confidential."
        ),
    },
    {
        "id": "genuine-otp",
        "title": "Genuine bank OTP (safe example)",
        "channel": "sms",
        "category": "No Clear Scam Indicators",
        "message": (
            "482913 is your OTP for a transaction of Rs 1,250.00 at Swiggy on your HDFC Bank card ending 4421. "
            "Valid for 5 minutes. Do not share this OTP with anyone. If not initiated by you, call the number on the back of your card."
        ),
    },
]


def _tactic(tid: str) -> dict:
    info = TACTICS[tid]
    return {"id": tid, "name": info["name"], "description": info["description"], "why": info["why"]}


QUIZ: list[dict] = [
    {
        "id": "quiz-digital-arrest",
        "title": "The 'CBI officer' video call",
        "category": "Digital Arrest Scam",
        "channel": "Video call",
        "message": (
            "\"This is Officer Verma from CBI. Your Aadhaar is linked to a money laundering case. "
            "You are under digital arrest. Stay on this video call and do not tell anyone at home. "
            "Transfer Rs 4,50,000 to our secure RBI account in the next one hour to clear your name.\""
        ),
        "question": "Which of these are red flags? Select all that apply.",
        "options": [
            {"id": "a", "text": "The caller says you are under 'digital arrest' on a video call", "isRedFlag": True,
             "explanation": "There is no such thing as a 'digital arrest' in Indian law. Police never arrest anyone over a video call."},
            {"id": "b", "text": "You are told not to tell anyone at home", "isRedFlag": True,
             "explanation": "Secrecy isolates you from people who would recognise the scam. Real officials never ask this."},
            {"id": "c", "text": "You are asked to transfer money to an 'RBI account' within one hour", "isRedFlag": True,
             "explanation": "No government agency asks you to transfer money to 'verify' it. The tight deadline stops you from checking."},
            {"id": "d", "text": "The caller gives his name and designation", "isRedFlag": False,
             "explanation": "Giving a name is not a red flag on its own, but anyone can claim a name and rank. It proves nothing."},
        ],
        "tactics": ["authority_impersonation", "fear_induction", "isolation_secrecy", "artificial_urgency", "financial_pressure"],
        "lesson": "Hang up. Real police, CBI or courts never demand money or secrecy on a call. Call 1930 if you are scared or have already paid.",
    },
    {
        "id": "quiz-bank-kyc",
        "title": "The KYC 'account blocked' SMS",
        "category": "Bank / KYC / OTP Scam",
        "channel": "SMS",
        "message": (
            "\"Dear customer, your bank account will be suspended TODAY as your KYC has expired. "
            "Click http://kyc-bank-verify.xyz to update now. Our officer will call; share the OTP to confirm.\""
        ),
        "question": "Which of these are red flags? Select all that apply.",
        "options": [
            {"id": "a", "text": "It threatens to suspend your account today", "isRedFlag": True,
             "explanation": "Threats with same-day deadlines create panic. Banks give written notice and time to update KYC at a branch or in the official app."},
            {"id": "b", "text": "The link is a strange website, not your bank's official domain", "isRedFlag": True,
             "explanation": "Unusual domains like '.xyz' are a common sign of fake pages built to steal your login details."},
            {"id": "c", "text": "It asks you to share an OTP with an 'officer'", "isRedFlag": True,
             "explanation": "An OTP is like the key to your account. No real bank employee will ever ask for it."},
            {"id": "d", "text": "It starts with 'Dear customer'", "isRedFlag": False,
             "explanation": "Generic greetings are common in scams, but many real messages use them too. On its own, this is weak evidence."},
        ],
        "tactics": ["fear_induction", "artificial_urgency", "credential_harvesting", "authority_impersonation"],
        "lesson": "Never click KYC links in SMS. Open your bank's official app or visit a branch. Never share an OTP with anyone.",
    },
    {
        "id": "quiz-fake-job",
        "title": "The 'easy money' job offer",
        "category": "Job / Task Scam",
        "channel": "WhatsApp",
        "message": (
            "\"Hi! Part-time job from home. Like videos and earn Rs 5,000 per day. "
            "Limited seats! Pay a small refundable registration fee of Rs 999 to join our Telegram task group today.\""
        ),
        "question": "Which of these are red flags? Select all that apply.",
        "options": [
            {"id": "a", "text": "Very high pay for very easy work", "isRedFlag": True,
             "explanation": "Rs 5,000 a day for liking videos is unrealistic. Greed is the hook that makes you ignore other warnings."},
            {"id": "b", "text": "You must pay a 'registration fee' to get the job", "isRedFlag": True,
             "explanation": "Real employers pay you; they do not charge you to join. 'Refundable' fees are rarely refunded."},
            {"id": "c", "text": "'Limited seats' pressure to join today", "isRedFlag": True,
             "explanation": "Fake scarcity pushes you to decide before you can research the company."},
            {"id": "d", "text": "The job is described as part-time", "isRedFlag": False,
             "explanation": "Part-time jobs are normal. The problem is the fee and the unrealistic pay, not the hours."},
        ],
        "tactics": ["reward_greed", "financial_pressure", "artificial_urgency", "trust_exploitation"],
        "lesson": "Never pay to get a job. Check the company on its official website and never move to Telegram 'task' groups.",
    },
]

_QUIZ_BY_ID = {q["id"]: q for q in QUIZ}


def public_quiz() -> list[dict]:
    """Quiz scenarios without the answers."""
    return [
        {
            "id": q["id"],
            "title": q["title"],
            "category": q["category"],
            "channel": q["channel"],
            "message": q["message"],
            "question": q["question"],
            "options": [{"id": o["id"], "text": o["text"]} for o in q["options"]],
        }
        for q in QUIZ
    ]


def check_quiz(scenario_id: str, selected: list[str]) -> dict | None:
    scenario = _QUIZ_BY_ID.get(scenario_id)
    if scenario is None:
        return None
    chosen = set(selected)
    options = []
    score = 0
    for o in scenario["options"]:
        is_selected = o["id"] in chosen
        correct = is_selected == o["isRedFlag"]
        score += int(correct)
        options.append({**o, "selected": is_selected, "correct": correct})
    total = len(options)
    all_correct = score == total
    if all_correct:
        verdict = "Perfect! You spotted every red flag and avoided the decoy."
    elif score >= total - 1:
        verdict = "Very close! Review the explanation below for the one you missed."
    else:
        verdict = "Good try. Scammers are skilled at this. Read why each option matters."
    return {
        "scenarioId": scenario_id,
        "score": score,
        "total": total,
        "allCorrect": all_correct,
        "options": options,
        "tactics": [_tactic(t) for t in scenario["tactics"]],
        "verdict": verdict,
        "lesson": scenario["lesson"],
    }
