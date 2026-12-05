import asyncio

from fastapi.testclient import TestClient

from app import intel, main
from app.config import Settings
from app.schemas import AiIntel, AiIntelItem, AiIntelStep, AiIntelTactic, AiIntelThreat, AiIntelUrgency, IntelRequest

client = TestClient(main.app)
SCAM = (
    "This is Officer Verma from Mumbai Cyber Crime. You are under digital arrest. Do not tell your family. "
    "Share your Aadhaar and transfer your savings to the RBI verification account within 2 hours."
)


def _ai(**overrides):
    base = dict(
        executiveSummary="A fake police officer demands money.",
        category="Digital Arrest Scam",
        riskScore=95,
        confidence="HIGH",
        impersonatedIdentity="Officer, Mumbai Cyber Crime",
        identityStatus="observed",
        identityEvidence="This is Officer Verma from Mumbai Cyber Crime",
        sensitiveInfoRequested=[
            AiIntelItem(item="Aadhaar", status="observed", evidence="Share your Aadhaar"),
            AiIntelItem(item="OTP", status="observed", evidence="send the OTP now"),
        ],
        paymentRequests=[AiIntelItem(item="Transfer", status="inferred", evidence="Savings to a fake RBI account")],
        threatsAndPromises=[AiIntelThreat(type="threat", text="Arrest", status="observed", evidence="You are under digital arrest")],
        urgency=[AiIntelUrgency(text="Deadline", status="observed", evidence="within 2 hours")],
        tactics=[AiIntelTactic(tactic="isolation_secrecy", evidence="Do not tell your family")],
        timeline=[AiIntelStep(actor="scammer", summary="Claims to be police", evidence="invented quote")],
        predictedNextAction="financial_pressure",
        predictedRationale="Money is always the goal.",
        recommendedActions=["Hang up.", "Call 1930."],
        evidenceSummary=["Claims to be police"],
    )
    base.update(overrides)
    return AiIntel(**base)


def test_offline_report_extracts_observed_facts():
    res = client.post("/api/intel/report", json={"text": SCAM, "source": "message"})
    body = res.json()
    assert res.status_code == 200 and body["engine"] == "demo"
    assert body["classification"]["riskLevel"] in ("HIGH", "CRITICAL")
    assert body["impersonatedIdentity"]["status"] == "observed"
    assert "Aadhaar" in [i["item"] for i in body["sensitiveInfoRequested"]]
    assert body["paymentRequests"] and body["urgency"] and body["tactics"]


def test_gemini_findings_are_verified(monkeypatch):
    monkeypatch.setattr(intel, "settings", Settings(gemini_api_key="test-key"))

    async def fake(prompt, **kwargs):
        return _ai(), "gemini-test"

    monkeypatch.setattr(intel, "generate_with_fallback", fake)
    report = asyncio.run(intel.build_report(IntelRequest(text=SCAM, scamAnalysis={"riskScore": 88})))
    items = {i.item: i for i in report.sensitiveInfoRequested}
    assert items["Aadhaar"].status == "observed"
    assert items["OTP"].status == "inferred" and items["OTP"].evidence.startswith("Not an exact quote")
    assert report.paymentRequests[0].status == "inferred"
    assert report.timeline[0].evidence is None
    assert report.classification.riskScore == 88 and report.classification.riskLevel == "CRITICAL"
    assert report.predictedNextAction.text.startswith("Ask you to pay")


def test_conversation_source_builds_timeline():
    body = client.post(
        "/api/intel/report",
        json={
            "source": "scambait",
            "conversation": [{"role": "scammer", "text": SCAM}, {"role": "user", "text": "Which office, beta?"}],
        },
    ).json()
    assert [s["actor"] for s in body["timeline"]] == ["scammer", "victim"]


def test_empty_report_request_is_rejected():
    assert client.post("/api/intel/report", json={"text": "hi"}).status_code == 422
