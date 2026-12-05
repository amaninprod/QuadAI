import { useEffect, useState } from 'react';

const BANDS = [
  { label: 'Safe', from: 0, to: 30, color: 'bg-emerald-500' },
  { label: 'Careful', from: 30, to: 60, color: 'bg-amber-400' },
  { label: 'Scam likely', from: 60, to: 80, color: 'bg-orange-500' },
  { label: 'Scam', from: 80, to: 100, color: 'bg-red-500' },
];

/** Horizontal, animated 0-100 risk meter with plain-word bands. */
export default function RiskMeter({ score }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(Math.max(0, Math.min(100, score))));
    return () => cancelAnimationFrame(id);
  }, [score]);

  return (
    <div role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={`Risk ${score} out of 100`}>
      <div className="relative pt-9">
        <div
          className="absolute top-0 -translate-x-1/2 transition-[left] duration-1000 ease-out"
          style={{ left: `${shown}%` }}
        >
          <span className="block rounded-lg bg-neutral-900 px-2.5 py-1 text-sm font-extrabold tabular-nums text-white shadow-lg">{score}</span>
          <span className="mx-auto block h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-neutral-900" />
        </div>
        <div className="flex h-4 overflow-hidden rounded-full">
          {BANDS.map((b) => (
            <span key={b.label} className={`${b.color} ${shown >= b.from ? 'opacity-100' : 'opacity-30'} transition-opacity duration-700`} style={{ width: `${b.to - b.from}%` }} />
          ))}
        </div>
      </div>
      <div className="mt-2 flex text-xs font-medium text-slate-400 sm:text-sm">
        {BANDS.map((b) => (
          <span key={b.label} style={{ width: `${b.to - b.from}%` }} className="truncate">
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
