import asyncio

from fastapi.testclient import TestClient

from app import live, main
from app.config import Settings
from app.schemas import AiCoach, AiTactic

client = TestClient(main.app)

SCAM_CALL = (
    "hello sir this is inspector sharma from cbi mumbai your aadhaar is linked to a money laundering case "
    "you are under digital arrest do not tell your family stay on the call and transfer the money to rbi account "
    "within 2 hours"
)


def _coach(**overrides):
    base = dict(
        riskScore=92,
        scamCategory="Digital Arrest Scam",
        manipulationTactics=[
            AiTactic(tactic="isolation_secrecy", evidence="do not tell your family", explanation="x", severity="HIGH")
        ],
        alert="This is a fake police call. Do not pay.",
        sayThis="I will verify this with the official number myself. Goodbye.",
        askThis=["What is your badge number?", "Which office landline can I call back?"],
        doNot=["Do not transfer any money.", "Do not stay on the call."],
    )
    base.update(overrides)
    return AiCoach(**base)


def _with_gemini(monkeypatch, result):
    monkeypatch.setattr(live, "settings", Settings(gemini_api_key="test-key"))

    async def fake(prompt):
        if isinstance(result, Exception):
            raise result
        return result

    monkeypatch.setattr(live, "ask_gemini_live", fake)


def test_short_transcript_returns_listening_without_ai(monkeypatch):
    _with_gemini(monkeypatch, AssertionError("must not call Gemini"))
    body = client.post("/api/live/coach", json={"transcript": "hello?"}).json()
    assert body["riskLevel"] == "LOW" and body["shouldHangUp"] is False
    assert body["notice"] == live.LINES["en"]["listening"]


def test_offline_scam_call_says_hang_up():
    body = client.post("/api/live/coach", json={"transcript": SCAM_CALL}).json()
    assert body["engine"] == "demo" and body["shouldHangUp"] is True
    assert body["riskLevel"] in ("HIGH", "CRITICAL")
    assert body["sayThis"] == live.LINES["en"]["exit"]
    assert len(body["askThis"]) >= 2 and len(body["doNot"]) >= 2


def test_gemini_lines_pass_through_when_safe(monkeypatch):
    _with_gemini(monkeypatch, _coach())
    result = asyncio.run(live.coach_call(SCAM_CALL))
    assert result.engine == "gemini" and result.shouldHangUp is True
    assert result.sayThis.endswith("Goodbye.")
    assert result.manipulationTactics[0].evidenceVerified is True


def test_unsafe_or_call_prolonging_lines_are_replaced(monkeypatch):
    _with_gemini(
        monkeypatch,
        _coach(
            sayThis="Okay sir, please tell me where to send the OTP.",
            askThis=["Should I share my Aadhaar number to confirm?", "Please install AnyDesk?"],
            doNot=["Stay calm and listen."],
        ),
    )
    result = asyncio.run(live.coach_call(SCAM_CALL))
    assert result.sayThis == live.LINES["en"]["exit"]
    assert result.askThis == live.LINES["en"]["ask"][:2]
    assert all(line.startswith("Do not") for line in result.doNot)


def test_high_risk_requires_an_exit_line(monkeypatch):
    _with_gemini(monkeypatch, _coach(sayThis="Can you repeat your name please?"))
    assert asyncio.run(live.coach_call(SCAM_CALL)).sayThis == live.LINES["en"]["exit"]


def test_low_risk_keeps_neutral_question(monkeypatch):
    _with_gemini(monkeypatch, _coach(riskScore=10, sayThis="May I know which company you are calling from?"))
    result = asyncio.run(live.coach_call("hi this is ravi from the gas agency about your cylinder booking"))
    assert result.shouldHangUp is False and result.sayThis.startswith("May I know")


def test_gemini_failure_falls_back_in_hindi(monkeypatch):
    _with_gemini(monkeypatch, TimeoutError())
    result = asyncio.run(live.coach_call(SCAM_CALL, "hi"))
    assert result.engine == "demo" and result.notice == live.LINES["hi"]["busy"]
    assert result.sayThis == live.LINES["hi"]["exit"]


def test_long_transcript_is_trimmed_and_redacted():
    transcript = ("blah " * 2000) + "call me on 9876543210 now"
    body = client.post("/api/live/coach", json={"transcript": transcript}).json()
    assert len(body["analyzedText"]) <= 4000
    assert "9876543210" not in body["analyzedText"] and "[PHONE]" in body["analyzedText"]


def test_safety_filter():
    assert live.is_safe_to_say("I will never share my OTP.")
    assert not live.is_safe_to_say("Tell me the OTP you received.")
    assert not live.is_safe_to_say("You are a liar and a cheat.")
    assert not live.is_safe_to_say("Do not hang up, just send the OTP now.")
    assert all(live.is_safe_to_say(line) for lines in live.LINES.values() for line in lines["doNot"] + lines["ask"])


def test_high_risk_verdict_is_reused_for_the_rest_of_the_call(monkeypatch):
    calls = []

    async def fake(prompt):
        calls.append(prompt)
        return _coach()

    monkeypatch.setattr(live, "settings", Settings(gemini_api_key="test-key"))
    monkeypatch.setattr(live, "ask_gemini_live", fake)
    first = asyncio.run(live.coach_call(SCAM_CALL))
    later = asyncio.run(live.coach_call(SCAM_CALL + " sir are you still there please answer"))
    assert len(calls) == 1 and first.shouldHangUp and later.shouldHangUp
    assert later.analyzedText.endswith("please answer")


def test_sticky_verdict_refreshes_after_the_call_grows_but_never_drops_below_high(monkeypatch):
    replies = [_coach(scamCategory="Courier / Parcel Scam"), _coach(riskScore=20, scamCategory="Digital Arrest Scam")]
    calls = []

    async def fake(prompt):
        calls.append(prompt)
        return replies[len(calls) - 1]

    monkeypatch.setattr(live, "settings", Settings(gemini_api_key="test-key"))
    monkeypatch.setattr(live, "ask_gemini_live", fake)
    asyncio.run(live.coach_call(SCAM_CALL))
    grown = SCAM_CALL + " caller: you are under digital arrest, share the otp now" * 8
    later = asyncio.run(live.coach_call(grown))
    assert len(calls) == 2
    assert later.scamCategory == "Digital Arrest Scam"
    assert later.riskLevel == "HIGH" and later.shouldHangUp and later.sayThis.endswith("Goodbye.")


def test_sticky_verdict_survives_a_failed_refresh(monkeypatch):
    calls = []

    async def fake(prompt):
        calls.append(prompt)
        if len(calls) > 1:
            raise TimeoutError
        return _coach()

    monkeypatch.setattr(live, "settings", Settings(gemini_api_key="test-key"))
    monkeypatch.setattr(live, "ask_gemini_live", fake)
    asyncio.run(live.coach_call(SCAM_CALL))
    later = asyncio.run(live.coach_call(SCAM_CALL + " hello are you listening to me" * 15))
    assert len(calls) == 2 and later.engine == "gemini" and later.riskLevel == "CRITICAL"

