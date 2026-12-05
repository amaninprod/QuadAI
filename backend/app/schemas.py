"""Request and response models for the public API and for the AI's raw output."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field

from .tactics import TacticId

Channel = Literal["auto", "sms", "whatsapp", "email", "call_transcript", "other"]
Severity = Literal["LOW", "MEDIUM", "HIGH"]
RiskLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]


# ---------- Requests ----------


class AnalyzeRequest(BaseModel):
    message: str = Field(..., max_length=20000, description="The suspicious message, email or call transcript.")
    channel: Channel = "auto"
    categoryHint: Optional[str] = Field(
        default=None, max_length=80, description="User's guess at the scam type, or null to auto-detect."
    )


class QuizCheckRequest(BaseModel):
    scenarioId: str = Field(..., max_length=64)
    selectedOptionIds: list[str] = Field(default_factory=list, max_length=20)


# ---------- What Gemini must return (kept small and flat for reliable structured output) ----------


class AiTactic(BaseModel):
    tactic: TacticId
    evidence: str = Field(description="Exact words copied from the message, at most 25 words.")
    explanation: str = Field(description="One or two simple sentences: what the scammer is doing and why.")
    severity: Severity


class AiAnalysis(BaseModel):
    riskScore: int = Field(description="Heuristic risk score from 0 to 100. Not a probability.")
    scamCategory: str
    summary: str
    isSuspicious: bool
    insufficientContent: bool
    manipulationTactics: list[AiTactic]
    redFlags: list[str]
    recommendedActions: list[str]
    limitations: str = Field(description="What cannot be confirmed from this message alone. Empty if nothing.")


# ---------- Public API response ----------


class ManipulationTactic(BaseModel):
    id: str
    name: str
    evidence: str
    explanation: str
    severity: Severity
    evidenceVerified: bool


class AnalysisResponse(BaseModel):
    riskScore: int
    riskLevel: RiskLevel
    scamCategory: str
    summary: str
    isSuspicious: bool
    insufficientContent: bool
    manipulationTactics: list[ManipulationTactic]
    redFlags: list[str]
    recommendedActions: list[str]
    reportingAdvice: str
    limitations: str
    engine: Literal["gemini", "demo"]
    model: Optional[str] = None
    notice: Optional[str] = None
    redactions: int = 0
    cached: bool = False
    analyzedText: str = Field(default="", description="The message as analysed, with personal numbers masked.")


class QuizOptionResult(BaseModel):
    id: str
    text: str
    isRedFlag: bool
    selected: bool
    correct: bool
    explanation: str


class QuizCheckResponse(BaseModel):
    scenarioId: str
    score: int
    total: int
    allCorrect: bool
    options: list[QuizOptionResult]
    tactics: list[dict]
    verdict: str
    lesson: str
