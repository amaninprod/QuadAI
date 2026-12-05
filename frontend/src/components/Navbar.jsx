import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Phone, X } from 'lucide-react';
import Logo from './Logo.jsx';

const LINKS = [
  { to: '/analyze', label: 'Analyze a message' },
  { to: '/live', label: 'Live call shield' },
  { to: '/learn', label: 'Learn to spot scams' },
];

function StatusPill({ health }) {
  if (!health) return null;
  const live = health.aiEnabled;
  const offline = health.status === 'offline';
  const label = offline ? 'Server offline' : live ? 'Live AI' : 'Demo mode';
  const dot = offline ? 'bg-slate-500' : live ? 'bg-emerald-400' : 'bg-yellow-400';
  return (
    <span
      className="hidden items-center gap-2 rounded-full border border-line bg-ink-900 px-3 py-1 text-xs font-medium text-slate-300 lg:inline-flex"
      title={live ? `Analysis powered by ${health.model}` : 'No AI key configured: results come from built-in rules'}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {label}
    </span>
  );
}

export default function Navbar({ health }) {
  const [open, setOpen] = useState(false);
  const linkClass = ({ isActive }) =>
    `focus-ring rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'text-white bg-white/5' : 'text-slate-400 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink-950/80 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Link to="/" className="focus-ring rounded-lg" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <StatusPill health={health} />
          <a
            href="tel:1930"
            className="focus-ring inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-sm font-semibold text-red-200 transition hover:bg-red-500/20"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Helpline 1930
          </a>
        </div>

        <button
          type="button"
          className="focus-ring rounded-lg p-2 text-slate-300 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-line px-4 pb-4 md:hidden">
          <div className="flex flex-col gap-1 pt-3">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass} onClick={() => setOpen(false)}>
                {l.label}
              </NavLink>
            ))}
            <a href="tel:1930" className="mt-2 inline-flex items-center gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-200">
              <Phone className="h-4 w-4" aria-hidden="true" /> Cyber Crime Helpline 1930
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
