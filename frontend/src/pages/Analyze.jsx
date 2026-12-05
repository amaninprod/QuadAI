import { useEffect, useRef, useState } from 'react';
import { Eraser, ScanSearch, ShieldCheck } from 'lucide-react';
import SamplePicker from '../components/SamplePicker.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import ResultDashboard from '../components/ResultDashboard.jsx';
import { api, friendlyError } from '../lib/api.js';
import { CATEGORY_HINTS, CHANNELS } from '../lib/risk.js';

const DEFAULT_MAX = 5000;
const MIN_CHARS = 8;

export default function Analyze({ health }) {
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState('auto');
  const [category, setCategory] = useState(CATEGORY_HINTS[0]);
  const [samples, setSamples] = useState([]);
  const [activeSample, setActiveSample] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [analyzedMessage, setAnalyzedMessage] = useState('');
  const [error, setError] = useState('');
  const resultsRef = useRef(null);
  const textareaRef = useRef(null);

  const maxChars = health?.maxMessageChars || DEFAULT_MAX;
  const trimmed = message.trim();
  const tooLong = message.length > maxChars;
  const loading = status === 'loading';

  useEffect(() => {
    api.samples().then(setSamples);
  }, []);

  useEffect(() => {
    if (status === 'loading' || status === 'done') {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [status]);

  function pickSample(sample) {
    setMessage(sample.message);
    setChannel(sample.channel || 'auto');
    setCategory(CATEGORY_HINTS[0]);
    setActiveSample(sample.id);
    setError('');
    textareaRef.current?.focus();
  }

  async function analyze(event) {
    event?.preventDefault();
    if (loading) return;
    if (!trimmed) {
      setError('Please paste a message first. You can also click one of the samples below.');
      return;
    }
    if (trimmed.length < MIN_CHARS) {
      setError('That message is too short to analyse. Please paste the full text.');
      return;
    }
    if (tooLong) {
      setError(`That message is too long. Please paste at most ${maxChars.toLocaleString()} characters.`);
      return;
    }
    setError('');
    setStatus('loading');
    try {
      const data = await api.analyze({
        message: trimmed,
        channel,
        categoryHint: category === CATEGORY_HINTS[0] ? null : category,
      });
      setAnalyzedMessage(trimmed);
      setResult(data);
      setStatus('done');
    } catch (err) {
      setError(friendlyError(err));
      setStatus('error');
    }
  }

  function clearAll() {
    setMessage('');
    setActiveSample(null);
    setResult(null);
    setStatus('idle');
    setError('');
    textareaRef.current?.focus();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-12 sm:px-6">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold text-electric-400">AI Scam Analyzer</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Is someone trying to manipulate you?</h1>
        <p className="mt-3 text-slate-400">
          Paste the suspicious SMS, WhatsApp message, email or what the caller said. ScamSathi shows the tactics being used and what to do next.
        </p>
      </header>

      <form onSubmit={analyze} className="card mt-8 space-y-6 p-5 sm:p-7" noValidate>
        <div className="grid gap-5 md:grid-cols-[1fr_280px]">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-slate-300">Where did you get it?</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup">
              {CHANNELS.map((c) => (
                <label
                  key={c.id}
                  className={`focus-within:outline-2 focus-within:outline-electric-400 cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                    channel === c.id
                      ? 'border-electric-500/60 bg-electric-500/15 text-white'
                      : 'border-line bg-ink-900/60 text-slate-400 hover:text-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="channel"
                    value={c.id}
                    checked={channel === c.id}
                    onChange={() => setChannel(c.id)}
                    className="sr-only"
                  />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="category" className="mb-2 block text-sm font-medium text-slate-300">
              Scam type (optional)
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="focus-ring w-full rounded-lg border border-line bg-ink-900 px-3 py-2 text-sm text-slate-200"
            >
              {CATEGORY_HINTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-end justify-between">
            <label htmlFor="message" className="text-sm font-medium text-slate-300">
              Suspicious message
            </label>
            <span className={`text-xs tabular-nums ${tooLong ? 'font-semibold text-red-300' : 'text-slate-500'}`}>
              {message.length.toLocaleString()} / {maxChars.toLocaleString()}
            </span>
          </div>
          <textarea
            id="message"
            ref={textareaRef}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setActiveSample(null);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') analyze(e);
            }}
            rows={8}
            placeholder={'Example: "Dear customer, your account will be blocked today. Share the OTP sent to your phone to verify your KYC…"'}
            aria-invalid={tooLong}
            aria-describedby="message-help"
            className="focus-ring w-full resize-y rounded-xl border border-line bg-ink-950/80 p-4 text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-electric-500/60"
          />
          <p id="message-help" className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-electric-400" aria-hidden="true" />
            Phone, card, Aadhaar and account numbers are masked before analysis. Nothing is saved.
          </p>
        </div>

        <ErrorBanner message={error} />

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={clearAll}
            disabled={loading || (!message && !result)}
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 transition hover:text-white disabled:opacity-40"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" /> Clear
          </button>
          <button
            type="submit"
            disabled={loading}
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-electric-500 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-electric-600/30 transition hover:bg-electric-400 disabled:cursor-wait disabled:opacity-70"
          >
            <ScanSearch className="h-5 w-5" aria-hidden="true" />
            {loading ? 'Analysing…' : 'Analyze Threat'}
          </button>
        </div>

        <div className="border-t border-line pt-6">
          <SamplePicker samples={samples} activeId={activeSample} onPick={pickSample} disabled={loading} />
        </div>
      </form>

      <section ref={resultsRef} className="scroll-mt-24 pt-10" aria-label="Analysis results">
        {loading && <LoadingState />}
        {status === 'done' && result && <ResultDashboard result={result} message={analyzedMessage} />}
        {status === 'error' && !result && (
          <ErrorBanner message={error} onRetry={() => analyze()} />
        )}
      </section>
    </div>
  );
}
