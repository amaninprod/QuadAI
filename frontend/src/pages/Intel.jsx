import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FileSearch,
  Fingerprint,
  Info,
  KeyRound,
  Link2,
  ListChecks,
  Loader2,
  Mail,
  Phone,
  Play,
  ScrollText,
  Siren,
  Sparkles,
  Wallet,
} from 'lucide-react';
import ErrorBanner from '../components/ErrorBanner.jsx';
import RecordingUpload from '../components/RecordingUpload.jsx';
import { api, friendlyError } from '../lib/api.js';
import { PLAIN_TACTICS } from '../lib/plain.js';
import { DEMO_SCENARIO } from '../lib/scambait.js';
import { STATUS, conversationToText, extractIndicators, reportToText } from '../lib/intel.js';

const MAX_CHARS = 8000;
const SOURCE_LABELS = {
  message: 'Pasted message',
  xray: 'Scam X-Ray result',
  scambait: 'ScamBait simulated conversation',
  live: 'Live call transcript (speech-to-text)',
  recording: 'Uploaded call recording (AI transcription)',
};
const LEVEL_CLS = {
  LOW: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40',
  MEDIUM: 'bg-amber-500/15 text-amber-200 border-amber-500/40',
  HIGH: 'bg-orange-500/15 text-orange-200 border-orange-500/40',
  CRITICAL: 'bg-red-500/15 text-red-200 border-red-500/40',
};

function StatusBadge({ status }) {
  const s = STATUS[status] ?? STATUS.unknown;
  return (
    <span title={s.hint} className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${s.cls}`}>
      {s.label}
    </span>
  );
}

function CopyButton({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked; user can select manually */
        }
      }}
      className="focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-sm font-medium text-slate-300 hover:text-neutral-900"
    >
      {done ? <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      {done ? 'Copied' : label}
    </button>
  );
}

function Section({ n, title, icon: Icon, copyText, children, tone }) {
  return (
    <section className={`card p-5 sm:p-6 ${tone || ''}`} aria-labelledby={`sec-${n}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 id={`sec-${n}`} className="flex items-center gap-2.5 text-2xl text-neutral-900">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-800 font-sans text-sm font-bold text-slate-300">{n}</span>
          {Icon && <Icon className="h-5 w-5 text-electric-400" aria-hidden="true" />}
          {title}
        </h2>
        {copyText && <CopyButton text={copyText} />}
      </div>
      {children}
    </section>
  );
}

function ItemList({ items, empty, render }) {
  if (!items?.length) {
    return (
      <p className="flex items-center gap-2 text-base text-slate-400">
        <StatusBadge status="unknown" /> {empty}
      </p>
    );
  }
  return <ul className="space-y-2.5">{items.map(render)}</ul>;
}

function Evidence({ text }) {
  if (!text) return null;
  return <p className="mt-1 border-l-2 border-electric-400 pl-3 text-base italic text-slate-300">“{text}”</p>;
}

export default function Intel() {
  const location = useLocation();
  const incoming = location.state;
  const [input, setInput] = useState('');
  const [ctx, setCtx] = useState(null); // {source, text, analysis, conversation, incomplete}
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function generate(next) {
    let text = (next.text || '').trim();
    if (text.length < 8) {
      setError('Please paste a suspicious message or conversation first (at least a few words).');
      return;
    }
    let trimmed = false;
    if (text.length > MAX_CHARS) {
      text = text.slice(-MAX_CHARS);
      trimmed = true;
    }
    setError('');
    setLoading(true);
    setReport(null);
    setCtx({ ...next, text, trimmed });
    try {
      const data = await api.intelReport({ text, source: next.source, analysis: next.analysis, conversation: next.conversation });
      setReport(data);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  // Imports from Scam X-Ray, ScamBait or Live Call.
  useEffect(() => {
    if (!incoming?.source) return;
    const conversation = incoming.conversation || [];
    const text = conversation.length ? conversationToText(conversation) : incoming.message || '';
    setInput(text);
    generate({ source: incoming.source, text, analysis: incoming.analysis || null, conversation, incomplete: Boolean(incoming.incomplete) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const indicators = useMemo(() => (ctx ? extractIndicators(ctx.text) : { phones: [], emails: [], urls: [], upi: [] }), [ctx]);
  const sourceLabel = SOURCE_LABELS[ctx?.source] ?? SOURCE_LABELS.message;
  const fullText = report && ctx ? reportToText(report, indicators, sourceLabel) : '';
  const isLive = ctx?.source === 'live' || ctx?.source === 'recording';
  const incomplete = ctx && (ctx.incomplete || isLive || ctx.trimmed || report?.classification?.confidence === 'LOW');

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-10 sm:px-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <p className="flex items-center gap-2 text-sm font-semibold text-electric-400">
            <FileSearch className="h-4 w-4" aria-hidden="true" /> Scam Intelligence
          </p>
          <h1 className="mt-2 text-4xl text-neutral-900 sm:text-5xl">Scam intelligence report</h1>
          <p className="mt-3 text-lg text-slate-300">
            Turn a suspicious message, a ScamBait conversation or a live call into a clear report you can keep, share with family or use when reporting.
          </p>
        </div>
        <nav className="flex flex-wrap gap-2" aria-label="Other tools">
          <Link to="/analyze" className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-slate-200 hover:text-neutral-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Scam X-Ray
          </Link>
          <Link to="/scambait" className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-slate-200 hover:text-neutral-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> ScamBait
          </Link>
          <Link to="/live" className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-slate-200 hover:text-neutral-900">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Live call
          </Link>
        </nav>
      </header>

      {/* Input */}
      <form
        className="card mt-8 space-y-4 p-5 sm:p-7"
        onSubmit={(e) => {
          e.preventDefault();
          generate({ source: 'message', text: input, analysis: null, conversation: [] });
        }}
      >
        <label htmlFor="intel-text" className="block text-lg font-semibold text-neutral-900">
          Message or conversation
        </label>
        <textarea
          id="intel-text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={6}
          placeholder="Paste the suspicious SMS, WhatsApp chat, email or call transcript…"
          className="focus-ring w-full resize-y rounded-2xl border border-line bg-ink-950/70 p-4 text-lg text-slate-100 placeholder:text-slate-500"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-500">
          <span>
            {input.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters · phone, card and Aadhaar numbers are masked before AI analysis
          </span>
        </div>
        <ErrorBanner message={error} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={loading}
            className="focus-ring inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-6 text-lg font-bold text-white hover:bg-neutral-700 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <FileSearch className="h-5 w-5" aria-hidden="true" />}
            {loading ? 'Building the report…' : 'Generate Intelligence Report'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setInput(DEMO_SCENARIO.message);
              generate({ source: 'message', text: DEMO_SCENARIO.message, analysis: null, conversation: [] });
            }}
            className="focus-ring inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 text-lg font-semibold text-slate-100 hover:border-electric-500/50 disabled:opacity-60"
          >
            <Play className="h-5 w-5" aria-hidden="true" /> Try the digital-arrest demo
          </button>
        </div>
      </form>

      <RecordingUpload
        disabled={loading}
        onTranscript={({ lines, quality }) => {
          const conversation = lines.map((l) => ({
            role: l.speaker === 'Caller' ? 'scammer' : l.speaker === 'Receiver' ? 'user' : 'unknown',
            text: l.text,
          }));
          const text = conversationToText(conversation);
          setInput(text);
          generate({ source: 'recording', text, analysis: null, conversation, incomplete: quality !== 'GOOD' });
        }}
      />

      {loading && (
        <div className="card mt-8 flex items-center gap-4 p-6" role="status">
          <Loader2 className="h-7 w-7 animate-spin text-electric-400" aria-hidden="true" />
          <p className="text-lg text-slate-200">Extracting indicators and building your report…</p>
        </div>
      )}

      {report && ctx && !loading && (
        <div className="mt-8 space-y-5" aria-live="polite">
          {/* Report header */}
          <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <p className="text-sm text-slate-500">Source: {sourceLabel}</p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                <span className="inline-flex items-center gap-1"><StatusBadge status="observed" /> in the text</span>
                <span className="inline-flex items-center gap-1"><StatusBadge status="inferred" /> AI interpretation</span>
                <span className="inline-flex items-center gap-1"><StatusBadge status="unknown" /> not established</span>
              </p>
            </div>
            <CopyButton text={fullText} label="Copy full report" />
          </div>

          {incomplete && (
            <p className="flex items-start gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-base text-amber-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              {isLive
                ? ctx.source === 'recording'
                  ? 'This report is based on an AI transcript of the recording. Words may be misheard, speakers may be mislabelled and unclear parts are marked [inaudible], so treat it as incomplete.'
                  : 'This report is based on an automatic speech-to-text transcript. Words may be misheard and parts of the call may be missing, so treat it as incomplete.'
                : ctx.trimmed
                  ? 'The text was long, so only the most recent part was analysed.'
                  : 'The text is short or unclear, so parts of this report are uncertain.'}
            </p>
          )}

          <Section n={1} title="Executive summary" icon={ScrollText} copyText={report.executiveSummary}>
            <p className="text-lg leading-relaxed text-slate-100">{report.executiveSummary}</p>
          </Section>

          <div className="grid gap-5 md:grid-cols-2">
            <Section n={2} title="Scam classification" icon={Siren}>
              <p className="text-xl font-semibold text-neutral-900">{report.classification.category}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className={`rounded-full border px-3 py-1 text-sm font-bold ${LEVEL_CLS[report.classification.riskLevel] ?? LEVEL_CLS.MEDIUM}`}>
                  {report.classification.riskLevel} · {report.classification.riskScore}/100
                </span>
                <span className="rounded-full border border-line bg-ink-800 px-3 py-1 text-sm font-semibold text-slate-300">
                  Confidence: {report.classification.confidence}
                </span>
                <StatusBadge status="inferred" />
              </div>
            </Section>

            <Section n={3} title="Claimed identity" icon={Fingerprint}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-xl font-semibold text-neutral-900">{report.impersonatedIdentity.value || 'Not stated in the text'}</p>
                <StatusBadge status={report.impersonatedIdentity.status} />
              </div>
              <Evidence text={report.impersonatedIdentity.evidence} />
              <p className="mt-3 text-sm text-slate-500">Scamurai cannot verify who the sender really is. This is only what they claimed.</p>
            </Section>
          </div>

          <Section
            n={4}
            title="Extracted indicators"
            icon={Link2}
            copyText={[
              `Phone numbers: ${indicators.phones.join(', ') || 'none'}`,
              `Emails: ${indicators.emails.join(', ') || 'none'}`,
              `URLs: ${indicators.urls.join(', ') || 'none'}`,
              `UPI IDs: ${indicators.upi.join(', ') || 'none'}`,
            ].join('\n')}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ['Phone numbers', Phone, indicators.phones],
                ['Email addresses', Mail, indicators.emails],
                ['Links (URLs)', Link2, indicators.urls],
                ['UPI IDs', Wallet, indicators.upi],
              ].map(([label, Icon, values]) => (
                <div key={label} className="rounded-xl border border-line bg-ink-950/60 p-3">
                  <p className="mb-1 flex items-center justify-between gap-2 text-sm font-semibold text-slate-400">
                    <span className="flex items-center gap-1.5"><Icon className="h-4 w-4" aria-hidden="true" /> {label}</span>
                    <StatusBadge status={values.length ? 'observed' : 'unknown'} />
                  </p>
                  <p className="break-all font-mono text-base text-neutral-900">{values.length ? values.join(', ') : 'None found in the text'}</p>
                </div>
              ))}
            </div>
            <h3 className="mb-2 mt-5 flex items-center gap-2 text-base font-semibold text-neutral-900">
              <Wallet className="h-4 w-4 text-electric-400" aria-hidden="true" /> Payment requested
            </h3>
            <ItemList
              items={report.paymentRequests}
              empty="No payment request found in the text."
              render={(p, i) => (
                <li key={i} className="rounded-xl border border-line p-3">
                  <div className="flex items-start justify-between gap-2"><span className="font-semibold text-neutral-900">{p.item}</span><StatusBadge status={p.status} /></div>
                  <Evidence text={p.evidence} />
                </li>
              )}
            />
          </Section>

          <Section n={5} title="Sensitive information requested" icon={KeyRound}>
            <ItemList
              items={report.sensitiveInfoRequested}
              empty="No request for OTP, PIN, Aadhaar, PAN or bank details found."
              render={(s, i) => (
                <li key={i} className="rounded-xl border border-red-500/25 bg-red-500/5 p-3">
                  <div className="flex items-start justify-between gap-2"><span className="font-semibold text-neutral-900">{s.item}</span><StatusBadge status={s.status} /></div>
                  <Evidence text={s.evidence} />
                </li>
              )}
            />
          </Section>

          <Section n={6} title="Psychological tactics, threats and urgency" icon={AlertTriangle}>
            <ItemList
              items={report.tactics}
              empty="No manipulation tactics detected."
              render={(t, i) => (
                <li key={i} className="rounded-xl border border-line p-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-neutral-900">{PLAIN_TACTICS[t.id]?.label ?? t.name}</span>
                    <StatusBadge status={t.status} />
                  </div>
                  <Evidence text={t.evidence} />
                </li>
              )}
            />
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-base font-semibold text-neutral-900">Threats and promises</h3>
                <ItemList
                  items={report.threatsAndPromises}
                  empty="None found."
                  render={(t, i) => (
                    <li key={i} className="rounded-xl border border-line p-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-semibold text-neutral-900">{t.type === 'promise' ? 'Promise: ' : 'Threat: '}{t.text}</span>
                        <StatusBadge status={t.status} />
                      </div>
                      <Evidence text={t.evidence} />
                    </li>
                  )}
                />
              </div>
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-base font-semibold text-neutral-900"><Clock className="h-4 w-4" aria-hidden="true" /> Urgency and deadlines</h3>
                <ItemList
                  items={report.urgency}
                  empty="None found."
                  render={(u, i) => (
                    <li key={i} className="rounded-xl border border-line p-3">
                      <div className="flex items-start justify-between gap-2"><span className="font-semibold text-neutral-900">{u.text}</span><StatusBadge status={u.status} /></div>
                      <Evidence text={u.evidence} />
                    </li>
                  )}
                />
              </div>
            </div>
          </Section>

          <Section n={7} title="Conversation timeline" icon={Clock}>
            <ol className="relative space-y-3 border-l-2 border-line pl-5">
              {report.timeline.map((t) => (
                <li key={t.step} className="relative">
                  <span className={`absolute -left-[29px] top-1 grid h-5 w-5 place-items-center rounded-full text-[10px] font-bold text-white ${t.actor === 'scammer' ? 'bg-red-500' : t.actor === 'unknown' ? 'bg-slate-500' : 'bg-neutral-900'}`}>
                    {t.step}
                  </span>
                  <p className="text-sm font-semibold text-slate-500">{t.actor === 'scammer' ? (isLive ? 'Caller' : 'Scammer') : t.actor === 'unknown' ? 'Speaker unclear (speech-to-text)' : isLive ? 'You' : 'Victim'}</p>
                  <p className="text-base text-slate-100">{t.summary}</p>
                </li>
              ))}
            </ol>
          </Section>

          <Section n={8} title="Potential next scammer action" icon={Sparkles} tone="border-dashed! border-electric-500/50!">
            <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-electric-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-electric-300">
              <Info className="h-3.5 w-3.5" aria-hidden="true" /> AI prediction – not a fact
            </p>
            <p className="text-lg text-neutral-900">{report.predictedNextAction.text}</p>
            {report.predictedNextAction.rationale && <p className="mt-1 text-base text-slate-400">{report.predictedNextAction.rationale}</p>}
          </Section>

          <Section n={9} title="Recommended actions" icon={ListChecks} copyText={report.recommendedActions.join('\n')}>
            <ol className="space-y-2">
              {report.recommendedActions.map((a, i) => (
                <li key={i} className="flex gap-3 text-lg text-slate-100">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neutral-900 text-sm font-bold text-white">{i + 1}</span>
                  {a}
                </li>
              ))}
            </ol>
          </Section>

          <Section n={10} title="Evidence summary" icon={ScrollText} copyText={report.evidenceSummary.join('\n')}>
            <ItemList
              items={report.evidenceSummary}
              empty="No direct quotes were captured."
              render={(e, i) => (
                <li key={i} className="text-base text-slate-200">• {e}</li>
              )}
            />
          </Section>

          {/* India reporting */}
          <section className="card border-red-500/30! p-5 sm:p-7" aria-labelledby="report-india">
            <h2 id="report-india" className="text-3xl text-neutral-900">Report This Scam in India</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <a href="tel:1930" className="focus-ring inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-red-500 px-5 text-lg font-bold text-white hover:bg-red-600">
                <Phone className="h-5 w-5" aria-hidden="true" /> Call 1930 Cyber Crime Helpline
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="focus-ring inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-5 text-lg font-semibold text-neutral-900 hover:border-electric-500/50"
              >
                <ExternalLink className="h-5 w-5" aria-hidden="true" /> cybercrime.gov.in
              </a>
            </div>
            <ul className="mt-5 space-y-2 text-base text-slate-200">
              <li>• Keep screenshots, messages, call logs, phone numbers, links and transaction IDs. Do not delete the chat.</li>
              <li>• If money has already been transferred, call your bank or payment app immediately to try to freeze the transaction, then report on 1930 as soon as possible.</li>
              <li>• You can attach this report (use “Copy full report”) when you describe what happened.</li>
            </ul>
            <p className="mt-4 text-sm text-slate-500">
              Scamurai does not report incidents for you and cannot verify anyone's identity. This report is an AI-assisted indicator, not legal proof.
            </p>
          </section>

          <p className="text-center text-sm text-slate-500">
            {report.engine === 'gemini' ? `Built with Google Gemini${report.model ? ` (${report.model})` : ''}` : 'Built with Scamurai’s offline rules (AI was unavailable)'}
            {report.builtFrom === 'analysis' ? ' · indicators extracted on your device' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
