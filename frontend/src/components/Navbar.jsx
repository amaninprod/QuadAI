import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FileSearch, GraduationCap, Menu, MessageSquareText, PhoneCall, Wand2, X } from 'lucide-react';
import Logo from './Logo.jsx';

const LINKS = [
  { to: '/analyze', label: 'Check a message', icon: MessageSquareText },
  { to: '/live', label: 'On a call now', icon: PhoneCall, urgent: true },
  { to: '/scambait', label: 'ScamBait', icon: Wand2 },
  { to: '/intel', label: 'Intel report', icon: FileSearch },
  { to: '/learn', label: 'Practice', icon: GraduationCap },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const linkClass = ({ isActive }) =>
    `focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-[15px] font-semibold transition-colors ${
      isActive ? 'bg-black/[0.06] text-neutral-900' : 'text-slate-300 hover:bg-black/5 hover:text-neutral-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink-950/85 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Link to="/" className="focus-ring rounded-lg" onClick={() => setOpen(false)}>
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map(({ to, label, icon: Icon, urgent }) => (
            <NavLink key={to} to={to} className={linkClass}>
              <Icon className={`h-4 w-4 ${urgent ? 'text-red-300' : 'text-electric-300'}`} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </div>

        <button
          type="button"
          className="focus-ring grid h-12 w-12 place-items-center rounded-xl text-slate-200 md:hidden"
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
            {LINKS.map(({ to, label, icon: Icon, urgent }) => (
              <NavLink key={to} to={to} className={linkClass} onClick={() => setOpen(false)}>
                <Icon className={`h-5 w-5 ${urgent ? 'text-red-300' : 'text-electric-300'}`} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
