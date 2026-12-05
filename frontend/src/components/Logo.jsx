import { ShieldCheck } from 'lucide-react';

export default function Logo({ size = 'md' }) {
  const box = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  return (
    <span className="flex items-center gap-2.5">
      <span className={`grid ${box} place-items-center rounded-lg bg-gradient-to-br from-electric-400 to-electric-600 shadow-lg shadow-electric-600/30`}>
        <ShieldCheck className="h-4.5 w-4.5 text-white" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-tight text-white">
        Scam<span className="text-electric-400">Sathi</span>
      </span>
    </span>
  );
}
