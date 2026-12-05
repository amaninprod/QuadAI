import { useMemo } from 'react';
import { ScanText } from 'lucide-react';
import { buildSegments } from '../lib/highlight.js';
import { SEVERITY_STYLES } from '../lib/risk.js';

/** Shows the user's own message with each piece of manipulation evidence highlighted and numbered. */
export default function HighlightedMessage({ message, tactics, masked = false }) {
  const segments = useMemo(() => buildSegments(message, tactics), [message, tactics]);
  const found = segments.filter((s) => s.tactic).length;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="highlight-title">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 id="highlight-title" className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
          <ScanText className="h-4 w-4 text-electric-400" aria-hidden="true" />
          Where the manipulation is hiding
        </h3>
        <span className="text-xs text-slate-400">
          {found > 0 ? `${found} highlighted ${found === 1 ? 'phrase' : 'phrases'}` : 'No phrases to highlight'}
        </span>
      </div>
      {masked && (
        <p className="mb-3 text-xs text-slate-500">Personal numbers are shown masked, exactly as the AI saw them.</p>
      )}
      <p className="max-h-80 overflow-y-auto whitespace-pre-wrap wrap-break-word rounded-xl bg-ink-950/70 p-4 text-lg leading-9 text-slate-200">
        {segments.map((seg, i) =>
          seg.tactic ? (
            <a
              key={i}
              href={`#tactic-${seg.index + 1}`}
              className={`focus-ring rounded px-0.5 text-neutral-900 underline decoration-2 underline-offset-4 ${
                (SEVERITY_STYLES[seg.tactic.severity] ?? SEVERITY_STYLES.MEDIUM).mark
              }`}
              title={seg.tactic.name}
            >
              {seg.text}
              <sup className="ml-0.5 rounded bg-neutral-900 px-1 font-mono text-[10px] font-bold text-white no-underline">
                {seg.index + 1}
              </sup>
            </a>
          ) : (
            <span key={i}>{seg.text}</span>
          ),
        )}
      </p>
    </section>
  );
}
