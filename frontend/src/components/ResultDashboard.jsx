import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  Circle,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Siren,
  AlertTriangle,
  Square,
  Volume2,
  PartyPopper,
} from 'lucide-react';
import RiskMeter from './RiskMeter.jsx';
import TacticCard from './TacticCard.jsx';
import HighlightedMessage from './HighlightedMessage.jsx';
import Disclaimer from './Disclaimer.jsx';
import { VERDICTS } from '../lib/plain.js';
import { speak, stopSpeaking, ttsSupported } from '../lib/speech.js';
import { saveHandoff } from '../lib/scambait.js';
import { useNavigate } from 'react-router-dom';
import { FileSearch, Wand2 } from 'lucide-react';

const VERDICT_ICONS = { LOW: ShieldCheck, MEDIUM: AlertTriangle, HIGH: ShieldAlert, CRITICAL: Siren };

function ActionButton({ onClick, href, icon: Icon, children, tone = 'default', ...rest }) {
  const tones = {
    default: 'border border-line bg-ink-900 text-slate-100 hover:border-electric-500/50',
    red: 'bg-red-500 text-white hover:bg-red-400 shadow-lg shadow-red-900/30',
    green: 'bg-[#25D366] text-[#062b14] hover:brightness-110',
    blue: 'bg-neutral-900 text-white hover:bg-neutral-700',
  };
  const cls = `focus-ring inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-bold transition sm:text-lg ${tones[tone]}`;
  if (href) {
    return (
      <a href={href} className={cls} {...rest}>
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" /> {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls} {...rest}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" /> {children}
    </button>
  );
}

function Checklist({ items }) {
  const [done, setDone] = useState(() => items.map(() => false));
  useEffect(() => setDone(items.map(() => false)), [items]);
  const count = done.filter(Boolean).length;
  const all = count === items.length && items.length > 0;

  return (
    <section className="card p-5 sm:p-7" aria-labelledby="todo-title">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <h2 id="todo-title" className="text-2xl font-bold text-neutral-900">What to do now</h2>
        <span className="text-base font-medium text-slate-400" aria-live="polite">
          {count} of {items.length} done
        </span>
      </div>
      <div className="mb-5 h-2 overflow-hidden rounded-full bg-ink-700" aria-hidden="true">
        <div className="h-full rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${items.length ? (count / items.length) * 100 : 0}%` }} />
      </div>
      <ul className="space-y-3">
        {items.map((item, i) => (
          <li key={item}>
            <label
              className={`flex min-h-14 cursor-pointer items-start gap-4 rounded-2xl border p-4 transition ${
                done[i] ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-line bg-ink-950/60 hover:border-electric-500/40'
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={done[i]}
                onChange={() => setDone((prev) => prev.map((v, j) => (j === i ? !v : v)))}
              />
              {done[i] ? (
                <CheckCircle2 className="animate-pop-in mt-0.5 h-7 w-7 shrink-0 text-emerald-300" aria-hidden="true" />
              ) : (
                <Circle className="mt-0.5 h-7 w-7 shrink-0 text-slate-500" aria-hidden="true" />
              )}
              <span className={`text-lg leading-relaxed ${done[i] ? 'text-slate-400 line-through decoration-emerald-400/60' : 'text-slate-100'}`}>{item}</span>
            </label>
          </li>
        ))}
      </ul>
      {all && (
        <p className="animate-pop-in mt-5 flex items-center gap-2 rounded-2xl bg-emerald-500/15 px-4 py-3 text-lg font-semibold text-emerald-200">
          <PartyPopper className="h-6 w-6" aria-hidden="true" /> Well done. You have taken the right steps to stay safe.
        </p>
      )}
    </section>
  );
}

export default function ResultDashboard({ result, message, onCheckAnother }) {
  const v = VERDICTS[result.riskLevel] ?? VERDICTS.MEDIUM;
  const Icon = VERDICT_ICONS[result.riskLevel] ?? AlertTriangle;
  const tactics = result.manipulationTactics ?? [];
  const suspicious = result.isSuspicious;
  const [reading, setReading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => () => stopSpeaking(), []);

  function outsmart() {
    // Pass the original message and its X-Ray analysis to ScamBait (router state + session copy).
    saveHandoff(message, result);
    navigate('/scambait', { state: { fromXray: true, message, analysis: result } });
  }

  async function readAloud() {
    if (reading) {
      stopSpeaking();
      setReading(false);
      return;
    }
    setReading(true);
    const text = [v.title + '.', result.summary, 'What to do now:', ...result.recommendedActions].join(' ');
    await speak(text, { lang: 'en-IN', rate: 0.92 });
    setReading(false);
  }

  const shareText = encodeURIComponent(
    `I got a suspicious message. ScamSathi says: "${v.title}" (risk ${result.riskScore}/100, ${result.scamCategory}).\n\n${result.summary}\n\nPlease talk to me before I reply or pay anything.`,
  );

  return (
    <div className="space-y-6" aria-live="polite">
      {/* 1. Verdict first */}
      <section className={`animate-pop-in overflow-hidden rounded-3xl border-2 p-6 sm:p-8 ${v.banner}`} aria-labelledby="verdict-title">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className={`grid h-20 w-20 shrink-0 place-items-center rounded-3xl ${v.icon_bg} shadow-xl`}>
            <Icon className="h-11 w-11 text-white" aria-hidden="true" />
          </span>
          <div className="flex-1">
            <h2 id="verdict-title" className={`text-3xl font-extrabold tracking-tight sm:text-4xl ${v.title_color}`}>
              {v.title}
            </h2>
            <p className="mt-1 text-lg font-medium text-neutral-900 sm:text-xl">{v.sub}</p>
          </div>
        </div>
        <p className="mt-5 text-lg leading-relaxed text-slate-100">{result.summary}</p>
        {suspicious && (
          <p className="mt-3 text-base text-slate-300">
            Type of scam: <span className="font-semibold text-neutral-900">{result.scamCategory}</span>
          </p>
        )}
        {result.engine === 'demo' && (
          <p className="mt-3 text-base text-amber-200">Our AI was busy, so this check used ScamSathi's built-in safety rules. It is still a useful guide.</p>
        )}
        {result.insufficientContent && (
          <p className="mt-3 text-base text-amber-200">The message is short, so we are less sure. Paste the full message for a better check.</p>
        )}
        <div className="mt-6">
          <RiskMeter score={result.riskScore} />
        </div>
      </section>

      {/* 2. Big, obvious actions */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ttsSupported && (
          <ActionButton onClick={readAloud} icon={reading ? Square : Volume2} aria-pressed={reading}>
            {reading ? 'Stop reading' : 'Read aloud'}
          </ActionButton>
        )}
        <ActionButton href="tel:1930" icon={Phone} tone={suspicious ? 'red' : 'default'}>
          Call 1930
        </ActionButton>
        <ActionButton href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noopener noreferrer" icon={MessageCircle} tone="green">
          Tell family
        </ActionButton>
        <ActionButton onClick={onCheckAnother} icon={RotateCcw} tone="blue">
          Check another
        </ActionButton>
      </div>

      {/* Hand-off to ScamBait */}
      {suspicious && (
        <section className="card flex flex-col gap-4 bg-linear-to-br from-electric-500/10 to-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-2xl text-neutral-900">Turn the tables</h2>
            <p className="mt-1 text-base text-slate-300">See how a calm, clever reply could expose this scammer, in a safe simulation.</p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={outsmart}
              className="focus-ring inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-neutral-900 px-6 text-lg font-bold text-white hover:bg-neutral-700"
            >
              <Wand2 className="h-5 w-5" aria-hidden="true" /> Outsmart This Scammer
            </button>
            <button
              type="button"
              onClick={() => navigate('/intel', { state: { source: 'xray', message, analysis: result } })}
              className="focus-ring inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 text-lg font-semibold text-neutral-900 hover:border-electric-500/50"
            >
              <FileSearch className="h-5 w-5" aria-hidden="true" /> Generate Intelligence Report
            </button>
          </div>
        </section>
      )}

      {/* 3. Tickable checklist */}
      <Checklist items={result.recommendedActions} />

      {/* 4. Why we think so */}
      <section aria-labelledby="why-title" className="space-y-4">
        <h2 id="why-title" className="text-2xl font-bold text-neutral-900">Why we think so</h2>
        {tactics.length ? (
          <>
            <p className="text-lg text-slate-400">
              We found {tactics.length} {tactics.length === 1 ? 'trick' : 'tricks'} in this message. The numbered parts show where.
            </p>
            <HighlightedMessage message={result.analyzedText || message} tactics={tactics} masked={result.redactions > 0} />
            <div className="grid gap-4 md:grid-cols-2">
              {tactics.map((t, i) => (
                <TacticCard key={t.id} tactic={t} number={i + 1} delay={i * 70} />
              ))}
            </div>
          </>
        ) : (
          <div className="card flex items-center gap-3 p-5 text-lg text-slate-200">
            <ShieldCheck className="h-6 w-6 shrink-0 text-emerald-300" aria-hidden="true" />
            We did not find any scam tricks in this message.
          </div>
        )}
        {result.redFlags.length > 0 && (
          <div className="card p-5 sm:p-6">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold text-neutral-900">
              <AlertOctagon className="h-5 w-5 text-orange-300" aria-hidden="true" /> Warning signs
            </h3>
            <ul className="space-y-2">
              {result.redFlags.map((flag) => (
                <li key={flag} className="flex items-start gap-2 text-base text-slate-200 sm:text-lg">
                  <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-orange-400" aria-hidden="true" /> {flag}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 5. Details for the curious (and the judges) */}
      <details className="card group p-5 sm:p-6">
        <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between rounded-lg text-base font-semibold text-slate-300">
          More details
          <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <dl className="mt-4 grid gap-4 text-base text-slate-300 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-slate-500">Checked by</dt>
            <dd>{result.engine === 'gemini' ? `Google Gemini AI (${result.model ?? 'live'})` : 'Built-in safety rules (AI was unavailable)'}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Risk score</dt>
            <dd>{result.riskScore} / 100 ({result.riskLevel}). A guide, not a guarantee.</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Personal numbers hidden before checking</dt>
            <dd>{result.redactions || 0}</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Quotes matched word-for-word in your message</dt>
            <dd>
              {tactics.filter((t) => t.evidenceVerified).length} of {tactics.length}
            </dd>
          </div>
          {result.limitations && (
            <div className="sm:col-span-2">
              <dt className="text-sm text-slate-500">What we cannot confirm</dt>
              <dd>{result.limitations}</dd>
            </div>
          )}
          <div className="sm:col-span-2">
            <dt className="text-sm text-slate-500">How to report</dt>
            <dd>{result.reportingAdvice}</dd>
          </div>
          {tactics.length > 0 && (
            <div className="sm:col-span-2">
              <dt className="text-sm text-slate-500">Technical names of the tricks</dt>
              <dd>{tactics.map((t) => t.name).join(', ')}</dd>
            </div>
          )}
        </dl>
        {result.notice && <p className="mt-4 text-sm text-amber-200">{result.notice}</p>}
      </details>

      <Disclaimer />
    </div>
  );
}
