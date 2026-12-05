"""Runtime configuration, read once from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[2]

# Load backend/.env first, then the repository root .env (neither overrides real env vars).
load_dotenv(ROOT_DIR / "backend" / ".env")
load_dotenv(ROOT_DIR / ".env")


def _split_csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


ModelSpec = tuple[str, Optional[int]]  # (model id, thinking budget or None for the model default)


def _model_chain(value: str) -> list[ModelSpec]:
    chain: list[ModelSpec] = []
    for item in _split_csv(value):
        name, _, budget = item.partition(":")
        chain.append((name.strip(), int(budget) if budget.strip() else None))
    return chain


@dataclass(frozen=True)
class Settings:
    gemini_api_key: str = field(default_factory=lambda: os.getenv("GEMINI_API_KEY", "").strip())
    gemini_model: str = field(default_factory=lambda: os.getenv("GEMINI_MODEL", "gemini-3.5-flash").strip())
    gemini_timeout_seconds: float = field(
        default_factory=lambda: float(os.getenv("GEMINI_TIMEOUT_SECONDS", "25"))
    )
    max_message_chars: int = field(default_factory=lambda: int(os.getenv("MAX_MESSAGE_CHARS", "5000")))
    min_message_chars: int = 8
    rate_limit_per_minute: int = field(default_factory=lambda: int(os.getenv("RATE_LIMIT_PER_MINUTE", "20")))
    # Tried in order when the previous model is rate-limited, overloaded or slow. Each free-tier model has
    # its own quota, so a chain keeps answers coming from the AI instead of the offline rules.
    gemini_fallback_models: list[ModelSpec] = field(
        default_factory=lambda: _model_chain(
            os.getenv("GEMINI_FALLBACK_MODELS", "gemini-3-flash-preview,gemini-3.1-flash-lite")
        )
    )
    # Live Call Shield: small, fast responses while the call is still going. "model:budget" sets thinking.
    gemini_live_models: list[ModelSpec] = field(
        default_factory=lambda: _model_chain(
            os.getenv("GEMINI_LIVE_MODELS", "gemini-3.1-flash-lite,gemini-3.5-flash:0,gemini-3-flash-preview:0")
        )
    )
    gemini_live_timeout_seconds: float = field(
        default_factory=lambda: float(os.getenv("GEMINI_LIVE_TIMEOUT_SECONDS", "12"))
    )
    live_rate_limit_per_minute: int = field(
        default_factory=lambda: int(os.getenv("LIVE_RATE_LIMIT_PER_MINUTE", "30"))
    )
    max_live_chars: int = 4000
    cors_origins: list[str] = field(
        default_factory=lambda: _split_csv(
            os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        )
    )
    frontend_dist: Path = field(
        default_factory=lambda: Path(os.getenv("FRONTEND_DIST", str(ROOT_DIR / "frontend" / "dist")))
    )

    @property
    def ai_enabled(self) -> bool:
        return bool(self.gemini_api_key)


settings = Settings()
