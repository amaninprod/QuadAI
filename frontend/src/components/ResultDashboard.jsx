import {
  AlertOctagon,
  Bot,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  HelpCircle,
  ListChecks,
  Lock,
  Phone,
  ShieldQuestion,
  Sparkles,
} from 'lucide-react';
import RiskGauge from './RiskGauge.jsx';
import TacticCard from './TacticCard.jsx';
import HighlightedMessage from './HighlightedMessage.jsx';
import Disclaimer from './Disclaimer.jsx';
import { RISK_STYLES } from '../lib/risk.js';

function EngineBadge({ result }) {
  if (result.engine === 'gemini') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-electric-500/30 bg-electric-500/10 px-3 py-1 text-xs font-semibold text-electric-300">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Live AI analysis · {result.model}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1 text-xs font-semibold text-yellow-300">
      <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Demo mode · rule-based, not AI
    </span>
  );
}

function Panel({ icon: Icon, title, children, tone = 'text-electric-400' }) {
  return (
    <section className="card p-5 sm:p-6">
      <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
        <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />
        {title}
      </h3>
      {children}
    </section>
  );
}

export default function ResultDashboard({ result, message }) {
  const style = RISK_STYLES[result.riskLevel] ?? RISK_STYLES.MEDIUM;
  const tactics = result.manipulationTactics ?? [];
  const urgent = result.riskLevel === 'HIGH' || result.riskLevel === 'CRITICAL';

  return (
    <div className="space-y-6" aria-live="polite">
      {result.notice && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-yellow-300" aria-hidden="true" />
          <span>{result.notice}</span>
        </div>
      )}

      {/* Verdict */}
      <section className={`card animate-fade-up relative overflow-hidden p-6 sm:p-8 ring-1 ${style.ring}`}>
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-20 blur-3xl"
          style={{ background: style.color }}
          aria-hidden="true"
        />
        <div className="relative grid items-center gap-8 md:grid-cols-[220px_1fr]">
          <RiskGauge score={result.riskScore} level={result.riskLevel} />
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <EngineBadge result={result} />
              {result.redactions > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink-900 px-3 py-1 text-xs font-medium text-slate-300">
                  <Lock className="h-3.5 w-3.5 text-electric-400" aria-hidden="true" />
                  {result.redactions} personal {result.redactions === 1 ? 'number' : 'numbers'} masked before analysis
                </span>
              )}
            </div>
            <div>
              <p className={`text-sm font-semibold uppercase tracking-wider ${style.text}`}>{style.label}</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">{style.headline}</h2>
            </div>
            <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
              <div>
                <dt className="text-slate-500">Scam category</dt>
                <dd className="font-semibold text-white">{result.scamCategory}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Tactics detected</dt>
                <dd className="font-semibold text-white">{tactics.length}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Suspicious?</dt>
                <dd className={`font-semibold ${result.isSuspicious ? 'text-red-300' : 'text-emerald-300'}`}>
                  {result.isSuspicious ? 'Yes, be careful' : 'No strong signs'}
                </dd>
              </div>
            </dl>
            <p className="text-base leading-relaxed text-slate-200">{result.summary}</p>
            {result.insufficientContent && (
              <p className="flex items-start gap-2 text-sm text-yellow-200">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                There is not enough text to judge confidently. Paste the full message, including who sent it, for a better check.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Immediate actions come first for scared users */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className={`lg:col-span-3 ${urgent ? 'order-first' : ''}`}>
          <Panel icon={ListChecks} title="What to do right now" tone={urgent ? 'text-red-300' : 'text-emerald-300'}>
            <ol className="space-y-3">
              {result.recommendedActions.map((action, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-slate-200">
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                      urgent ? 'bg-red-500/15 text-red-200' : 'bg-emerald-500/15 text-emerald-200'
                    }`}
                  >
                    {i + 1}
                  </span>
                  {action}
                </li>
              ))}
            </ol>
            {urgent && (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <a
                  href="tel:1930"
                  className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-red-500/20 transition hover:bg-red-400"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" /> Call 1930 helpline
                </a>
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-ink-900 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-electric-500/50"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" /> Report on cybercrime.gov.in
                </a>
              </div>
            )}
          </Panel>
        </div>

        <div className="lg:col-span-2">
          <Panel icon={AlertOctagon} title="Red flags" tone="text-orange-300">
            {result.redFlags.length ? (
              <ul className="flex flex-wrap gap-2">
                {result.redFlags.map((flag, i) => (
                  <li
                    key={i}
                    className="inline-flex items-start gap-1.5 rounded-lg border border-orange-500/25 bg-orange-500/10 px-3 py-1.5 text-sm text-orange-100"
                  >
                    <span aria-hidden="true">⚑</span>
                    {flag}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center gap-2 text-sm text-emerald-200">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> No red flags found in this text.
              </p>
            )}
          </Panel>
        </div>
      </div>

      {/* Psychological manipulation detector */}
      <section aria-labelledby="tactics-title" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="tactics-title" className="flex items-center gap-2 text-xl font-bold text-white">
              <Bot className="h-5 w-5 text-electric-400" aria-hidden="true" />
              How the scammer is trying to manipulate you
            </h2>
            <p className="mt-1 text-sm text-slate-400">Each tactic is backed by the exact words from your message.</p>
          </div>
        </div>
        {tactics.length ? (
          <>
            {/* Evidence is quoted from the PII-masked text the AI saw, so highlight against that. */}
            <HighlightedMessage message={result.analyzedText || message} tactics={tactics} masked={result.redactions > 0} />
            <div className="grid gap-4 md:grid-cols-2">
              {tactics.map((t, i) => (
                <TacticCard key={t.id} tactic={t} number={i + 1} delay={i * 70} />
              ))}
            </div>
          </>
        ) : (
          <div className="card flex items-center gap-3 p-5 text-sm text-slate-300">
            <ShieldQuestion className="h-5 w-5 text-emerald-300" aria-hidden="true" />
            No psychological manipulation tactics were detected in this message.
          </div>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-5 text-sm leading-relaxed text-slate-300">
          <h3 className="mb-2 font-semibold text-white">Reporting advice</h3>
          {result.reportingAdvice}
        </section>
        {result.limitations && (
          <section className="card p-5 text-sm leading-relaxed text-slate-300">
            <h3 className="mb-2 font-semibold text-white">What this analysis cannot confirm</h3>
            {result.limitations}
          </section>
        )}
      </div>

      <Disclaimer />
    </div>
  );
}
