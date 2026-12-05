import { useEffect, useMemo, useState } from 'react';

const COLORS = ['#60a5fa', '#34d399', '#facc15', '#f472b6', '#a78bfa', '#fb923c'];

/** Lightweight CSS confetti burst. Hidden automatically for reduced-motion users via global CSS. */
export default function Confetti({ pieces = 70, duration = 3000 }) {
  const [visible, setVisible] = useState(true);
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        drift: (Math.random() - 0.5) * 240,
        color: COLORS[i % COLORS.length],
        rotate: Math.random() * 360,
      })),
    [pieces],
  );

  useEffect(() => {
    const id = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(id);
  }, [duration]);

  if (!visible) return null;
  return (
    <div aria-hidden="true" className="motion-reduce:hidden">
      {items.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}vw`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            transform: `rotate(${p.rotate}deg)`,
            '--drift': `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
