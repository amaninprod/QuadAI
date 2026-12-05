import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import analyzer, main  # noqa: E402
from app.config import Settings  # noqa: E402


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    """Every test runs without a real API key unless it mocks Gemini itself."""
    monkeypatch.setattr(analyzer, "settings", Settings(gemini_api_key=""))
    monkeypatch.setattr(main.limiter, "_hits", type(main.limiter._hits)(main.limiter._hits.default_factory))
    analyzer.cache.clear()
    yield
    analyzer.cache.clear()
