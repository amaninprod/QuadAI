import {
  BadgeAlert,
  Clock,
  EyeOff,
  Gift,
  HeartCrack,
  Handshake,
  IndianRupee,
  KeyRound,
  Landmark,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { SEVERITY_STYLES } from '../lib/risk.js';

export const TACTIC_ICONS = {
  authority_impersonation: Landmark,
  fear_induction: BadgeAlert,
  artificial_urgency: Clock,
  isolation_secrecy: EyeOff,
  trust_exploitation: Handshake,
  financial_pressure: IndianRupee,
  emotional_manipulation: HeartCrack,
  credential_harvesting: KeyRound,
  reward_greed: Gift,
};

function SeverityMeter({ severity }) {
  const s = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.MEDIUM;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${s.bg} ${s.border} ${s.text}`}>
      <span className="flex gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`h-2 w-1 rounded-sm ${n <= s.dots ? 'bg-current' : 'bg-current opacity-25'}`} />
        ))}
      </span>
      {s.label}
    </span>
  );
}

export default function TacticCard({ tactic, number, delay = 0 }) {
  const Icon = TACTIC_ICONS[tactic.id] ?? AlertCircle;
  return (
    <article
      id={`tactic-${number}`}
      className="card animate-fade-up flex flex-col gap-4 p-5 transition-colors hover:border-electric-500/40"
      style={{ animationDelay: `${delay}ms` }}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-electric-500/25 bg-electric-500/10">
            <Icon className="h-5 w-5 text-electric-300" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono text-[11px] font-medium text-slate-500">TACTIC {String(number).padStart(2, '0')}</p>
            <h3 className="text-base font-semibold text-white">{tactic.name}</h3>
          </div>
        </div>
        <SeverityMeter severity={tactic.severity} />
      </header>

      <blockquote className="rounded-xl border-l-2 border-electric-400 bg-ink-950/70 px-4 py-3 text-sm italic leading-relaxed text-slate-200">
        “{tactic.evidence}”
      </blockquote>

      <p className="text-sm leading-relaxed text-slate-300">{tactic.explanation}</p>

      <footer className="mt-auto text-xs">
        {tactic.evidenceVerified ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-300/90">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Quote found word-for-word in your message
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-yellow-300/90">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" /> Paraphrased: not an exact quote from your message
          </span>
        )}
      </footer>
    </article>
  );
}
