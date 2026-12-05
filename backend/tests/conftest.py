import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import analyzer, intel, live, main, scambait  # noqa: E402
from app.config import Settings  # noqa: E402


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    """Every test runs without a real API key unless it mocks Gemini itself."""
    offline_settings = Settings(gemini_api_key="")
    monkeypatch.setattr(analyzer, "settings", offline_settings)
    monkeypatch.setattr(live, "settings", offline_settings)
    monkeypatch.setattr(scambait, "settings", offline_settings)
    monkeypatch.setattr(intel, "settings", offline_settings)
    scambait._cache.clear()
    intel._cache.clear()
    for limiter in (main.limiter, main.live_limiter, main.bait_limiter, main.intel_limiter, main.transcribe_limiter):
        monkeypatch.setattr(limiter, "_hits", type(limiter._hits)(limiter._hits.default_factory))
    analyzer.cache.clear()
    live._cache.clear()
    live._sticky.clear()
    yield
    analyzer.cache.clear()
    live._cache.clear()
    live._sticky.clear()
