import { Info } from 'lucide-react';

const TEXT =
  'AI analysis is an indicator, not a guarantee of fraud or safety. ScamSathi analyses only the text you paste or the speech it hears through your microphone on speakerphone. It cannot verify who is calling, read phone calls directly or block transactions.';

export default function Disclaimer({ compact = false }) {
  if (compact) return <p className="max-w-2xl">{TEXT}</p>;
  return (
    <p className="flex items-start gap-2 rounded-xl border border-line bg-ink-900/60 px-4 py-3 text-xs leading-relaxed text-slate-400">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-400" aria-hidden="true" />
      <span>{TEXT}</span>
    </p>
  );
}
