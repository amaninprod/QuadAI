import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  Brain,
  Lock,
  Mic,
  Phone,
  Quote,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  CheckCircle2,
} from 'lucide-react';
import HeroPreview from '../components/HeroPreview.jsx';
import Disclaimer from '../components/Disclaimer.jsx';
import { TACTIC_ICONS } from '../components/TacticCard.jsx';

const STEPS = [
  {
    icon: ScanSearch,
    title: 'Detect manipulation',
    text: 'Paste any SMS, WhatsApp message, email or call transcript. AI reads it for the nine pressure tactics scammers rely on.',
  },
  {
    icon: Brain,
    title: 'Understand the threat',
    text: 'See the exact sentences used against you, which tactic each one is, and why scammers use it, in plain English.',
  },
  {
    icon: ShieldCheck,
    title: "Take action before it's too late",
    text: 'Get clear next steps: what not to do, how to verify, and when to call the 1930 cyber crime helpline.',
  },
];

const TACTICS = [
  ['authority_impersonation', 'Authority Impersonation', 'Fake police, CBI, RBI or bank officials'],
  ['fear_induction', 'Fear Induction', 'Threats of arrest, fines or blocked accounts'],
  ['artificial_urgency', 'Artificial Urgency', '"Within 2 hours", "today itself"'],
  ['isolation_secrecy', 'Isolation & Secrecy', '"Don\'t tell your family", "stay on the call"'],
  ['trust_exploitation', 'Trust Exploitation', 'Posing as family, employers or brands'],
  ['financial_pressure', 'Financial Pressure', 'Fees, fines, deposits, "verification" transfers'],
  ['emotional_manipulation', 'Emotional Manipulation', 'Guilt, shame, panic or sympathy'],
  ['credential_harvesting', 'OTP & Credential Harvesting', 'OTPs, PINs, KYC, remote-access apps'],
  ['reward_greed', 'Reward & Greed Exploitation', 'Prizes, easy jobs, guaranteed returns'],
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-electric-600/15 blur-[120px]"
          aria-hidden="true"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-electric-500/30 bg-electric-500/10 px-3 py-1 text-xs font-semibold text-electric-300">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" /> AI Fraud Shield · Exposes the scammer's hook
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Don't Let Fear Make <span className="bg-gradient-to-r from-electric-300 to-electric-500 bg-clip-text text-transparent">the Decision.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              AI-powered protection that exposes scammer manipulation before you lose money or personal information.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/analyze"
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-electric-500 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-electric-600/30 transition hover:bg-electric-400"
              >
                Analyze a Suspicious Message <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/learn"
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-ink-900/70 px-6 py-3.5 text-base font-semibold text-slate-100 transition hover:border-electric-500/50"
              >
                <BookOpenCheck className="h-4 w-4" aria-hidden="true" /> Learn to Spot Scams
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2"><Quote className="h-4 w-4 text-electric-400" aria-hidden="true" /> Quotes the exact words</li>
              <li className="flex items-center gap-2"><Lock className="h-4 w-4 text-electric-400" aria-hidden="true" /> Masks your personal numbers</li>
              <li className="flex items-center gap-2"><Brain className="h-4 w-4 text-electric-400" aria-hidden="true" /> Explains in simple English</li>
            </ul>
          </div>
          <div className="animate-fade-up" style={{ animationDelay: '120ms' }}>
            <HeroPreview />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="how-title">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-electric-400">How ScamSathi protects you</p>
          <h2 id="how-title" className="mt-2 text-3xl font-bold tracking-tight text-white">From panic to a clear plan in seconds</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <article key={title} className="card p-6">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-electric-500/25 bg-electric-500/10">
                  <Icon className="h-5 w-5 text-electric-300" aria-hidden="true" />
                </span>
                <span className="font-mono text-xs text-slate-600">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Live call shield */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="live-title">
        <div className="card relative grid items-center gap-8 overflow-hidden p-8 ring-1 ring-electric-500/30 md:grid-cols-[1.4fr_1fr] sm:p-10">
          <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-electric-500/20 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-200">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" aria-hidden="true" /> NEW · Live Call Shield
            </span>
            <h2 id="live-title" className="mt-4 text-3xl font-bold tracking-tight text-white">On a scary call right now? Let AI be your voice.</h2>
            <p className="mt-3 leading-relaxed text-slate-400">
              Put the call on speaker. ScamSathi listens to both sides, flags fake police, threats and OTP requests as they happen, and tells you exactly
              what to say. One tap and the AI says it for you, then helps you end the call safely.
            </p>
          </div>
          <div className="relative flex flex-col gap-3">
            <Link
              to="/live"
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-electric-500 px-6 py-3.5 font-semibold text-white shadow-lg shadow-electric-600/30 transition hover:bg-electric-400"
            >
              <Mic className="h-5 w-5" aria-hidden="true" /> Open Live Call Shield
            </Link>
            <p className="text-center text-xs text-slate-500">Includes a scripted demo call to try it instantly.</p>
          </div>
        </div>
      </section>

      {/* Differentiator */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="diff-title">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-electric-400">Why it's different</p>
            <h2 id="diff-title" className="mt-2 text-3xl font-bold tracking-tight text-white">
              Other filters just say "spam". ScamSathi shows you <em className="not-italic text-electric-300">how</em> you are being played.
            </h2>
            <p className="mt-4 leading-relaxed text-slate-400">
              Scams work by switching off careful thinking with fear, urgency and authority. When you can see the trick, it loses its power.
              Every tactic ScamSathi reports is backed by a quote from your own message, never made up.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="card p-5 opacity-80">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-400">
                <XCircle className="h-4 w-4" aria-hidden="true" /> Typical scam filter
              </p>
              <div className="rounded-xl border border-line bg-ink-950 p-4 text-center">
                <p className="text-2xl font-bold text-slate-300">⚠ Spam</p>
                <p className="mt-1 text-xs text-slate-500">No explanation. No next steps.</p>
              </div>
            </div>
            <div className="card p-5 ring-1 ring-electric-500/30">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-electric-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> ScamSathi
              </p>
              <ul className="space-y-2 text-sm text-slate-200">
                <li>✓ Is it suspicious? Risk 0–100</li>
                <li>✓ Which tactics are used</li>
                <li>✓ The exact sentences</li>
                <li>✓ Why scammers use them</li>
                <li>✓ What to do right now</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Tactics */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="tactics-home-title">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-electric-400">Psychological manipulation detector</p>
          <h2 id="tactics-home-title" className="mt-2 text-3xl font-bold tracking-tight text-white">The 9 tactics we expose</h2>
        </div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TACTICS.map(([id, name, hint]) => {
            const Icon = TACTIC_ICONS[id];
            return (
              <div key={id} className="flex items-start gap-3 rounded-xl border border-line bg-ink-900/50 p-4 transition hover:border-electric-500/40">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-electric-400" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-100">{name}</p>
                  <p className="text-sm text-slate-400">{hint}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="card relative overflow-hidden p-8 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-electric-500/20 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Got a message that feels wrong?</h2>
              <p className="mt-2 text-slate-400">Check it before you reply, pay or share anything.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to="/analyze"
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-electric-500 px-5 py-3 font-semibold text-white transition hover:bg-electric-400"
              >
                Check a message <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="tel:1930"
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 font-semibold text-red-200 transition hover:bg-red-500/20"
              >
                <Phone className="h-4 w-4" aria-hidden="true" /> Already paid? Call 1930
              </a>
            </div>
          </div>
        </div>
        <div className="mt-6">
          <Disclaimer />
        </div>
      </section>
    </>
  );
}
