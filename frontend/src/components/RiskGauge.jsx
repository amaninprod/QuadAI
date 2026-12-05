import { useEffect, useState } from 'react';
import { RISK_STYLES } from '../lib/risk.js';

/** Circular 0-100 risk meter. The number and level label are always shown as text too. */
export default function RiskGauge({ score, level, size = 200 }) {
  const style = RISK_STYLES[level] ?? RISK_STYLES.MEDIUM;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(id);
  }, [score]);

  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const arc = 0.75; // 270° gauge
  const track = circumference * arc;
  const filled = track * (Math.max(0, Math.min(100, shown)) / 100);
  const Icon = style.icon;

  return (
    <div
      className="relative mx-auto"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Risk score ${score} out of 100, ${style.label}`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[135deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(30 42 82)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${track} ${circumference}`}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={style.color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference}`}
          style={{ transition: 'stroke-dasharray 900ms cubic-bezier(.2,.8,.2,1)', filter: `drop-shadow(0 0 10px ${style.color}55)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <Icon className={`mb-1 h-6 w-6 ${style.text}`} aria-hidden="true" />
        <span className="text-5xl font-extrabold tabular-nums tracking-tight text-white">{score}</span>
        <span className="text-xs font-medium text-slate-400">out of 100</span>
      </div>
      <span
        className={`absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold tracking-wider ${style.bg} ${style.border} ${style.text}`}
      >
        {level}
      </span>
    </div>
  );
}
