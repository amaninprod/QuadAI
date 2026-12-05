import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Ear,
  FlaskConical,
  HelpCircle,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Volume2,
  Loader2,
  FileSearch,
  Eye,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { extractSignals } from '../lib/intel.js';
import { TACTIC_ICONS } from '../components/TacticCard.jsx';
import { api, friendlyError } from '../lib/api.js';
import { RISK_STYLES } from '../lib/risk.js';
import { DEMO_CALL, DEMO_NUDGE, callerReplyFor } from '../lib/liveCoach.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
import { speak, stopSpeaking, ttsSupported, useSpeechRecognition } from '../lib/speech.js';

// Gentle on the shared Gemini quota: at most one request in flight, >= 9 s apart,
// and only after the transcript has grown meaningfully.
const POLL_MS = 2000;
const MIN_GAP_MS = 9000;
const MIN_GROWTH = 40;
const MIN_CHARS = 25;
const MAX_TRANSCRIPT = 4000;

const LANGUAGES = [
  { id: 'en', label: 'English (India)', speech: 'en-IN' },
  { id: 'hi', label: 'हिन्दी (Hindi)', speech: 'hi-IN' },
];

function SpeakButton({ text, lang, speakingText, onSpeak, size = 'md' }) {
  const active = speakingText === text;
  const big = size === 'lg';
  return (
    <button
      type="button"
      onClick={() => onSpeak(text)}
      disabled={!ttsSupported || Boolean(speakingText)}
      aria-label={`Speak aloud: ${text}`}
      className={`focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition disabled:opacity-50 ${
        big
          ? 'min-h-16 w-full bg-neutral-900 px-6 py-4 text-xl text-white shadow-lg shadow-black/10 hover:bg-neutral-700'
          : 'min-h-11 border border-line bg-ink-900 px-4 py-2 text-base text-slate-200 hover:border-electric-500/50'
      }`}
    >
      {active ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
      {active ? 'Speaking…' : big ? 'Speak this for me' : 'Speak'}
    </button>
  );
}

function CoachPanel({ coach, thinking, lang, speakingText, onSpeak, listeningLabel }) {
  if (!coach) {
    return (
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <Ear className="h-8 w-8 text-electric-400" aria-hidden="true" />
        <p className="font-semibold text-neutral-900">{listeningLabel}</p>
        <p className="text-sm text-slate-400">Coaching starts after the caller has said a few sentences.</p>
      </div>
    );
  }
  const style = RISK_STYLES[coach.riskLevel] ?? RISK_STYLES.MEDIUM;
  const Icon = style.icon;
  const tactics = coach.manipulationTactics || [];

  return (
    <div className="space-y-4" aria-live="polite">
      {/* Risk header */}
      <section className={`card relative overflow-hidden p-5 ring-1 ${style.ring}`}>
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-20 blur-3xl" style={{ background: style.color }} aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl border ${style.border} ${style.bg}`}>
            <span className="text-2xl font-extrabold tabular-nums text-neutral-900">{coach.riskScore}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className={`flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider ${style.text}`}>
              <Icon className="h-4 w-4" aria-hidden="true" /> {style.label}
            </p>
            <p className="truncate text-sm text-slate-300">{coach.scamCategory}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-electric-300">AI assessment · may change as the call goes on</p>
          </div>
          {thinking && <Loader2 className="h-5 w-5 animate-spin text-electric-400" aria-label="Updating coaching" />}
        </div>
        {coach.alert && <p className="relative mt-4 text-lg font-semibold leading-snug text-neutral-900">{coach.alert}</p>}
      </section>

      {coach.shouldHangUp && (
        <section className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4">
          <p className="flex items-center gap-2 font-bold text-red-200">
            <PhoneOff className="h-5 w-5" aria-hidden="true" /> Hang up now. Then call 1930.
          </p>
          <a
            href="tel:1930"
            className="focus-ring mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-red-400"
          >
            <Phone className="h-4 w-4" aria-hidden="true" /> Call 1930 Cyber Crime Helpline
          </a>
        </section>
      )}

      {/* Say this */}
      {coach.sayThis && (
        <section className="card p-5">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-electric-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Say this now
          </p>
          <p className="text-2xl font-bold leading-snug text-neutral-900 sm:text-3xl">“{coach.sayThis}”</p>
          <div className="mt-4">
            <SpeakButton text={coach.sayThis} lang={lang} speakingText={speakingText} onSpeak={onSpeak} size="lg" />
          </div>
        </section>
      )}

      {/* Ask this */}
      {coach.askThis?.length > 0 && (
        <section className="card p-5">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <HelpCircle className="h-3.5 w-3.5 text-electric-400" aria-hidden="true" /> Questions that expose a fake caller
          </p>
          <ul className="space-y-2.5">
            {coach.askThis.map((q) => (
              <li key={q} className="flex items-start justify-between gap-3 rounded-xl bg-ink-950/70 p-3">
                <span className="text-base leading-relaxed text-slate-100 sm:text-lg">{q}</span>
                <SpeakButton text={q} lang={lang} speakingText={speakingText} onSpeak={onSpeak} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Do not */}
      {coach.doNot?.length > 0 && (
        <section className="card p-5">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Ban className="h-3.5 w-3.5 text-red-300" aria-hidden="true" /> Do not
          </p>
          <ul className="space-y-2">
            {coach.doNot.map((d) => (
              <li key={d} className="flex items-start gap-2 text-base text-slate-100 sm:text-lg">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" aria-hidden="true" />
                {d}
              </li>
            ))}
          </ul>
        </section>
      )}

      {tactics.length > 0 && (
        <section className="card p-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Tricks the caller is using</p>
          <ul className="space-y-2">
            {tactics.map((t) => {
              const TIcon = TACTIC_ICONS[t.id] ?? AlertTriangle;
              return (
                <li key={t.id} className="rounded-xl border border-line bg-ink-900/60 p-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <TIcon className="h-4 w-4 text-electric-300" aria-hidden="true" /> {t.name}
                  </p>
                  {t.evidence && <p className="mt-1 text-xs italic text-slate-400">“{t.evidence}”</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        {coach.engine === 'gemini' ? (
          <>
            <Sparkles className="h-3.5 w-3.5 text-electric-400" aria-hidden="true" /> Live AI coaching{coach.model ? ` · ${coach.model}` : ''}
          </>
        ) : (
          <>
            <FlaskConical className="h-3.5 w-3.5 text-yellow-300" aria-hidden="true" /> {coach.notice || 'Rule-based coaching (not live AI)'}
          </>
        )}
      </p>
    </div>
  );
}

/** On-device red flags from the caller's words, each with the exact transcript excerpt. */
function LiveRedFlags({ segments }) {
  const heard = segments.filter((s) => !s.speaker?.startsWith('You')).map((s) => s.text).join('\n');
  const sig = useMemo(() => extractSignals(heard), [heard]);
  const groups = [
    ['Sensitive information requested', sig.sensitive],
    ['Payment demanded', sig.payment],
    ['Threats and promises', sig.threats],
    ['Urgency and "stay on the call"', sig.urgency],
  ].filter(([, items]) => items.length);
  if (!heard) return null;
  return (
    <section className="card mt-4 p-5" aria-labelledby="redflags-title" aria-live="polite">
      <h3 id="redflags-title" className="flex items-center justify-between gap-2 text-base font-semibold text-neutral-900">
        <span className="flex items-center gap-2"><Eye className="h-4 w-4 text-electric-400" aria-hidden="true" /> Red flags heard</span>
        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-200">OBSERVED IN TRANSCRIPT</span>
      </h3>
      {groups.length === 0 ? (
        <p className="mt-2 text-sm text-slate-400">No red-flag words heard yet.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {groups.map(([label, items]) => (
            <div key={label}>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <ul className="mt-1 space-y-1.5">
                {items.map((it) => (
                  <li key={it.item} className="animate-fade-up rounded-lg border border-line bg-ink-950/60 p-2.5">
                    <p className="text-sm font-semibold text-neutral-900">{it.text || it.item}</p>
                    <p className="text-sm italic text-slate-400">“{it.evidence}”</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Found on your device by matching the transcript. Speech-to-text can mishear words.</p>
    </section>
  );
}

export default function LiveCall() {
  const navigate = useNavigate();
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [mode, setMode] = useState('idle'); // idle | mic | demo
  const [segments, setSegments] = useState([]); // {id, speaker, text}
  const [coach, setCoach] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');
  const [speakingText, setSpeakingText] = useState('');
  const [startedAt, setStartedAt] = useState(null);
  const [now, setNow] = useState(Date.now());

  const ignoreRef = useRef(false);
  const inFlightRef = useRef(false);
  const lastSentRef = useRef('');
  const lastAtRef = useRef(0);
  const transcriptRef = useRef('');
  const totalCharsRef = useRef(0);
  const lastSentCharsRef = useRef(0);
  const demoRunRef = useRef(0);
  const demoInboxRef = useRef([]);
  const [endedSafely, setEndedSafely] = useState(false);
  const scrollRef = useRef(null);
  const idRef = useRef(0);

  const addSegment = useCallback((speaker, text) => {
    idRef.current += 1;
    setSegments((prev) => [...prev, { id: idRef.current, speaker, text }]);
  }, []);

  const recognition = useSpeechRecognition({
    lang: language.speech,
    ignoreRef,
    onFinal: (text) => addSegment(null, text),
  });

  const transcript = useMemo(
    () =>
      segments
        .map((s) => (s.speaker ? `${s.speaker}: ${s.text}` : s.text))
        .join('\n')
        .slice(-MAX_TRANSCRIPT),
    [segments],
  );
  transcriptRef.current = transcript;
  totalCharsRef.current = segments.reduce((sum, s) => sum + s.text.length, 0);

  const active = mode !== 'idle';

  // Auto-scroll the transcript.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [segments, recognition.interim]);

  // Call timer.
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);

  const requestCoaching = useCallback(
    async (force = false) => {
      const text = transcriptRef.current;
      const total = totalCharsRef.current;
      if (inFlightRef.current || text.length < MIN_CHARS || text === lastSentRef.current) return;
      if (!force && Date.now() - lastAtRef.current < MIN_GAP_MS) return;
      if (!force && total - lastSentCharsRef.current < MIN_GROWTH) return;
      inFlightRef.current = true;
      lastSentRef.current = text;
      lastSentCharsRef.current = total;
      lastAtRef.current = Date.now();
      setThinking(true);
      try {
        const data = await api.liveCoach(text, language.id);
        setCoach(data);
        setError('');
      } catch (err) {
        if (err?.response?.status === 429) setError('Coaching is updating too often. It will continue in a moment.');
        else setError(friendlyError(err));
      } finally {
        inFlightRef.current = false;
        setThinking(false);
      }
    },
    [language.id],
  );

  // Poll for new transcript while a session is active.
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => requestCoaching(false), POLL_MS);
    return () => clearInterval(id);
  }, [active, requestCoaching]);

  function resetSession() {
    setSegments([]);
    setCoach(null);
    setError('');
    setEndedSafely(false);
    setSpeakingText('');
    lastSentRef.current = '';
    lastSentCharsRef.current = 0;
    lastAtRef.current = 0;
    setStartedAt(Date.now());
    setNow(Date.now());
  }

  function startMic() {
    resetSession();
    setMode('mic');
    recognition.start();
  }

  /** Adds a line to the transcript and reads it aloud (caller in a deeper voice). */
  async function sayLine(speaker, text) {
    addSegment(speaker, text);
    const isCaller = speaker === 'Caller';
    const spoke = await speak(text, {
      lang: isCaller ? 'en-IN' : language.speech,
      caller: isCaller,
      pitch: isCaller ? 0.85 : 1.05,
      rate: 1.02,
    });
    if (!spoke) await sleep(2000);
    await sleep(350);
  }

  /**
   * Interactive scripted demo. The caller plays the script, but whenever the user taps a
   * "Speak" button the caller finishes its sentence, hears the line and reacts to it.
   */
  async function startDemo() {
    resetSession();
    setMode('demo');
    const run = Date.now();
    demoRunRef.current = run;
    demoInboxRef.current = [];
    let script = 0;
    let idleSince = Date.now();
    let nudged = false;

    while (demoRunRef.current === run) {
      const userLine = demoInboxRef.current.shift();
      if (userLine) {
        await sayLine('You (AI voice)', userLine);
        setSpeakingText('');
        if (demoRunRef.current !== run) return;
        const reply = callerReplyFor(userLine);
        await sayLine('Caller', reply.text);
        idleSince = Date.now();
        if (reply.endsCall) {
          finishDemo(run);
          return;
        }
        continue;
      }
      if (script < DEMO_CALL.length) {
        const line = DEMO_CALL[script];
        script += 1;
        await sayLine(line.speaker, line.text);
        if (script === DEMO_CALL.length) {
          idleSince = Date.now();
          requestCoaching(true);
        }
        continue;
      }
      if (!nudged && Date.now() - idleSince > 15000) {
        nudged = true;
        await sayLine('Caller', DEMO_NUDGE);
        idleSince = Date.now();
        continue;
      }
      await sleep(250);
    }
  }

  function finishDemo(run) {
    if (demoRunRef.current !== run) return;
    demoRunRef.current = 0;
    setMode('idle');
    setEndedSafely(true);
    requestCoaching(true);
  }

  function stopAll() {
    demoRunRef.current = 0;
    demoInboxRef.current = [];
    stopSpeaking();
    recognition.stop();
    setSpeakingText('');
    ignoreRef.current = false;
    setMode('idle');
    requestCoaching(true);
  }

  async function speakForMe(text) {
    if (!text || speakingText) return;
    setSpeakingText(text);
    if (mode === 'demo' && demoRunRef.current) {
      // The demo caller hears the line after its current sentence and replies to it.
      demoInboxRef.current.push(text);
      return;
    }
    ignoreRef.current = true; // don't transcribe our own AI voice as the caller
    await speak(text, { lang: language.speech });
    addSegment('You (AI voice)', text);
    setTimeout(() => {
      ignoreRef.current = false;
    }, 600);
    setSpeakingText('');
  }

  // Speech only ever starts from a button tap. On open, clear anything left in the browser's
  // speech queue (e.g. a demo started in another tab); on leave, stop the demo and any speech.
  useEffect(() => {
    stopSpeaking();
    return () => {
      demoRunRef.current = 0;
      stopSpeaking();
    };
  }, []);

  const elapsed = startedAt && active ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const shownError = error || recognition.error;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <p className="flex items-center gap-2 text-sm font-semibold text-electric-400">
            <Phone className="h-4 w-4" aria-hidden="true" /> Live Call Shield
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">An AI companion on your call</h1>
          <p className="mt-3 text-slate-400">
            Put a suspicious call on speakerphone. ScamSathi listens to both sides, spots manipulation as it happens and tells you exactly what to say.
            Tap <span className="font-semibold text-slate-200">Speak this for me</span> and the AI says it aloud for you.
          </p>
        </div>
        <label className="text-sm text-slate-400">
          <span className="mb-1 block">Call language</span>
          <select
            value={language.id}
            disabled={active}
            onChange={(e) => setLanguage(LANGUAGES.find((l) => l.id === e.target.value))}
            className="focus-ring rounded-lg border border-line bg-ink-900 px-3 py-2 text-sm text-slate-200 disabled:opacity-60"
          >
            {LANGUAGES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </header>

      {!active && segments.length === 0 && (
        <section className="mt-8 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <div className="card p-6 sm:p-8">
            {/* The action comes first: someone on a scary call should not have to scroll. */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={startMic}
                disabled={!recognition.supported}
                className="focus-ring animate-soft-pulse inline-flex min-h-16 flex-1 items-center justify-center gap-3 rounded-2xl bg-red-500 px-8 py-4 text-xl font-bold text-white shadow-lg transition hover:bg-red-600 disabled:opacity-50"
              >
                <Mic className="h-7 w-7" aria-hidden="true" /> Start listening
              </button>
              <button
                type="button"
                onClick={startDemo}
                className="focus-ring inline-flex min-h-16 flex-1 items-center justify-center gap-3 rounded-2xl border border-line bg-ink-900/70 px-8 py-4 text-xl font-semibold text-slate-100 transition hover:border-electric-500/50"
              >
                <Play className="h-6 w-6" aria-hidden="true" /> Try a demo scam call
              </button>
            </div>
            {!recognition.supported && (
              <p className="mt-3 text-base text-amber-200">Live listening needs Google Chrome or Microsoft Edge. You can still try the demo call.</p>
            )}
            <h2 className="mt-8 text-2xl text-neutral-900">How to use it during a call</h2>
            <ol className="mt-5 space-y-4">
              {[
                { icon: Smartphone, text: 'Put the phone call on speakerphone and keep this screen close to the phone.' },
                { icon: Mic, text: 'Tap "Start listening" and allow microphone access.' },
                { icon: Volume2, text: 'Follow the coach. Tap "Speak this for me" to let the AI voice answer for you.' },
              ].map(({ icon: Icon, text }, i) => (
                <li key={text} className="flex gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-electric-500/10 text-electric-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="pt-1 text-lg text-slate-100">
                    <span className="mr-1 font-mono text-xs text-slate-500">{i + 1}.</span> {text}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card space-y-4 p-6 text-sm leading-relaxed text-slate-400">
            <h2 className="flex items-center gap-2 font-semibold text-neutral-900">
              <ShieldCheck className="h-4 w-4 text-electric-400" aria-hidden="true" /> Good to know
            </h2>
            <p>Web browsers cannot read phone calls directly, so ScamSathi listens through the microphone while your call is on speaker.</p>
            <p>The AI never speaks on its own. It only says a line when you tap the button, and it will never share your OTP, PIN or bank details.</p>
            <p>Audio is turned into text by your browser's speech service. ScamSathi does not record or store your call.</p>
            <p className="text-slate-500">The best defence is still simple: if in doubt, hang up and call the official number yourself.</p>
          </div>
        </section>
      )}

      {(active || segments.length > 0) && (
        <>
          {/* Call bar */}
          <div className="card mt-8 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="flex items-center gap-3">
              {active ? (
                <span className="flex h-6 items-center gap-1" aria-hidden="true">
                  {[0, 0.15, 0.3, 0.45, 0.6].map((d) => (
                    <span key={d} className="wave-bar h-6 w-1.5 rounded-full bg-red-400" style={{ animationDelay: `${d}s` }} />
                  ))}
                </span>
              ) : (
                <span className="h-3 w-3 rounded-full bg-slate-600" />
              )}
              <span className="text-lg font-semibold text-neutral-900">
                {mode === 'demo' ? 'Demo scam call (simulation)' : active ? 'Listening to your call' : 'Call ended'}
              </span>
              {active && <span className="font-mono text-sm tabular-nums text-slate-400">{clock}</span>}
              {mode === 'demo' && (
                <span className="rounded-full border border-yellow-500/30 bg-yellow-500/10 px-2 py-0.5 text-xs font-semibold text-yellow-300">SCRIPTED DEMO</span>
              )}
            </div>
            <div className="flex gap-2">
              {active ? (
                <button
                  type="button"
                  onClick={stopAll}
                  className="focus-ring inline-flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-200 hover:bg-red-500/20"
                >
                  <Square className="h-4 w-4" aria-hidden="true" /> Stop
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={startMic}
                    disabled={!recognition.supported}
                    className="focus-ring inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
                  >
                    <Mic className="h-4 w-4" aria-hidden="true" /> Listen again
                  </button>
                  <button
                    type="button"
                    onClick={startDemo}
                    className="focus-ring inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-semibold text-slate-200 hover:border-electric-500/50"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" /> Replay demo
                  </button>
                </>
              )}
            </div>
          </div>

          {endedSafely && !active && (
            <div role="status" className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
              <span>
                <span className="font-semibold">You ended the call safely.</span> Notice how the caller dodged every check and threatened you when you
                tried to leave. Real officers never do that. If you shared anything, call 1930 now.
              </span>
            </div>
          )}

          {!active && segments.length > 0 && (
            <div className="card mt-4 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-lg font-semibold text-neutral-900">Call ended. Create a Scam Intelligence report?</p>
                <p className="text-sm text-slate-400">
                  Uses the transcript above ({segments.length} lines). Personal numbers are masked before it is sent to the same AI used during the call. Nothing is saved.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate('/intel', {
                    state: {
                      source: 'live',
                      incomplete: true,
                      conversation: segments.map((s) => ({
                        role: s.speaker === 'Caller' ? 'scammer' : s.speaker?.startsWith('You') ? 'user' : 'unknown',
                        text: s.text,
                      })),
                    },
                  })
                }
                className="focus-ring inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-6 text-lg font-bold text-white hover:bg-neutral-700"
              >
                <FileSearch className="h-5 w-5" aria-hidden="true" /> Generate Intelligence Report
              </button>
            </div>
          )}

          {shownError && (
            <div className="mt-4">
              <ErrorBanner message={shownError} />
            </div>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            {/* Coach first on mobile: it matters most */}
            <div className="lg:order-2 lg:col-span-2">
              <CoachPanel
                coach={coach}
                thinking={thinking}
                lang={language.speech}
                speakingText={speakingText}
                onSpeak={speakForMe}
                listeningLabel={mode === 'demo' ? 'Listening to the demo call…' : 'Listening…'}
              />
              <LiveRedFlags segments={segments} />
            </div>

            <section className="card flex flex-col p-5 lg:sticky lg:top-20 lg:order-1 lg:col-span-3 lg:self-start" aria-labelledby="transcript-title">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="transcript-title" className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                  {active ? <Mic className="h-4 w-4 text-red-300" aria-hidden="true" /> : <MicOff className="h-4 w-4 text-slate-500" aria-hidden="true" />}
                  Live transcript
                </h2>
                <span className="text-xs text-slate-500">Both sides of the call</span>
              </div>
              <div ref={scrollRef} className="h-112 space-y-3 overflow-y-auto rounded-xl bg-ink-950/70 p-4" aria-live="polite">
                {segments.length === 0 && !recognition.interim && (
                  <p className="text-sm text-slate-500">{mode === 'demo' ? 'The demo call is starting…' : 'Start talking. The words will appear here.'}</p>
                )}
                {segments.map((s) => {
                  const isCaller = s.speaker === 'Caller';
                  const isYou = s.speaker?.startsWith('You');
                  return (
                    <div key={s.id} className={`flex ${isYou ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-lg leading-relaxed ${
                          isYou
                            ? 'rounded-tr-sm bg-electric-600/30 text-neutral-900'
                            : isCaller
                              ? 'rounded-tl-sm bg-red-500/10 text-slate-100 ring-1 ring-red-500/20'
                              : 'rounded-tl-sm bg-ink-800 text-slate-100'
                        }`}
                      >
                        {s.speaker && <p className={`mb-0.5 text-[11px] font-semibold uppercase tracking-wider ${isYou ? 'text-electric-300' : 'text-red-300'}`}>{s.speaker}</p>}
                        {s.text}
                      </div>
                    </div>
                  );
                })}
                {recognition.interim && <p className="text-[15px] italic text-slate-500">{recognition.interim}…</p>}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
