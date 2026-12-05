import { ExternalLink, Lock, Phone } from 'lucide-react';
import Logo from './Logo.jsx';
import Disclaimer from './Disclaimer.jsx';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line/70 bg-ink-950">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <Logo size="sm" />
          <p className="text-sm leading-relaxed text-slate-400">
            Your companion (sathi) against scams. ScamSathi explains how a message is trying to manipulate you, so fear never makes the decision.
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-neutral-900">If you have been scammed</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <a href="tel:1930" className="focus-ring inline-flex items-center gap-2 rounded hover:text-neutral-900">
                <Phone className="h-4 w-4 text-red-300" aria-hidden="true" /> Call 1930 (National Cyber Crime Helpline)
              </a>
            </li>
            <li>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="focus-ring inline-flex items-center gap-2 rounded hover:text-neutral-900"
              >
                <ExternalLink className="h-4 w-4 text-electric-400" aria-hidden="true" /> Report at cybercrime.gov.in
              </a>
            </li>
            <li>Call your bank on the number printed on your card.</li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
            <Lock className="h-4 w-4 text-electric-400" aria-hidden="true" /> Privacy
          </h3>
          <p className="text-sm leading-relaxed text-slate-400">
            Messages are not saved to any database. Phone, card, Aadhaar, account numbers and codes are masked before the text is sent for AI analysis.
          </p>
        </div>
      </div>
      <div className="border-t border-line/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Disclaimer compact />
          <span>Built for PromptWars × Quad Bengaluru · Fraud Shield</span>
        </div>
      </div>
    </footer>
  );
}
