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


class LiveCoachRequest(BaseModel):
    transcript: str = Field(..., max_length=20000, description="Rolling speech-to-text of the call, both voices mixed.")
    language: Literal["en", "hi"] = "en"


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


class AiCoach(BaseModel):
    riskScore: int = Field(description="Heuristic risk score from 0 to 100. Not a probability.")
    scamCategory: str
    manipulationTactics: list[AiTactic]
    alert: str = Field(description="One urgent sentence for the user.")
    sayThis: str = Field(description="One short, calm line the user can say aloud now, under 20 words.")
    askThis: list[str] = Field(description="2-3 short verification questions that reveal nothing private.")
    doNot: list[str] = Field(description="2-3 short warnings specific to this call.")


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


class LiveCoachResponse(BaseModel):
    riskScore: int
    riskLevel: RiskLevel
    scamCategory: str
    manipulationTactics: list[ManipulationTactic]
    alert: str
    sayThis: str
    askThis: list[str]
    doNot: list[str]
    shouldHangUp: bool
    engine: Literal["gemini", "demo"]
    notice: Optional[str] = None
    redactions: int = 0
    analyzedText: str = ""


# ---------- ScamBait: simulated, never-sent replies that waste a scammer's time safely ----------

Persona = Literal["CONFUSED_UNCLE", "CURIOUS_DETECTIVE", "OVERLY_POLITE", "TECHNICAL_PROFESSOR"]


class ScamBaitTurn(BaseModel):
    role: Literal["scammer", "user"]
    text: str = Field(..., max_length=3000)


class ScamBaitRequest(BaseModel):
    originalMessage: str = Field(default="", max_length=20000)
    scamAnalysis: dict = Field(default_factory=dict)
    personality: Persona = "CONFUSED_UNCLE"
    conversationHistory: list[ScamBaitTurn] = Field(default_factory=list, max_length=60)


class AiBaitTactic(BaseModel):
    tactic: TacticId
    evidence: str = Field(description="Exact words copied from the LATEST scammer message, at most 20 words.")


class AiBaitFact(BaseModel):
    label: str
    value: str
    kind: Literal["observed", "predicted"]


class AiBait(BaseModel):
    reply: str = Field(description="One message in the persona's voice, at most 60 words.")
    detectedTactics: list[AiBaitTactic]
    claimedIdentity: str = Field(description="Who the scammer claims to be, or an empty string if not stated.")
    predictedNextTactic: str
    safetyStatus: Literal["SAFE", "CAUTION", "DANGER"]
    safetyNote: str
    intelligenceUpdate: list[AiBaitFact]
    explanation: str


class BaitTactic(BaseModel):
    id: str
    name: str
    evidence: str


class ScamBaitResponse(BaseModel):
    reply: str
    detectedTactics: list[BaitTactic]
    claimedIdentity: Optional[str] = None
    predictedNextTactic: str
    safetyStatus: Literal["SAFE", "CAUTION", "DANGER"]
    safetyNote: str
    intelligenceUpdate: list[AiBaitFact]
    explanation: str
    engine: Literal["gemini", "demo"]
    model: Optional[str] = None


# ---------- Scam Intelligence report ----------

Status = Literal["observed", "inferred", "unknown"]


class IntelRequest(BaseModel):
    text: str = Field(default="", max_length=20000)
    source: Literal["message", "xray", "scambait", "live"] = "message"
    scamAnalysis: dict = Field(default_factory=dict)
    conversation: list[ScamBaitTurn] = Field(default_factory=list, max_length=80)


class AiIntelItem(BaseModel):
    item: str
    status: Status
    evidence: str = Field(description="Exact quote if observed; short rationale if inferred.")


class AiIntelThreat(BaseModel):
    type: Literal["threat", "promise"]
    text: str
    status: Status
    evidence: str


class AiIntelUrgency(BaseModel):
    text: str
    status: Status
    evidence: str


class AiIntelTactic(BaseModel):
    tactic: TacticId
    evidence: str


class AiIntelStep(BaseModel):
    actor: Literal["scammer", "victim"]
    summary: str
    evidence: str


class AiIntel(BaseModel):
    executiveSummary: str
    category: str
    riskScore: int
    confidence: Literal["HIGH", "MEDIUM", "LOW"]
    impersonatedIdentity: str = Field(description="Who the scammer pretends to be, or empty.")
    identityStatus: Status
    identityEvidence: str
    sensitiveInfoRequested: list[AiIntelItem]
    paymentRequests: list[AiIntelItem]
    threatsAndPromises: list[AiIntelThreat]
    urgency: list[AiIntelUrgency]
    tactics: list[AiIntelTactic]
    timeline: list[AiIntelStep]
    predictedNextAction: str
    predictedRationale: str
    recommendedActions: list[str]
    evidenceSummary: list[str]


class IntelItem(BaseModel):
    item: str
    status: Status
    evidence: Optional[str] = None


class IntelThreat(BaseModel):
    type: Literal["threat", "promise"]
    text: str
    status: Status
    evidence: Optional[str] = None


class IntelUrgency(BaseModel):
    text: str
    status: Status
    evidence: Optional[str] = None


class IntelTactic(BaseModel):
    id: str
    name: str
    evidence: str
    status: Status


class IntelStep(BaseModel):
    step: int
    actor: Literal["scammer", "victim"]
    summary: str
    evidence: Optional[str] = None


class IntelClassification(BaseModel):
    category: str
    riskLevel: RiskLevel
    riskScore: int
    confidence: Literal["HIGH", "MEDIUM", "LOW"]


class IntelIdentity(BaseModel):
    value: Optional[str] = None
    status: Status = "unknown"
    evidence: Optional[str] = None


class IntelPrediction(BaseModel):
    text: str
    rationale: str


class IntelReport(BaseModel):
    executiveSummary: str
    classification: IntelClassification
    impersonatedIdentity: IntelIdentity
    sensitiveInfoRequested: list[IntelItem]
    paymentRequests: list[IntelItem]
    threatsAndPromises: list[IntelThreat]
    urgency: list[IntelUrgency]
    tactics: list[IntelTactic]
    timeline: list[IntelStep]
    predictedNextAction: IntelPrediction
    recommendedActions: list[str]
    evidenceSummary: list[str]
    engine: Literal["gemini", "demo"]
    model: Optional[str] = None


# ---------- Call-recording transcription (feeds the intelligence report) ----------

AudioMime = Literal[
    "audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/wav", "audio/ogg", "audio/webm", "audio/flac"
]


class TranscribeRequest(BaseModel):
    audioBase64: str = Field(..., max_length=14_500_000, description="Base64 audio without a data: prefix.")
    mimeType: str
    language: Literal["auto", "en", "hi"] = "auto"


class TranscriptLine(BaseModel):
    speaker: Literal["Caller", "Receiver", "Unknown"]
    text: str


class AiTranscript(BaseModel):
    lines: list[TranscriptLine]
    language: str
    quality: Literal["GOOD", "PARTIAL", "POOR"]
    notice: str = Field(description="Short note about problems, or empty.")


class TranscribeResponse(BaseModel):
    lines: list[TranscriptLine]
    transcript: str
    language: str
    quality: Literal["GOOD", "PARTIAL", "POOR"]
    notice: Optional[str] = None
    engine: Literal["gemini"] = "gemini"
    model: Optional[str] = None

