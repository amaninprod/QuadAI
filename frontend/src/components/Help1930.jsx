import { Phone } from 'lucide-react';

/** Always-visible emergency button: one tap to the National Cyber Crime Helpline. */
export default function Help1930() {
  return (
    <a
      href="tel:1930"
      className="focus-ring fixed bottom-4 right-4 z-50 inline-flex min-h-12 items-center gap-2 rounded-full bg-red-500 px-5 py-3 text-base font-bold text-white shadow-xl shadow-red-900/40 transition hover:bg-red-400 sm:bottom-6 sm:right-6"
      aria-label="Lost money? Call the 1930 cyber crime helpline"
    >
      <Phone className="h-5 w-5" aria-hidden="true" />
      <span>
        <span className="hidden sm:inline">Lost money? </span>Call 1930
      </span>
    </a>
  );
}
