import { Briefcase, Landmark, MessageSquareText, Package, ShieldCheck, TrendingUp, Siren } from 'lucide-react';
import { CHANNEL_LABELS } from '../lib/risk.js';

const ICONS = {
  'cbi-digital-arrest': Siren,
  'bank-kyc-otp': Landmark,
  'courier-customs': Package,
  'wfh-job': Briefcase,
  investment: TrendingUp,
  'genuine-otp': ShieldCheck,
};

/** Clickable sample messages: one click fills the analyzer so judges can test instantly. */
export default function SamplePicker({ samples, activeId, onPick, disabled }) {
  if (!samples.length) return null;
  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Try a sample message</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {samples.map((s) => {
          const Icon = ICONS[s.id] ?? MessageSquareText;
          const active = activeId === s.id;
          const safe = s.id === 'genuine-otp';
          return (
            <button
              key={s.id}
              type="button"
              disabled={disabled}
              onClick={() => onPick(s)}
              aria-pressed={active}
              className={`focus-ring group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                active
                  ? 'border-electric-500/60 bg-electric-500/10'
                  : 'border-line bg-ink-900/60 hover:border-electric-500/40 hover:bg-ink-850'
              }`}
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                  safe ? 'bg-emerald-500/10 text-emerald-300' : 'bg-electric-500/10 text-electric-300'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-slate-100">{s.title}</span>
                <span className="block text-xs text-slate-500">{CHANNEL_LABELS[s.channel] ?? 'Message'}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
