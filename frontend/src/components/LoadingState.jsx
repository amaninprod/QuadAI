import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

const STEPS = [
  'Masking personal numbers before analysis',
  'Reading the message for manipulation tactics',
  'Checking every quote against your message',
  'Preparing simple safety steps',
];

export default function LoadingState() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1600);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="card p-6 sm:p-8" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
        <div className="relative grid h-24 w-24 shrink-0 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-electric-500/10" />
          <span className="absolute inset-2 rounded-full border border-electric-500/30" />
          <Loader2 className="h-9 w-9 animate-spin text-electric-400" aria-hidden="true" />
        </div>
        <div className="w-full space-y-3">
          <p className="text-lg font-semibold text-neutral-900">Analysing the message…</p>
          <ol className="space-y-2">
            {STEPS.map((label, i) => (
              <li key={label} className={`flex items-center gap-3 text-sm ${i <= step ? 'text-slate-200' : 'text-slate-600'}`}>
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full border ${
                    i < step ? 'border-emerald-500/40 bg-emerald-500/15' : i === step ? 'border-electric-500/50' : 'border-line'
                  }`}
                >
                  {i < step ? (
                    <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                  ) : i === step ? (
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-electric-400" />
                  ) : null}
                </span>
                {label}
              </li>
            ))}
          </ol>
          <div className="space-y-2 pt-2" aria-hidden="true">
            <div className="h-3 w-3/4 animate-pulse rounded bg-ink-700" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-ink-700" />
          </div>
        </div>
      </div>
    </div>
  );
}
