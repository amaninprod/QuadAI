"""Turns a message into a verified AnalysisResponse: redact, ask Gemini, check, fall back."""

from __future__ import annotations

import asyncio
import hashlib
import logging
import re
import time
from collections import OrderedDict

from google import genai
from google.genai import types
from pydantic import BaseModel

from .config import settings
from .demo import demo_analysis
from .prompt import SYSTEM_PROMPT, build_user_prompt
from .redact import redact
from .schemas import AiAnalysis, AiTactic, AnalysisResponse, ManipulationTactic
from .tactics import LOW_RISK_REPORTING_ADVICE, REPORTING_ADVICE, TACTICS, risk_level_for

logger = logging.getLogger("scamurai.analyzer")
# Gemini 3 responses carry a thought signature part; the SDK warns about it on every call.
logging.getLogger("google_genai.types").setLevel(logging.ERROR)

_SEVERITY_RANK = {"HIGH": 3, "MEDIUM": 2, "LOW": 1}
_QUOTES = str.maketrans({"‘": "'", "’": "'", "“": '"', "”": '"', "–": "-", "—": "-"})

AI_BUSY_NOTICE = (
    "The AI service did not respond in time, so this result comes from Scamurai's offline safety rules. "
    "It is still a useful guide."
)
NO_KEY_NOTICE = "Running in offline mode (no AI key configured). This result comes from built-in safety rules."


# ---------- Evidence checks and clean-up ----------


def _normalise(text: str) -> str:
    text = re.sub(r"\s+", " ", text.translate(_QUOTES).lower())
    return text.strip(" .,!?:;\"'")


def evidence_in_text(evidence: str, text: str) -> bool:
    """True when the quoted evidence really appears in the analysed message."""
    quote = _normalise(evidence)
    return len(quote) >= 3 and quote in _normalise(text)


def _clip(value: str, limit: int) -> str:
    value = (value or "").strip()
    return value if len(value) <= limit else value[: limit - 1].rstrip() + "…"


def _clean_list(items: list[str], max_items: int, max_chars: int) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        text = _clip(item, max_chars)
        if text and text.lower() not in seen:
            seen.add(text.lower())
            out.append(text)
    return out[:max_items]


def clamp_score(value: int) -> int:
    return max(0, min(100, int(value)))


def verified_tactics(raw: list[AiTactic], analysed_text: str) -> list[ManipulationTactic]:
    """Drops unknown ids, keeps the strongest entry per tactic, and checks each quote."""
    strongest: dict[str, AiTactic] = {}
    for tactic in raw:
        if tactic.tactic not in TACTICS:
            continue
        current = strongest.get(tactic.tactic)
        if current is None or _SEVERITY_RANK[tactic.severity] > _SEVERITY_RANK[current.severity]:
            strongest[tactic.tactic] = tactic

    return sorted(
        (
            ManipulationTactic(
                id=tid,
                name=TACTICS[tid]["name"],
                evidence=_clip(t.evidence, 300),
                explanation=_clip(t.explanation, 400),
                severity=t.severity,
                evidenceVerified=evidence_in_text(t.evidence, analysed_text),
            )
            for tid, t in strongest.items()
        ),
        key=lambda t: -_SEVERITY_RANK[t.severity],
    )


def finalize(
    ai: AiAnalysis,
    *,
    analysed_text: str,
    engine: str,
    redactions: int,
    notice: str | None = None,
    model: str | None = None,
) -> AnalysisResponse:
    """Applies the server's own rules on top of whatever the engine returned."""
    score = clamp_score(ai.riskScore)
    suspicious = score >= 30
    tactics = verified_tactics(ai.manipulationTactics, analysed_text)

    category = _clip(ai.scamCategory, 60) or (
        "Other Suspicious Message" if suspicious else "No Clear Scam Indicators"
    )

    return AnalysisResponse(
        riskScore=score,
        riskLevel=risk_level_for(score),
        scamCategory=category,
        summary=_clip(ai.summary, 600),
        isSuspicious=suspicious,
        insufficientContent=ai.insufficientContent,
        manipulationTactics=tactics,
        redFlags=_clean_list(ai.redFlags, 6, 160),
        recommendedActions=_clean_list(ai.recommendedActions, 5, 240),
        reportingAdvice=REPORTING_ADVICE if suspicious else LOW_RISK_REPORTING_ADVICE,
        limitations=_clip(ai.limitations, 400),
        engine=engine,
        model=(model or settings.gemini_model) if engine == "gemini" else None,
        notice=notice,
        redactions=redactions,
        analyzedText=analysed_text,
    )


# ---------- Small in-memory cache (identical messages are common when a scam goes viral) ----------


class _TTLCache:
    def __init__(self, max_items: int = 256, ttl_seconds: float = 3600) -> None:
        self._items: OrderedDict[str, tuple[float, AnalysisResponse]] = OrderedDict()
        self._max = max_items
        self._ttl = ttl_seconds

    def get(self, key: str) -> AnalysisResponse | None:
        entry = self._items.get(key)
        if entry is None:
            return None
        stored_at, value = entry
        if time.monotonic() - stored_at > self._ttl:
            self._items.pop(key, None)
            return None
        self._items.move_to_end(key)
        return value

    def set(self, key: str, value: AnalysisResponse) -> None:
        self._items[key] = (time.monotonic(), value)
        self._items.move_to_end(key)
        while len(self._items) > self._max:
            self._items.popitem(last=False)

    def clear(self) -> None:
        self._items.clear()


cache = _TTLCache()


# ---------- Gemini ----------

_client: genai.Client | None = None


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(
            api_key=settings.gemini_api_key,
            http_options=types.HttpOptions(timeout=int(settings.gemini_timeout_seconds * 1000)),
        )
    return _client


async def generate_structured(
    prompt: str | list,
    *,
    system: str,
    schema: type[BaseModel],
    model: str,
    timeout_seconds: float,
    thinking_budget: int | None = None,
) -> BaseModel:
    """One Gemini call that must return JSON matching `schema`, within a hard deadline."""
    config = types.GenerateContentConfig(
        system_instruction=system,
        response_mime_type="application/json",
        response_schema=schema,
        temperature=0.2,
    )
    if thinking_budget is not None:
        config.thinking_config = types.ThinkingConfig(thinking_budget=thinking_budget)
    response = await asyncio.wait_for(
        _get_client().aio.models.generate_content(model=model, contents=prompt, config=config),
        timeout=timeout_seconds,
    )
    if isinstance(response.parsed, schema):
        return response.parsed
    parts = response.candidates[0].content.parts if response.candidates else []
    return schema.model_validate_json("".join(p.text or "" for p in parts))


async def generate_with_fallback(
    prompt: str | list,
    *,
    system: str,
    schema: type[BaseModel],
    chain: list[tuple[str, int | None]],
    total_timeout_seconds: float,
) -> tuple[BaseModel, str]:
    """Tries each (model, thinking budget) in turn within one overall deadline. Returns (result, model used)."""
    loop = asyncio.get_running_loop()
    deadline = loop.time() + total_timeout_seconds
    last_error: Exception = TimeoutError("no model attempted")
    for index, (model, budget) in enumerate(chain):
        remaining = deadline - loop.time()
        if remaining < 1:
            break
        # Leave the later models some time: the first attempt gets at most two thirds of the budget.
        attempt = remaining if index == len(chain) - 1 else max(1.0, remaining * 2 / 3)
        try:
            result = await generate_structured(
                prompt, system=system, schema=schema, model=model, timeout_seconds=attempt, thinking_budget=budget
            )
            return result, model
        except Exception as exc:
            last_error = exc
            logger.info("Model %s failed (%s %s), trying next", model, type(exc).__name__, getattr(exc, "code", ""))
    raise last_error


async def ask_gemini(prompt: str) -> tuple[AiAnalysis, str]:
    return await generate_with_fallback(
        prompt,
        system=SYSTEM_PROMPT,
        schema=AiAnalysis,
        chain=[(settings.gemini_model, None), *settings.gemini_fallback_models],
        total_timeout_seconds=settings.gemini_timeout_seconds + 2,
    )


async def analyze_message(message: str, channel: str = "auto", category_hint: str | None = None) -> AnalysisResponse:
    redacted, redactions = redact(message)
    key = hashlib.sha256(f"{channel}|{category_hint or ''}|{redacted}".encode()).hexdigest()

    cached = cache.get(key)
    if cached is not None:
        return cached.model_copy(update={"cached": True})

    if settings.ai_enabled:
        try:
            ai, model = await ask_gemini(build_user_prompt(redacted, channel, category_hint))
            result = finalize(ai, analysed_text=redacted, engine="gemini", redactions=redactions, model=model)
            cache.set(key, result)
            return result
        except Exception as exc:  # network, quota, timeout or malformed output: never fail the user
            logger.warning("Gemini analysis failed, using offline rules: %s %s", type(exc).__name__, getattr(exc, "code", ""))
            notice = AI_BUSY_NOTICE
    else:
        notice = NO_KEY_NOTICE

    ai = demo_analysis(redacted, channel)
    return finalize(ai, analysed_text=redacted, engine="demo", redactions=redactions, notice=notice)
