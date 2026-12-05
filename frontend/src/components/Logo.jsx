/** Scamurai mark: a minimal samurai helmet (kabuto) with a red crest. Inline SVG, no external assets. */
export function ScamuraiMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="#111111" />
      <path d="M15 9 Q32 37 49 9 Q32 27 15 9 Z" fill="#e5484d" />
      <circle cx="32" cy="25.5" r="3.4" fill="#e5484d" />
      <path d="M18 40 A14 14 0 0 1 46 40 Z" fill="#ffffff" />
      <path d="M12 42 H52 L57 53 H7 Z" fill="#ffffff" />
      <rect x="9.5" y="45.6" width="45" height="1.8" fill="#111111" />
      <rect x="8.2" y="49.4" width="47.6" height="1.8" fill="#111111" />
    </svg>
  );
}

export default function Logo({ size = 'md' }) {
  const mark = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const word = size === 'sm' ? 'text-2xl' : 'text-[1.7rem]';
  return (
    <span className="flex items-center gap-2.5">
      <ScamuraiMark className={mark} />
      <span className={`${word} leading-none tracking-tight text-neutral-900`} style={{ fontFamily: 'var(--font-display)' }}>
        Scamurai
      </span>
    </span>
  );
}
