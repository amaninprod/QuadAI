import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Copy,
  Eye,
  FileSearch,
  FlaskConical,
  Lightbulb,
  Play,
  Plus,
  Radar,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  UserRound,
  Wand2,
} from 'lucide-react';
import ErrorBanner from '../components/ErrorBanner.jsx';
import { api, friendlyError } from '../lib/api.js';
import { PLAIN_TACTICS } from '../lib/plain.js';
import {
  DEMO_SCENARIO,
  PERSONAS,
  claimedIdentityFrom,
  clearHandoff,
  compactAnalysis,
  loadHandoff,
  scriptFor,
} from '../lib/scambait.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let nextId = 1;
const msg = (role, text, extra = {}) => ({ id: nextId++, role, text, ...extra });

const SAFETY = {
  SAFE: { label: 'Safe', icon: ShieldCheck, cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40' },
  CAUTION: { label: 'Caution', icon: AlertTriangle, cls: 'bg-amber-500/15 text-amber-200 border-amber-500/40' },
  DANGER: { label: 'Danger', icon: ShieldAlert, cls: 'bg-red-500/15 text-red-200 border-red-500/40' },
};

function safetyFromLevel(level) {
  if (level === 'LOW') return 'SAFE';
  if (level === 'MEDIUM') return 'CAUTION';
  if (level === 'HIGH' || level === 'CRITICAL') return 'DANGER';
  return 'CAUTION';
}

function TypingBubble({ side, label }) {
  return (
    <div className={`flex ${side === 'right' ? 'justify-end' : 'justify-start'}`} aria-live="polite">
      <div className={`rounded-2xl px-4 py-3 ${side === 'right' ? 'rounded-tr-sm bg-neutral-900' : 'rounded-tl-sm border border-line bg-white'}`}>
        <span className="sr-only">{label}</span>
        <span className="flex items-center gap-1.5" aria-hidden="true">
          {[0, 0.15, 0.3].map((d) => (
            <span
              key={d}
              className={`h-2 w-2 animate-bounce rounded-full ${side === 'right' ? 'bg-white/70' : 'bg-slate-400'}`}
              style={{ animationDelay: `${d}s` }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}

function AiBubble({ m, copiedId, onCopy }) {
  const [why, setWhy] = useState(false);
  const persona = PERSONAS.find((p) => p.id === m.persona);
  return (
    <div className="animate-fade-up flex items-end justify-end gap-2">
      <div className="max-w-[85%]">
        <p className="mb-1 text-right text-xs font-semibold text-slate-500">
          {persona?.name} · ScamSathi AI{m.engine === 'demo' ? ' · offline reply' : ''}
        </p>
        <div className="rounded-2xl rounded-tr-sm bg-neutral-900 px-4 py-3 text-lg leading-relaxed text-white">{m.text}</div>
        <div className="mt-1.5 flex flex-wrap justify-end gap-2">
          {m.explanation && (
            <button
              type="button"
              onClick={() => setWhy((v) => !v)}
              aria-expanded={why}
              className="focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-slate-500 hover:text-neutral-900"
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" /> Why this works
              <ChevronDown className={`h-4 w-4 transition-transform ${why ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onCopy(m)}
            className="focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-sm font-medium text-slate-300 hover:text-neutral-900"
          >
            {copiedId === m.id ? <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copiedId === m.id ? 'Copied' : 'Copy'}
          </button>
        </div>
        {why && <p className="animate-fade-up mt-2 rounded-xl bg-electric-500/10 px-3 py-2 text-base text-slate-300">{m.explanation}</p>}
      </div>
      {persona?.image && (
        <img src={persona.image} alt={persona.name} className="mb-10 h-8 w-8 shrink-0 rounded-full border border-line bg-white object-cover object-top" />
      )}
    </div>
  );
}

function IntelRow({ label, kind, children }) {
  const predicted = kind === 'predicted';
  return (
    <div className={`rounded-xl p-3 ${predicted ? 'border border-dashed border-electric-500/50 bg-electric-500/5' : 'border border-line bg-ink-950/60'}`}>
      <p className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${predicted ? 'bg-electric-500/15 text-electric-300' : 'bg-ink-700 text-slate-400'}`}>
          {predicted ? 'AI PREDICTION' : 'OBSERVED'}
        </span>
      </p>
      <div className="text-base text-neutral-900">{children}</div>
    </div>
  );
}

export default function ScamBait() {
  const location = useLocation();
  const navigate = useNavigate();
  const [phase, setPhase] = useState('setup'); // setup | chat
  const [pasted, setPasted] = useState('');
  const [originalMessage, setOriginalMessage] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [fromXray, setFromXray] = useState(false);
  const [messages, setMessages] = useState([]);
  const [persona, setPersona] = useState('CONFUSED_UNCLE');
  const [generating, setGenerating] = useState(false);
  const [scammerTyping, setScammerTyping] = useState(false);
  const [intel, setIntel] = useState({ identity: null, next: null, safety: null, safetyNote: '', tactics: {}, feed: [] });
  const [customLine, setCustomLine] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [error, setError] = useState('');
  const scriptRef = useRef([]);
  const scriptIndexRef = useRef(0);
  const runRef = useRef(0);
  const listRef = useRef(null);

  // Hand-off from Scam X-Ray ("Outsmart this scammer").
  useEffect(() => {
    const state = location.state;
    const handoff = state?.fromXray ? state : null;
    const stored = !handoff && state?.fromXray === undefined ? null : loadHandoff();
    const source = handoff?.message ? handoff : stored;
    if (source?.message) {
      setFromXray(true);
      startConversation(source.message, source.analysis || null);
      clearHandoff();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, generating, scammerTyping]);

  function mergeTactics(prev, list) {
    const next = { ...prev };
    for (const t of list || []) {
      if (!t?.id) continue;
      next[t.id] = { id: t.id, name: t.name, evidence: t.evidence || next[t.id]?.evidence, count: (next[t.id]?.count || 0) + 1 };
    }
    return next;
  }

  function applyAnalysis(a, firstMessages) {
    setAnalysis(a);
    setIntel((prev) => ({
      ...prev,
      safety: prev.safety || safetyFromLevel(a?.riskLevel),
      tactics: Object.keys(prev.tactics).length ? prev.tactics : mergeTactics({}, a?.manipulationTactics),
      identity: prev.identity || claimedIdentityFrom(firstMessages),
    }));
  }

  function startConversation(text, existingAnalysis) {
    const message = text.trim();
    if (!message) return;
    runRef.current += 1;
    const first = [msg('scammer', message)];
    setOriginalMessage(message);
    setMessages(first);
    setIntel({ identity: claimedIdentityFrom(first), next: null, safety: null, safetyNote: '', tactics: {}, feed: [] });
    setError('');
    scriptRef.current = scriptFor(message, existingAnalysis?.scamCategory);
    scriptIndexRef.current = 0;
    setPhase('chat');
    if (existingAnalysis) {
      applyAnalysis(existingAnalysis, first);
    } else {
      setAnalysis(null);
      setAnalyzing(true);
      const run = runRef.current;
      api
        .analyze({ message, channel: 'auto', categoryHint: null })
        .then((a) => {
          if (runRef.current === run) applyAnalysis(a, first);
        })
        .catch(() => {})
        .finally(() => runRef.current === run && setAnalyzing(false));
    }
  }

  const last = messages[messages.length - 1];
  const canGenerate = phase === 'chat' && last?.role === 'scammer' && !generating && !scammerTyping;
  const scriptLeft = scriptRef.current.length - scriptIndexRef.current;

  async function generate() {
    if (!canGenerate) return;
    const run = runRef.current;
    setGenerating(true);
    setError('');
    try {
      const data = await api.scambaitRespond({
        originalMessage,
        scamAnalysis: compactAnalysis(analysis),
        personality: persona,
        conversationHistory: messages.slice(-12).map(({ role, text }) => ({ role, text })),
      });
      if (runRef.current !== run) return;
      const updated = [...messages, msg('user', data.reply, { persona, explanation: data.explanation, engine: data.engine })];
      setMessages(updated);
      setIntel((prev) => ({
        identity: data.claimedIdentity || prev.identity || claimedIdentityFrom(updated),
        next: data.predictedNextTactic || prev.next,
        safety: data.safetyStatus || prev.safety,
        safetyNote: data.safetyNote || prev.safetyNote,
        tactics: mergeTactics(prev.tactics, data.detectedTactics),
        feed: [
          ...(data.intelligenceUpdate || []).map((u) => ({ ...u, turn: updated.filter((m) => m.role === 'user').length })),
          ...prev.feed,
        ].slice(0, 12),
      }));
      setGenerating(false);

      // The simulated scammer answers back, so the demo can continue turn after turn.
      const nextLine = scriptRef.current[scriptIndexRef.current];
      if (nextLine) {
        scriptIndexRef.current += 1;
        setScammerTyping(true);
        await sleep(1500);
        if (runRef.current !== run) return;
        setMessages((prev) => [...prev, msg('scammer', nextLine)]);
        setScammerTyping(false);
      }
    } catch (err) {
      setError(friendlyError(err));
      setGenerating(false);
      setScammerTyping(false);
    }
  }

  function addScammerLine(e) {
    e.preventDefault();
    const text = customLine.trim();
    if (!text || generating || scammerTyping) return;
    setMessages((prev) => [...prev, msg('scammer', text)]);
    setCustomLine('');
  }

  async function copy(m) {
    try {
      await navigator.clipboard.writeText(m.text);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setError('Could not copy automatically. Select the text and copy it manually.');
    }
  }

  function reset() {
    runRef.current += 1;
    setPhase('setup');
    setMessages([]);
    setAnalysis(null);
    setAnalyzing(false);
    setFromXray(false);
    setGenerating(false);
    setScammerTyping(false);
    setError('');
    setPasted('');
  }

  const tactics = useMemo(() => Object.values(intel.tactics), [intel.tactics]);
  const safety = SAFETY[intel.safety] ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <header className="max-w-3xl">
        <p className="flex items-center gap-2 text-sm font-semibold text-electric-400">
          <Wand2 className="h-4 w-4" aria-hidden="true" /> ScamBait · Turn the tables
        </p>
        <h1 className="mt-2 text-4xl text-neutral-900 sm:text-5xl">Outsmart the scammer</h1>
        <p className="mt-3 text-lg text-slate-300">
          See how a calm, clever reply can expose a scammer without sharing anything. Pick a personality and let ScamSathi AI answer.
        </p>
      </header>

      <p
        role="note"
        className="mt-6 flex items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-bold uppercase tracking-wide text-amber-200 sm:text-base"
      >
        <FlaskConical className="h-5 w-5 shrink-0" aria-hidden="true" />
        Simulated conversation – no message is sent to any real person.
      </p>

      {phase === 'setup' && (
        <section className="mt-8 grid gap-5 lg:grid-cols-2">
          <div className="card flex flex-col p-6 sm:p-8">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-red-500/10 px-3 py-1 text-sm font-semibold text-red-200">
              <Play className="h-4 w-4" aria-hidden="true" /> Ready-made demo
            </span>
            <h2 className="mt-4 text-3xl text-neutral-900">{DEMO_SCENARIO.title}</h2>
            <div className="mt-5 rounded-2xl rounded-tl-sm border border-line bg-ink-950/70 p-4 text-lg leading-relaxed text-slate-200">
              {DEMO_SCENARIO.message}
            </div>
            <button
              type="button"
              onClick={() => startConversation(DEMO_SCENARIO.message, null)}
              className="focus-ring mt-6 inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-6 text-lg font-bold text-white hover:bg-neutral-700"
            >
              <Play className="h-5 w-5" aria-hidden="true" /> Start demo conversation
            </button>
          </div>

          <form
            className="card flex flex-col p-6 sm:p-8"
            onSubmit={(e) => {
              e.preventDefault();
              if (pasted.trim().length < 8) {
                setError('Please paste the suspicious message first.');
                return;
              }
              startConversation(pasted, null);
            }}
          >
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-electric-500/10 px-3 py-1 text-sm font-semibold text-electric-300">
              <Plus className="h-4 w-4" aria-hidden="true" /> Your own message
            </span>
            <label htmlFor="bait-message" className="mt-4 text-3xl text-neutral-900" style={{ fontFamily: 'var(--font-display)' }}>
              Paste a suspicious message
            </label>
            <textarea
              id="bait-message"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              rows={5}
              placeholder="Paste the scam SMS, WhatsApp message or what the caller said…"
              className="focus-ring mt-5 w-full flex-1 resize-y rounded-2xl border border-line bg-ink-950/70 p-4 text-lg text-slate-100 placeholder:text-slate-500"
            />
            <p className="mt-2 text-sm text-slate-400">Tip: in Check a message, tap “Outsmart this scammer” on any result to bring it here automatically.</p>
            <button
              type="submit"
              className="focus-ring mt-4 inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 text-lg font-bold text-neutral-900 hover:border-electric-500/50"
            >
              <Sparkles className="h-5 w-5" aria-hidden="true" /> Start simulation
            </button>
            {error && (
              <div className="mt-3">
                <ErrorBanner message={error} />
              </div>
            )}
          </form>
        </section>
      )}

      {phase === 'chat' && (
        <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Chat */}
          <div className="card flex flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-red-500/15 text-red-200">
                  <UserRound className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-base font-semibold text-neutral-900">Unknown sender</p>
                  <p className="text-sm text-slate-500">Suspected scammer · simulated{fromXray ? ' · from Scam X-Ray' : ''}</p>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() =>
                    navigate('/intel', {
                      state: { source: 'scambait', message: originalMessage, analysis, conversation: messages.map(({ role, text }) => ({ role, text })) },
                    })
                  }
                  disabled={generating || scammerTyping}
                  className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl bg-neutral-900 px-3.5 text-sm font-semibold text-white hover:bg-neutral-700 disabled:opacity-50"
                >
                  <FileSearch className="h-4 w-4" aria-hidden="true" /> Analyze Conversation
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3.5 text-sm font-semibold text-slate-300 hover:text-neutral-900"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset
                </button>
              </div>
            </div>

            <div ref={listRef} className="h-[30rem] space-y-4 overflow-y-auto bg-ink-950/60 p-4 sm:p-5" aria-live="polite" aria-label="Conversation">
              {messages.map((m) =>
                m.role === 'scammer' ? (
                  <div key={m.id} className="animate-fade-up flex justify-start">
                    <div className="max-w-[85%]">
                      <p className="mb-1 text-xs font-semibold text-red-300">Scammer (simulated)</p>
                      <div className="rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 text-lg leading-relaxed text-slate-100">{m.text}</div>
                    </div>
                  </div>
                ) : (
                  <AiBubble key={m.id} m={m} copiedId={copiedId} onCopy={copy} />
                ),
              )}
              {generating && <TypingBubble side="right" label="ScamSathi AI is writing a reply" />}
              {scammerTyping && <TypingBubble side="left" label="The simulated scammer is typing" />}
              {!generating && !scammerTyping && last?.role === 'user' && scriptLeft <= 0 && (
                <p className="text-center text-sm text-slate-500">The simulated scammer has gone quiet. Add their next message below, or reset.</p>
              )}
            </div>

            <div className="space-y-4 border-t border-line p-4 sm:p-5">
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-slate-400">Reply as</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PERSONAS.map((p) => (
                    <label
                      key={p.id}
                      className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border bg-white px-2.5 py-2 transition focus-within:outline-2 focus-within:outline-electric-400 ${
                        persona === p.id ? 'border-neutral-900 ring-1 ring-neutral-900' : 'border-line hover:border-electric-500/50'
                      }`}
                    >
                      <input type="radio" name="persona" value={p.id} checked={persona === p.id} onChange={() => setPersona(p.id)} className="sr-only" />
                      <img src={p.image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-full border border-line object-cover object-top" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-neutral-900">{p.name}</span>
                        <span className="block truncate text-xs text-slate-400">{p.blurb}</span>
                      </span>
                      {persona === p.id && <Check className="h-4 w-4 shrink-0 text-neutral-900" aria-hidden="true" />}
                    </label>
                  ))}
                </div>
              </fieldset>

              <ErrorBanner message={error} />

              <button
                type="button"
                onClick={generate}
                disabled={!canGenerate}
                className="focus-ring inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-neutral-900 px-6 text-xl font-bold text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Sparkles className="h-6 w-6" aria-hidden="true" />
                {generating ? 'Writing a safe reply…' : scammerTyping ? 'Scammer is typing…' : 'Generate AI Response'}
              </button>

              <form onSubmit={addScammerLine} className="flex gap-2">
                <label htmlFor="scammer-line" className="sr-only">
                  Add the scammer's next message
                </label>
                <input
                  id="scammer-line"
                  value={customLine}
                  onChange={(e) => setCustomLine(e.target.value)}
                  placeholder="Optional: type the scammer's next message…"
                  className="focus-ring min-h-12 flex-1 rounded-xl border border-line bg-white px-3 text-base text-slate-100 placeholder:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={!customLine.trim() || generating || scammerTyping}
                  className="focus-ring inline-flex min-h-12 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-base font-semibold text-slate-200 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" /> Add
                </button>
              </form>

              <p className="text-sm leading-relaxed text-slate-500">
                ScamSathi uses AI to demonstrate safe, intelligent responses to suspicious messages. With a real scammer, the safest move is still not to
                reply: block the number and report it at 1930 or cybercrime.gov.in.
              </p>
            </div>
          </div>

          {/* Live intelligence panel */}
          <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start" aria-label="Live intelligence">
            <div className="card space-y-3 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-2xl text-neutral-900">
                  <Radar className="h-5 w-5 text-electric-400" aria-hidden="true" /> Live intelligence
                </h2>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden="true" /> LIVE
                </span>
              </div>
              <p className="flex flex-wrap gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5"><Eye className="h-3.5 w-3.5" aria-hidden="true" /> Observed = said in the messages</span>
                <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Prediction = AI's best guess</span>
              </p>

              <div className={`flex items-start gap-3 rounded-xl border p-3 ${safety ? safety.cls : 'border-line bg-ink-950/60 text-slate-300'}`}>
                {safety ? <safety.icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> : <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />}
                <div>
                  <p className="text-sm font-bold uppercase tracking-wider">Safety status: {safety ? safety.label : analyzing ? 'Checking…' : 'Unknown'}</p>
                  <p className="text-sm">{intel.safetyNote || 'You have not shared anything personal. Keep it that way.'}</p>
                </div>
              </div>

              <IntelRow label="Scam category" kind="observed">
                {analysis?.scamCategory || (analyzing ? <span className="text-slate-500">Analysing the message…</span> : 'Not identified yet')}
              </IntelRow>

              <IntelRow label="Claimed identity" kind="observed">
                {intel.identity || <span className="text-slate-500">Not stated yet</span>}
              </IntelRow>

              <IntelRow label="Tricks detected" kind="observed">
                {tactics.length ? (
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {tactics.map((t) => (
                      <li key={t.id} className="animate-pop-in rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-sm font-medium text-orange-200" title={t.evidence ? `“${t.evidence}”` : undefined}>
                        {PLAIN_TACTICS[t.id]?.label ?? t.name}
                        {t.count > 1 ? ` ×${t.count}` : ''}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-slate-500">{analyzing ? 'Analysing…' : 'None yet'}</span>
                )}
              </IntelRow>

              <IntelRow label="Likely next move" kind="predicted">
                {intel.next ? (
                  PLAIN_TACTICS[intel.next]?.label ?? intel.next
                ) : (
                  <span className="text-slate-500">Generate a reply to see the prediction</span>
                )}
              </IntelRow>
            </div>

            {intel.feed.length > 0 && (
              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Intelligence feed</h3>
                <ul className="space-y-2">
                  {intel.feed.map((u, i) => (
                    <li key={`${u.turn}-${i}`} className="animate-fade-up flex items-start gap-2 text-sm text-slate-200">
                      <span
                        className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          u.kind === 'predicted' ? 'bg-electric-500/15 text-electric-300' : 'bg-ink-700 text-slate-400'
                        }`}
                      >
                        {u.kind === 'predicted' ? 'PRED' : 'OBS'}
                      </span>
                      <span>
                        <span className="font-semibold text-neutral-900">{u.label}:</span> {u.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </section>
      )}
    </div>
  );
}
