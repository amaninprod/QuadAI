# Scamurai

**An AI scam-intervention assistant that shows people *how* a suspicious message is manipulating them, before they pay, share an OTP or click a link.**

Built for PromptWars x Quad AI Bengaluru, theme *Fraud Shield: Fighting AI-Powered Scams*.

## The problem

India's fastest-growing frauds (digital arrest, fake KYC, courier and customs threats, task-based jobs, and family emergencies with cloned voices) don't rely on hacking. They rely on pressure: fear, urgency, secrecy and false authority. The people targeted most are elderly people, first-time smartphone users and job seekers. They are usually alone, scared and rushed, and a generic "this might be spam" warning does not stop them.

## What Scamurai does

Paste or describe the message, call or email. Scamurai returns:

- **A risk score and level** (LOW, MEDIUM, HIGH or CRITICAL) with a likely scam category.
- **The manipulation tactics in use**, each with the **exact words quoted from the message** and a one-line explanation of why the trick works on people. Examples: Authority Impersonation, Fear Induction, Isolation & Secrecy, OTP & Credential Harvesting.
- **What to do now**: three to five concrete steps written for a frightened 70-year-old, plus the 1930 helpline and cybercrime.gov.in when the risk is high.
- **Live Call Shield** (`/live`): during a speakerphone call, the browser transcribes the conversation with the Web Speech API (Chrome or Edge). It cannot read phone calls directly; it listens through the microphone. Scamurai then coaches the user every few seconds with a risk alert, one calm line to say aloud (an exit line once the risk is high), verification questions that expose an impostor, and specific "do not" warnings, in English or Hindi. The user can tap a line to have the browser speak it aloud, and a scripted demo call shows the feature without a real scammer.
- **ScamBait: Turn the Tables** (`/scambait`, or the "Outsmart This Scammer" button on any suspicious result): a simulated chat in which Scamurai drafts harmless replies to a scammer in one of three personas (Confused Uncle, Curious Detective, Overly Polite). As the conversation goes on, it shows each tactic, the identity the scammer claims and their likely next move. Nothing is ever sent. The server rejects any draft that contains numbers, links or personal data, agrees to pay or install, provokes the scammer, or claims to be an official.
- **Scam Intelligence report** (`/intel`, or the hand-off buttons after an X-Ray result, a ScamBait chat or a live call; you can also upload a call recording, which Gemini transcribes into Caller and Receiver lines once you tick a consent box): a structured case file covering the impersonated identity, the sensitive data and payments demanded, threats and promises, urgency, tactics, a timeline and the scammer's likely next move. It is ready to share with family, a bank or the police. Every finding says whether it was observed (a quote the server checked word for word), inferred or unknown.
- **A practice simulator**: realistic scenarios where users spot the red flags themselves and learn the pattern before a scammer tries it.

## How it works

```
Browser (React)  ──POST /api/analyze──▶  FastAPI
                                          │ 1. Validate and rate-limit the request
                                          │ 2. Mask phone, Aadhaar, PAN, card, UPI, email and OTP digits
                                          │ 3. Wrap the text in <untrusted_message> delimiters
                                          ▼
                                   Gemini 3.5 Flash (google-genai SDK)
                                   system prompt with Indian scam knowledge,
                                   JSON response schema (Pydantic)
                                          │
                                          ▼
                                   Server-side checks (never trust the model blindly)
                                   • every quoted piece of evidence is checked against the message → evidenceVerified
                                   • unknown tactic ids dropped, duplicates merged, score clamped to 0-100
                                   • risk level and reporting advice computed by our code, not the model
                                          │
                                          ▼
                                   AnalysisResponse ──▶ highlighted message, tactic cards, action plan
```

Each request walks a **model chain**: `gemini-3.5-flash`, then `gemini-3-flash-preview`, then `gemini-3.1-flash-lite`, all within one deadline. A rate-limited or overloaded model therefore hands over to the next one instead of failing. Live Call Shield uses a faster chain that starts with `gemini-3.1-flash-lite` and responds in about 2.5 s. Once a call reaches HIGH risk, Scamurai reuses that verdict for the rest of the call. Unchanged transcripts are served from cache, so a call in progress costs only a few model requests. If every model times out, hits a quota or returns malformed output, the request falls back to an **offline rule engine** (`backend/app/demo.py`) that produces the same response shape with verbatim evidence. The user always gets an answer, and the UI says which engine produced it.

## Responsible AI, security and privacy

| Concern | What we do |
|---|---|
| Personal data | Phone, Aadhaar, PAN, card, account and UPI numbers, emails and OTP digits are masked **before** the text leaves our server (`redact.py`). Messages are not written to a database or to logs. |
| Call recordings | Recordings are held in memory for one request only. They are never written to disk, cached or logged. Audio cannot be masked before transcription, so the recording itself goes to Gemini. Personal numbers are masked in the transcript before it is analysed. |
| Prompt injection | The message is treated as data inside delimiters it cannot close. The system prompt says injected instructions are themselves a red flag. Covered by tests. |
| Hallucinated evidence | Each quote is checked against the analysed text, and quotes that don't match are marked `evidenceVerified: false`. |
| Over-flagging | The prompt and the offline rules both treat a genuine OTP alert ("do not share this OTP") as safe, and a test keeps it that way. |
| Unsafe advice | Actions never ask for OTPs or PINs and never point to links or numbers from the message. Users are told to verify through official channels. For live calls, every line the user might say aloud passes a server-side filter. Anything that would reveal a secret, pay, install an app, or provoke the caller is replaced with a fixed safe line. At HIGH or CRITICAL risk the suggested line always ends the call. |
| Abuse | Input length limits, a per-client rate limit, a strict Content-Security-Policy, `nosniff`, `X-Frame-Options: DENY`, no-store caching on API responses, and a non-root container user. |
| Cost and latency | Identical messages (common when a scam goes viral) are served from a one-hour in-memory cache. |

The score is a heuristic danger rating, not a probability of fraud, and the UI says so.

## Tech stack

- **AI:** Google Gemini 3.5 Flash through the official `google-genai` Python SDK, with structured JSON output.
- **Backend:** Python 3.12, FastAPI, Pydantic v2, pytest.
- **Frontend:** React 18, Vite 6, Tailwind CSS 4, React Router, lucide-react.
- **Deploy:** one Docker image (the API also serves the built frontend), designed for Google Cloud Run.

## API

| Method and path | Purpose |
|---|---|
| `GET /api/health` | Status, and whether AI is enabled |
| `POST /api/analyze` | `{message, channel, categoryHint}` → full analysis |
| `GET /api/samples` | Example scam messages to try, plus one genuine control |
| `GET /api/tactics` | The manipulation-tactic taxonomy |
| `POST /api/live/coach` | `{transcript, language}` → real-time call coaching (`alert`, `sayThis`, `askThis`, `doNot`, `shouldHangUp`) |
| `POST /api/scambait/respond` | ScamBait simulator: a safe persona reply to a scammer (never sent anywhere), plus the tactics, claimed identity and likely next move |
| `POST /api/intel/report` | Scam Intelligence report built from a message, an X-Ray result or a ScamBait chat. Every finding is labelled observed (quote checked by the server), inferred or unknown |
| `POST /api/intel/transcribe` | Transcribes an uploaded call recording (at most 10 MB) into Caller and Receiver lines for the intelligence report |
| `GET /api/quiz` | Practice scenarios (without answers) |
| `POST /api/quiz/check` | `{scenarioId, selectedOptionIds}` → score and explanations |

Interactive docs: `/api/docs`.

## Run locally

```bash
cp .env.example .env            # add GEMINI_API_KEY (optional: offline rules work without it)

# Backend (http://127.0.0.1:8000)
cd backend
python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app.main:app --reload

# Frontend (http://localhost:5173, proxies /api to the backend)
cd ../frontend
npm install && npm run dev
```

Tests: `cd backend && .venv/bin/python -m pytest -q`

## Deploy to Cloud Run

```bash
gcloud run deploy scamurai --source . --region asia-south1 \
  --allow-unauthenticated --set-env-vars GEMINI_API_KEY=YOUR_KEY
```

For production, store the key in Secret Manager and pass `--set-secrets GEMINI_API_KEY=gemini-key:latest` instead.

## If you are being scammed right now

Hang up. Do not pay. Call the **National Cyber Crime Helpline 1930** or report at **[cybercrime.gov.in](https://cybercrime.gov.in)**. Police, CBI, courts, RBI and banks never arrest anyone on a video call and never ask for money, OTPs or secrecy.
