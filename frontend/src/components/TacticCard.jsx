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
  AlertCircle,
} from 'lucide-react';
import { SEVERITY_STYLES } from '../lib/risk.js';
import { PLAIN_TACTICS, STRENGTH_WORDS } from '../lib/plain.js';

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

/** One scam trick found in the message, in plain words, with the scammer's exact sentence. */
export default function TacticCard({ tactic, number, delay = 0 }) {
  const Icon = TACTIC_ICONS[tactic.id] ?? AlertCircle;
  const plain = PLAIN_TACTICS[tactic.id];
  const s = SEVERITY_STYLES[tactic.severity] ?? SEVERITY_STYLES.MEDIUM;
  return (
    <article
      id={`tactic-${number}`}
      className="card animate-fade-up flex scroll-mt-24 flex-col gap-4 p-5 sm:p-6"
      style={{ animationDelay: `${delay}ms` }}
    >
      <header className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-electric-500/15">
          <Icon className="h-6 w-6 text-electric-300" aria-hidden="true" />
        </span>
        <div className="flex-1">
          <h3 className="text-lg font-semibold leading-snug text-neutral-900">
            <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-neutral-900 align-middle text-xs font-bold text-white">{number}</span>
            {plain?.label ?? tactic.name}
          </h3>
          <span className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-semibold ${s.bg} ${s.border} ${s.text}`}>
            {STRENGTH_WORDS[tactic.severity] ?? 'Sign'}
          </span>
        </div>
      </header>

      <blockquote className="rounded-xl border-l-4 border-electric-400 bg-ink-950/70 px-4 py-3 text-lg italic leading-relaxed text-slate-100">
        “{tactic.evidence}”
      </blockquote>

      <p className="text-base leading-relaxed text-slate-300 sm:text-lg">{tactic.explanation}</p>
    </article>
  );
}
