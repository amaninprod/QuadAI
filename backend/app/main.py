"""Scamurai API: analyse suspicious messages and serve the built frontend."""

from __future__ import annotations

import logging
import time
from collections import defaultdict, deque

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse

from . import analyzer
from .config import settings
from .intel import build_report
from .live import coach_call
from .transcribe import transcribe
from .scambait import respond as scambait_respond
from .samples import SAMPLES, check_quiz, public_quiz
from .schemas import (
    AnalysisResponse,
    AnalyzeRequest,
    IntelReport,
    IntelRequest,
    LiveCoachRequest,
    LiveCoachResponse,
    QuizCheckRequest,
    QuizCheckResponse,
    ScamBaitRequest,
    ScamBaitResponse,
    TranscribeRequest,
    TranscribeResponse,
)
from .tactics import SCAM_CATEGORIES, TACTICS

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")

app = FastAPI(
    title="Scamurai API",
    version="1.0.0",
    description="Exposes the psychological manipulation inside suspicious messages and says what to do next.",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

_CSP = (
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "img-src 'self' data:; connect-src 'self'; font-src 'self' https://fonts.gstatic.com; "
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "microphone=(self), camera=(), geolocation=()")
    if not request.url.path.startswith("/api/docs"):
        response.headers.setdefault("Content-Security-Policy", _CSP)
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


# ---------- Rate limiting (per client, sliding one-minute window) ----------


class RateLimiter:
    def __init__(self, limit: int, window_seconds: float = 60) -> None:
        self.limit = limit
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        if len(self._hits) > 10_000:  # keep memory bounded under abuse
            self._hits.clear()
        hits = self._hits[key]
        while hits and now - hits[0] > self.window:
            hits.popleft()
        if len(hits) >= self.limit:
            return False
        hits.append(now)
        return True


limiter = RateLimiter(settings.rate_limit_per_minute)
live_limiter = RateLimiter(settings.live_rate_limit_per_minute)
bait_limiter = RateLimiter(settings.rate_limit_per_minute)
intel_limiter = RateLimiter(settings.rate_limit_per_minute)
transcribe_limiter = RateLimiter(6)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


# ---------- API ----------


@app.get("/api/health")
async def health() -> dict:
    return {"status": "ok", "aiEnabled": settings.ai_enabled, "model": settings.gemini_model if settings.ai_enabled else None}


@app.get("/api/tactics")
async def tactics() -> dict:
    return {
        "tactics": [{"id": tid, **info} for tid, info in TACTICS.items()],
        "categories": [c for c in SCAM_CATEGORIES if c not in ("Other Suspicious Message", "No Clear Scam Indicators")],
    }


@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze(body: AnalyzeRequest, request: Request) -> AnalysisResponse:
    if not limiter.allow(_client_ip(request)):
        raise HTTPException(429, "Too many checks in a short time. Please wait a minute and try again.")
    message = body.message.strip()
    if len(message) < settings.min_message_chars:
        raise HTTPException(422, "Please paste the full message (at least a few words) so it can be checked.")
    if len(message) > settings.max_message_chars:
        raise HTTPException(413, f"That message is too long. Please paste up to {settings.max_message_chars} characters.")
    return await analyzer.analyze_message(message, body.channel, body.categoryHint)


@app.get("/api/samples")
async def samples() -> list[dict]:
    return SAMPLES


@app.get("/api/quiz")
async def quiz() -> dict:
    return {"scenarios": public_quiz()}


@app.post("/api/quiz/check", response_model=QuizCheckResponse)
async def quiz_check(body: QuizCheckRequest) -> dict:
    result = check_quiz(body.scenarioId, body.selectedOptionIds)
    if result is None:
        raise HTTPException(404, "That practice scenario does not exist.")
    return result


@app.post("/api/live/coach", response_model=LiveCoachResponse)
async def live_coach(body: LiveCoachRequest, request: Request) -> LiveCoachResponse:
    if not live_limiter.allow(_client_ip(request)):
        raise HTTPException(429, "Too many live updates. Please wait a few seconds.")
    return await coach_call(body.transcript, body.language)


@app.post("/api/scambait/respond", response_model=ScamBaitResponse)
async def scambait(body: ScamBaitRequest, request: Request) -> ScamBaitResponse:
    if not bait_limiter.allow(_client_ip(request)):
        raise HTTPException(429, "Too many replies in a short time. Please wait a minute and try again.")
    if not body.originalMessage.strip() and not body.conversationHistory:
        raise HTTPException(422, "Paste the scam message first so ScamBait has something to reply to.")
    return await scambait_respond(body)


@app.post("/api/intel/report", response_model=IntelReport)
async def intel_report(body: IntelRequest, request: Request) -> IntelReport:
    if not intel_limiter.allow(_client_ip(request)):
        raise HTTPException(429, "Too many reports in a short time. Please wait a minute and try again.")
    if len(body.text.strip()) < settings.min_message_chars and not body.conversation:
        raise HTTPException(422, "Paste the message or conversation first so a report can be built.")
    return await build_report(body)


@app.post("/api/intel/transcribe", response_model=TranscribeResponse)
async def intel_transcribe(body: TranscribeRequest, request: Request) -> TranscribeResponse:
    if not transcribe_limiter.allow(_client_ip(request)):
        raise HTTPException(429, "Too many recordings in a short time. Please wait a minute and try again.")
    return await transcribe(body)


@app.api_route("/api/{path:path}", methods=["GET", "POST"], include_in_schema=False)
async def api_not_found(path: str) -> JSONResponse:
    return JSONResponse({"detail": "Not found."}, status_code=404)


# ---------- Frontend (single-page app built by Vite) ----------

_DIST = settings.frontend_dist.resolve()


@app.get("/{full_path:path}", include_in_schema=False)
async def frontend(full_path: str):
    index = _DIST / "index.html"
    if not index.is_file():
        return JSONResponse(
            {"detail": "Frontend not built. Run `npm run build` in frontend/, or use the Vite dev server on port 5173."},
            status_code=404,
        )
    if full_path:
        candidate = (_DIST / full_path).resolve()
        if candidate.is_file() and _DIST in candidate.parents:
            headers = {"Cache-Control": "public, max-age=31536000, immutable"} if full_path.startswith("assets/") else None
            return FileResponse(candidate, headers=headers)
    return FileResponse(index, headers={"Cache-Control": "no-cache"})
