import base64

from fastapi.testclient import TestClient

from app import main, transcribe
from app.config import Settings
from app.schemas import AiTranscript, TranscriptLine

client = TestClient(main.app)
AUDIO = base64.b64encode(b"\x00" * 4000).decode()


def test_rejects_unsupported_format_and_large_files():
    assert client.post("/api/intel/transcribe", json={"audioBase64": AUDIO, "mimeType": "video/mp4"}).status_code == 415
    big = base64.b64encode(b"\x00" * (10 * 1024 * 1024 + 10)).decode()
    assert client.post("/api/intel/transcribe", json={"audioBase64": big, "mimeType": "audio/mpeg"}).status_code in (413, 422)
    assert client.post("/api/intel/transcribe", json={"audioBase64": "not base64!", "mimeType": "audio/wav"}).status_code == 422


def test_transcribes_and_labels_speakers(monkeypatch):
    monkeypatch.setattr(transcribe, "settings", Settings(gemini_api_key="test-key"))

    async def fake(contents, **kwargs):
        assert contents[0].inline_data.mime_type == "audio/mpeg"
        return AiTranscript(
            lines=[
                TranscriptLine(speaker="Caller", text="This is CBI.  You are under arrest."),
                TranscriptLine(speaker="Receiver", text="Who is this?"),
            ],
            language="English",
            quality="GOOD",
            notice="",
        ), "gemini-test"

    monkeypatch.setattr(transcribe, "generate_with_fallback", fake)
    body = client.post("/api/intel/transcribe", json={"audioBase64": AUDIO, "mimeType": "audio/mpeg"}).json()
    assert body["transcript"] == "Caller: This is CBI. You are under arrest.\nReceiver: Who is this?"
    assert body["quality"] == "GOOD" and body["notice"] is None and body["model"] == "gemini-test"


def test_silent_audio_is_poor(monkeypatch):
    monkeypatch.setattr(transcribe, "settings", Settings(gemini_api_key="test-key"))

    async def fake(contents, **kwargs):
        return AiTranscript(lines=[], language="", quality="GOOD", notice=""), "gemini-test"

    monkeypatch.setattr(transcribe, "generate_with_fallback", fake)
    body = client.post("/api/intel/transcribe", json={"audioBase64": AUDIO, "mimeType": "audio/wav"}).json()
    assert body["lines"] == [] and body["quality"] == "POOR" and body["notice"]
