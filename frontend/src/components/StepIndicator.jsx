import { Check } from 'lucide-react';

const STEPS = ['Paste', 'Check', 'What to do'];

/** Paste -> Check -> What to do. `current` is 0, 1 or 2. */
export default function StepIndicator({ current }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3" aria-label="Progress">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 sm:gap-3" aria-current={active ? 'step' : undefined}>
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-base font-bold transition-all duration-300 ${
                done ? 'bg-emerald-500 text-white' : active ? 'scale-110 bg-neutral-900 text-white ring-4 ring-electric-500/25' : 'bg-ink-700 text-slate-400'
              }`}
            >
              {done ? <Check className="h-5 w-5" aria-hidden="true" /> : i + 1}
            </span>
            <span className={`text-base font-semibold sm:text-lg ${active ? 'text-neutral-900' : done ? 'text-emerald-200' : 'text-slate-500'}`}>{label}</span>
            {i < STEPS.length - 1 && <span className={`hidden h-0.5 flex-1 rounded sm:block ${done ? 'bg-emerald-500' : 'bg-ink-700'}`} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
