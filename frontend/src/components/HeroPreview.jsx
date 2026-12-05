import { CheckCircle2, Clock, EyeOff, Landmark, Siren } from 'lucide-react';

/** Static illustration of a result card for the landing page. Clearly labelled as an example. */
export default function HeroPreview() {
  return (
    <div className="relative" aria-label="Example of a ScamSathi threat analysis" role="img">
      <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-electric-600/20 blur-3xl" aria-hidden="true" />
      <div className="card relative overflow-hidden p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <span className="rounded-full border border-line bg-ink-950 px-2.5 py-1 font-mono text-[11px] text-slate-400">EXAMPLE RESULT</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-xs font-bold tracking-wider text-red-300">
            <Siren className="h-3.5 w-3.5" aria-hidden="true" /> CRITICAL
          </span>
        </div>

        <div className="flex items-center gap-5">
          <div className="relative grid h-24 w-24 shrink-0 place-items-center rounded-full" style={{ background: 'conic-gradient(#f87171 0 94%, #e7e5e0 94% 100%)' }}>
            <div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-ink-900">
              <span className="text-3xl font-extrabold text-neutral-900">94</span>
            </div>
          </div>
          <div>
            <p className="text-xs text-slate-500">Scam category</p>
            <p className="font-semibold text-neutral-900">Digital Arrest Scam</p>
            <p className="mt-1 text-sm text-slate-400">Fake CBI officer demanding money and secrecy.</p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-ink-950/80 p-4 text-sm leading-7 text-slate-300">
          “I am calling from <mark className="rounded bg-red-500/25 px-0.5 text-neutral-900">CBI cyber crime branch</mark>. You are under
          digital arrest. <mark className="rounded bg-red-500/25 px-0.5 text-neutral-900">Do not tell your family</mark>. Transfer the money{' '}
          <mark className="rounded bg-orange-500/20 px-0.5 text-neutral-900">within 2 hours</mark>.”
        </div>

        <ul className="mt-4 grid gap-2 sm:grid-cols-3">
          {[
            { icon: Landmark, name: 'Authority Impersonation' },
            { icon: EyeOff, name: 'Isolation & Secrecy' },
            { icon: Clock, name: 'Artificial Urgency' },
          ].map(({ icon: Icon, name }) => (
            <li key={name} className="flex items-center gap-2 rounded-lg border border-line bg-ink-900 px-2.5 py-2 text-xs font-medium text-slate-200">
              <Icon className="h-3.5 w-3.5 shrink-0 text-electric-300" aria-hidden="true" />
              {name}
            </li>
          ))}
        </ul>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-3 py-2.5 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
          Hang up. Real police never arrest anyone on a video call. Call 1930 if you have paid.
        </div>
      </div>
    </div>
  );
}
