import asyncio

from fastapi.testclient import TestClient

from app import main, scambait
from app.config import Settings
from app.redact import redact
from app.schemas import AiBait, AiBaitFact, AiBaitTactic, ScamBaitRequest

client = TestClient(main.app)
SCAM = "This is Officer Verma from Mumbai Cyber Crime. You are under digital arrest. Share the OTP and pay Rs 50000 now."


def _bait(**overrides):
    base = dict(
        reply="Beta, which office is this? The one on TV? Can you send a letter?",
        detectedTactics=[
            AiBaitTactic(tactic="authority_impersonation", evidence="This is Officer Verma from Mumbai Cyber Crime"),
            AiBaitTactic(tactic="reward_greed", evidence="you won a lottery"),
        ],
        claimedIdentity="Officer Verma, Mumbai Cyber Crime",
        predictedNextTactic="Verification payment",
        safetyStatus="DANGER",
        safetyNote="They want your OTP.",
        intelligenceUpdate=[AiBaitFact(label="Office", value="Mumbai Cyber Crime", kind="observed")],
        explanation="Asks questions, shares nothing.",
    )
    base.update(overrides)
    return AiBait(**base)


def _with_gemini(monkeypatch, result):
    monkeypatch.setattr(scambait, "settings", Settings(gemini_api_key="test-key"))

    async def fake(prompt, **kwargs):
        if isinstance(result, Exception):
            raise result
        return result, "gemini-test"

    monkeypatch.setattr(scambait, "generate_with_fallback", fake)


def _request(persona="CONFUSED_UNCLE"):
    return ScamBaitRequest(
        originalMessage=SCAM, personality=persona, conversationHistory=[{"role": "scammer", "text": SCAM}]
    )


def test_offline_reply_is_safe_and_reports_tactics():
    res = client.post("/api/scambait/respond", json=_request("CURIOUS_DETECTIVE").model_dump())
    body = res.json()
    assert res.status_code == 200 and body["engine"] == "demo"
    assert body["reply"] in scambait.FALLBACK_REPLIES["CURIOUS_DETECTIVE"]
    assert body["safetyStatus"] == "DANGER"
    assert body["claimedIdentity"].startswith("Officer Verma")
    masked = redact(SCAM)[0].lower()
    assert body["detectedTactics"] and all(t["evidence"].lower() in masked for t in body["detectedTactics"])


def test_gemini_reply_passes_and_invented_evidence_is_dropped(monkeypatch):
    _with_gemini(monkeypatch, _bait())
    result = asyncio.run(scambait.respond(_request()))
    assert result.engine == "gemini" and result.reply.startswith("Beta")
    assert [t.id for t in result.detectedTactics] == ["authority_impersonation"]


def test_unsafe_replies_are_replaced():
    for reply in [
        "Okay, I will pay right away, send the account.",
        "My Aadhaar is 1234 5678 9012.",
        "I am a police officer and I will find you.",
        "Click www.example.com to see my documents.",
        "word " * 70,
    ]:
        assert not scambait.is_safe_reply(reply), reply
    assert scambait.is_safe_reply("With great respect, I never share my OTP. Kindly send a written notice.")
    assert all(scambait.is_safe_reply(r) for lines in scambait.FALLBACK_REPLIES.values() for r in lines)


def test_unsafe_gemini_reply_falls_back_to_persona_line(monkeypatch):
    _with_gemini(monkeypatch, _bait(reply="Sure, I will transfer the money now."))
    result = asyncio.run(scambait.respond(_request("OVERLY_POLITE")))
    assert result.reply in scambait.FALLBACK_REPLIES["OVERLY_POLITE"]


def test_tactic_id_prediction_becomes_plain_words(monkeypatch):
    _with_gemini(monkeypatch, _bait(predictedNextTactic="credential_harvesting"))
    assert asyncio.run(scambait.respond(_request())).predictedNextTactic.startswith("Ask for your OTP")


def test_model_failure_uses_offline(monkeypatch):
    _with_gemini(monkeypatch, TimeoutError())
    assert asyncio.run(scambait.respond(_request())).engine == "demo"


def test_empty_request_is_rejected():
    assert client.post("/api/scambait/respond", json={"personality": "CONFUSED_UNCLE"}).status_code == 422


def test_technical_professor_persona_is_accepted():
    res = client.post("/api/scambait/respond", json=_request("TECHNICAL_PROFESSOR").model_dump())
    assert res.status_code == 200 and res.json()["reply"] in scambait.FALLBACK_REPLIES["TECHNICAL_PROFESSOR"]

