import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="font-mono text-sm text-electric-400">404</p>
      <h1 className="mt-2 text-3xl font-bold text-neutral-900">This page does not exist</h1>
      <p className="mt-3 text-slate-400">The link may be broken. Let's get you back to safety.</p>
      <Link
        to="/"
        className="focus-ring mt-8 inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 font-semibold text-white hover:bg-neutral-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to home
      </Link>
    </div>
  );
}
