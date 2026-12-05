from fastapi.testclient import TestClient

from app import main
from app.samples import SAMPLES

client = TestClient(main.app)


def test_health():
    body = client.get("/api/health").json()
    assert body["status"] == "ok"


def test_samples_and_tactics():
    assert len(client.get("/api/samples").json()) == len(SAMPLES)
    tactics = client.get("/api/tactics").json()["tactics"]
    assert {t["id"] for t in tactics} >= {"authority_impersonation", "credential_harvesting"}


def test_analyze_returns_full_response_offline():
    res = client.post("/api/analyze", json={"message": SAMPLES[0]["message"], "channel": "call_transcript"})
    assert res.status_code == 200
    body = res.json()
    assert body["engine"] == "demo" and body["riskLevel"] == "CRITICAL"
    assert body["manipulationTactics"] and all(t["evidenceVerified"] for t in body["manipulationTactics"])
    assert "1930" in body["reportingAdvice"]
    assert res.headers["content-security-policy"].startswith("default-src 'self'")
    assert res.headers["x-content-type-options"] == "nosniff"


def test_analyze_rejects_bad_input():
    assert client.post("/api/analyze", json={"message": "   hi  "}).status_code == 422
    assert client.post("/api/analyze", json={"message": "x" * 6000}).status_code == 413
    assert client.post("/api/analyze", json={"message": "valid message here", "channel": "fax"}).status_code == 422


def test_analyze_is_rate_limited(monkeypatch):
    monkeypatch.setattr(main.limiter, "limit", 2)
    payload = {"message": "Your parcel is held at customs, pay now."}
    codes = [client.post("/api/analyze", json=payload).status_code for _ in range(3)]
    assert codes == [200, 200, 429]
    assert "wait a minute" in client.post("/api/analyze", json=payload).json()["detail"]


def test_quiz_round_trip_hides_answers_until_checked():
    scenarios = client.get("/api/quiz").json()["scenarios"]
    first = scenarios[0]
    assert "isRedFlag" not in first["options"][0]
    res = client.post("/api/quiz/check", json={"scenarioId": first["id"], "selectedOptionIds": ["a", "b", "c"]})
    body = res.json()
    assert res.status_code == 200 and body["total"] == len(first["options"])
    assert all("why" in t for t in body["tactics"])
    assert client.post("/api/quiz/check", json={"scenarioId": "nope", "selectedOptionIds": []}).status_code == 404


def test_unknown_api_route_is_json_404():
    res = client.get("/api/does-not-exist")
    assert res.status_code == 404 and res.json()["detail"] == "Not found."
