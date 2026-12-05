"""Thin wrapper around the official Google Gen AI SDK with a hard timeout."""

from __future__ import annotations

import asyncio
import json

from google import genai
from google.genai import types

from .prompt import SYSTEM_PROMPT, build_user_prompt
from .schemas import AiAnalysis


class GeminiError(RuntimeError):
    """Raised when Gemini fails, times out, or returns unusable output."""


class GeminiAnalyzer:
    def __init__(self, api_key: str, model: str, timeout_seconds: float) -> None:
        self._client = genai.Client(api_key=api_key)
        self.model = model
        self._timeout = timeout_seconds

    async def analyze(self, message: str, channel: str, category_hint: str | None) -> AiAnalysis:
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=AiAnalysis,
            temperature=0.2,
            max_output_tokens=4096,
        )
        try:
            response = await asyncio.wait_for(
                self._client.aio.models.generate_content(
                    model=self.model,
                    contents=build_user_prompt(message, channel, category_hint),
                    config=config,
                ),
                timeout=self._timeout,
            )
        except asyncio.TimeoutError as exc:
            raise GeminiError("The AI took too long to respond.") from exc
        except Exception as exc:  # network, quota, auth, safety blocks
            raise GeminiError(f"The AI request failed: {type(exc).__name__}") from exc

        raw = (response.text or "").strip()
        if not raw:
            raise GeminiError("The AI returned an empty response.")
        try:
            return AiAnalysis.model_validate(json.loads(raw))
        except (json.JSONDecodeError, ValueError) as exc:
            raise GeminiError("The AI returned a response in an unexpected format.") from exc
