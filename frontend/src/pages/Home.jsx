import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ClipboardPaste,
  GraduationCap,
  ListChecks,
  Lock,
  MessageSquareText,
  PhoneCall,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
} from 'lucide-react';
import HeroPreview from '../components/HeroPreview.jsx';
import Disclaimer from '../components/Disclaimer.jsx';
import { TACTIC_ICONS } from '../components/TacticCard.jsx';
import { PLAIN_TACTICS } from '../lib/plain.js';

const STEPS = [
  { icon: ClipboardPaste, title: 'Paste', text: 'Copy the strange message and paste it. Or just say it out loud.' },
  { icon: ScanSearch, title: 'Check', text: 'Our AI looks for the tricks scammers use to scare or rush you.' },
  { icon: ListChecks, title: 'What to do', text: 'You get a clear answer and simple steps to stay safe.' },
];

function TrickCard({ id }) {
  const [open, setOpen] = useState(false);
  const info = PLAIN_TACTICS[id];
  const Icon = TACTIC_ICONS[id];
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`focus-ring w-full rounded-2xl border p-5 text-left transition ${
          open ? 'border-electric-500/50 bg-electric-500/10' : 'border-line bg-ink-900/60 hover:border-electric-500/40'
        }`}
      >
        <span className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-electric-500/15">
            <Icon className="h-5 w-5 text-electric-300" aria-hidden="true" />
          </span>
          <span className="flex-1 pt-1.5 text-lg font-semibold leading-snug text-neutral-900">{info.label}</span>
          <ChevronDown className={`mt-2 h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
        {open && (
          <span className="animate-fade-up mt-4 block space-y-3 border-t border-line pt-4">
            <span className="block text-base italic text-slate-300">{info.example}</span>
            <span className="flex items-start gap-2 text-base text-emerald-200">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" /> {info.tip}
            </span>
          </span>
        )}
      </button>
    </li>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero with the two main actions */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute left-1/2 top-0 h-120 w-225 -translate-x-1/2 rounded-full bg-electric-600/15 blur-[120px]" aria-hidden="true" />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-12 text-center sm:px-6 lg:pt-16">
          <p className="animate-fade-up inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-line bg-ink-900/70 px-4 py-1.5 text-sm text-slate-300">
            <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-electric-400" aria-hidden="true" /> Free</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5"><UserCheck className="h-4 w-4 text-electric-400" aria-hidden="true" /> No sign-up</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4 text-electric-400" aria-hidden="true" /> Messages are not saved</span>
          </p>
          <h1 className="animate-fade-up mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-neutral-900 sm:text-5xl lg:text-6xl">
            Don't Let Fear Make <span className="bg-linear-to-r from-electric-300 to-electric-500 bg-clip-text text-transparent">the Decision.</span>
          </h1>
          <p className="animate-fade-up mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-300 sm:text-xl">
            AI-powered protection that exposes scammer manipulation before you lose money or personal information.
          </p>

          <div className="mt-10 grid gap-4 text-left md:grid-cols-2">
            <Link
              to="/analyze"
              className="focus-ring animate-pop-in group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-3xl border border-electric-500/40 bg-linear-to-br from-electric-600/30 to-ink-900 p-7 transition hover:-translate-y-0.5 hover:border-electric-400"
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-neutral-900 shadow-lg shadow-black/10">
                <MessageSquareText className="h-7 w-7 text-white" aria-hidden="true" />
              </span>
              <span className="mt-6 block">
                <span className="block text-2xl font-bold text-neutral-900 sm:text-3xl">Check a message</span>
                <span className="mt-2 block text-lg text-slate-300">Got a strange SMS, WhatsApp or email? Find out in seconds if it's a scam.</span>
              </span>
              <span className="mt-5 inline-flex items-center gap-2 text-lg font-semibold text-electric-300 group-hover:gap-3">
                Check now <ArrowRight className="h-5 w-5 transition-all" aria-hidden="true" />
              </span>
            </Link>

            <Link
              to="/live"
              className="focus-ring animate-pop-in group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-3xl border border-red-500/50 bg-linear-to-br from-red-600/30 to-ink-900 p-7 transition hover:-translate-y-0.5 hover:border-red-400"
              style={{ animationDelay: '80ms' }}
            >
              <span className="absolute right-6 top-6 inline-flex items-center gap-2 rounded-full bg-red-500/20 px-3 py-1 text-sm font-bold text-red-200">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-400" aria-hidden="true" /> URGENT
              </span>
              <span className="animate-soft-pulse grid h-14 w-14 place-items-center rounded-2xl bg-red-500">
                <PhoneCall className="h-7 w-7 text-white" aria-hidden="true" />
              </span>
              <span className="mt-6 block">
                <span className="block text-2xl font-bold text-neutral-900 sm:text-3xl">I'm on a call right now</span>
                <span className="mt-2 block text-lg text-slate-300">Put the call on speaker. We listen and tell you exactly what to say.</span>
              </span>
              <span className="mt-5 inline-flex items-center gap-2 text-lg font-semibold text-red-200 group-hover:gap-3">
                Get help now <ArrowRight className="h-5 w-5 transition-all" aria-hidden="true" />
              </span>
            </Link>
          </div>

          <div className="mt-4 grid gap-4 text-left sm:grid-cols-2">
            <a
              href="#tricks"
              className="focus-ring flex min-h-20 items-center gap-4 rounded-2xl border border-line bg-ink-900/70 p-5 transition hover:border-electric-500/40"
            >
              <BookOpen className="h-7 w-7 shrink-0 text-electric-300" aria-hidden="true" />
              <span>
                <span className="block text-lg font-semibold text-neutral-900">Learn the tricks</span>
                <span className="block text-base text-slate-400">The 9 ways scammers fool people</span>
              </span>
            </a>
            <Link
              to="/learn"
              className="focus-ring flex min-h-20 items-center gap-4 rounded-2xl border border-line bg-ink-900/70 p-5 transition hover:border-electric-500/40"
            >
              <GraduationCap className="h-7 w-7 shrink-0 text-yellow-300" aria-hidden="true" />
              <span className="flex-1">
                <span className="block text-lg font-semibold text-neutral-900">Practice spotting scams</span>
                <span className="block text-base text-slate-400">3 quick games, earn a badge</span>
              </span>
              <Trophy className="h-6 w-6 text-yellow-300" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="how-title">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 id="how-title" className="text-3xl font-bold tracking-tight text-neutral-900">As easy as 1, 2, 3</h2>
            <ol className="mt-8 space-y-6">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-neutral-900 text-lg font-bold text-white">{i + 1}</span>
                  <span>
                    <span className="flex items-center gap-2 text-xl font-semibold text-neutral-900">
                      <Icon className="h-5 w-5 text-electric-300" aria-hidden="true" /> {title}
                    </span>
                    <span className="mt-1 block text-lg text-slate-400">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Link
              to="/analyze"
              className="focus-ring mt-8 inline-flex min-h-12 items-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-lg font-semibold text-white hover:bg-neutral-700"
            >
              Try it now <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
          <div>
            <p className="mb-3 text-center text-sm font-semibold uppercase tracking-wider text-slate-500">What you will see</p>
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* The tricks */}
      <section id="tricks" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-14 sm:px-6" aria-labelledby="tricks-title">
        <h2 id="tricks-title" className="text-3xl font-bold tracking-tight text-neutral-900">The 9 tricks scammers use</h2>
        <p className="mt-2 text-lg text-slate-400">Tap a trick to see an example and how to protect yourself.</p>
        <ul className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {Object.keys(PLAIN_TACTICS).map((id) => (
            <TrickCard key={id} id={id} />
          ))}
        </ul>
      </section>

      {/* Golden rules */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-labelledby="rules-title">
        <div className="card p-7 sm:p-9">
          <h2 id="rules-title" className="text-2xl font-bold text-neutral-900">3 golden rules</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              'Never share an OTP, PIN or password with anyone.',
              'Police and banks never ask for money or secrecy on a call.',
              'When in doubt, hang up and call the official number yourself.',
            ].map((rule) => (
              <li key={rule} className="flex items-start gap-3 text-lg text-slate-200">
                <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-emerald-300" aria-hidden="true" /> {rule}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6">
          <Disclaimer />
        </div>
      </section>
    </>
  );
}
