import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ClipboardPaste, Eraser, Lock, Mic, ScanSearch, Square } from 'lucide-react';
import StepIndicator from '../components/StepIndicator.jsx';
import LoadingState from '../components/LoadingState.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import ResultDashboard from '../components/ResultDashboard.jsx';
import { api, friendlyError } from '../lib/api.js';
import { CATEGORY_HINTS, CHANNELS } from '../lib/risk.js';
import { useSpeechRecognition } from '../lib/speech.js';

const DEFAULT_MAX = 5000;
const MIN_CHARS = 8;

const SHORT_TITLES = {
  'cbi-digital-arrest': '👮 Fake police call',
  'bank-kyc-otp': '🏦 Bank KYC / OTP',
  'courier-customs': '📦 Parcel delivery',
  'wfh-job': '💼 Work-from-home job',
  investment: '📈 Investment offer',
  'genuine-otp': '✅ Real bank OTP',
};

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
  const topRef = useRef(null);

  const voice = useSpeechRecognition({
    lang: 'en-IN',
    onFinal: (text) => setMessage((prev) => (prev ? `${prev.trimEnd()} ${text}` : text)),
  });

  const maxChars = health?.maxMessageChars || DEFAULT_MAX;
  const trimmed = message.trim();
  const tooLong = message.length > maxChars;
  const loading = status === 'loading';
  const step = status === 'done' ? 2 : loading ? 1 : 0;

  useEffect(() => {
    api.samples().then(setSamples);
  }, []);

  useEffect(() => {
    if (status === 'loading' || status === 'done') {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [status]);

  function pickSample(sample) {
    voice.stop();
    setMessage(sample.message);
    setChannel(sample.channel || 'auto');
    setCategory(CATEGORY_HINTS[0]);
    setActiveSample(sample.id);
    setError('');
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setMessage(text);
        setActiveSample(null);
        setError('');
      } else {
        setError('Your clipboard is empty. Copy the message first, then tap Paste.');
      }
    } catch {
      setError('We could not read your clipboard. Tap inside the box and paste (long-press, then Paste).');
      textareaRef.current?.focus();
    }
  }

  async function analyze(event) {
    event?.preventDefault();
    if (loading) return;
    voice.stop();
    if (!trimmed) {
      setError('Please paste a message first, or tap one of the examples above.');
      textareaRef.current?.focus();
      return;
    }
    if (trimmed.length < MIN_CHARS) {
      setError('That message is too short. Please paste the full message.');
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

  function checkAnother() {
    voice.stop();
    setMessage('');
    setActiveSample(null);
    setResult(null);
    setStatus('idle');
    setError('');
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 400);
  }

  return (
    <div ref={topRef} className="mx-auto max-w-4xl scroll-mt-20 px-4 pb-10 pt-10 sm:px-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">Check a message</h1>
        <p className="mt-2 text-lg text-slate-300">Paste the message you got. We will tell you if it is a scam and what to do.</p>
      </header>

      <div className="mt-7">
        <StepIndicator current={step} />
      </div>

      <form onSubmit={analyze} className="card mt-7 space-y-5 p-5 sm:p-7" noValidate>
        {samples.length > 0 && (
          <div>
            <p className="mb-3 text-base font-medium text-slate-300">No message handy? Tap an example:</p>
            <div className="flex flex-wrap gap-2">
              {samples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={loading}
                  onClick={() => pickSample(s)}
                  aria-pressed={activeSample === s.id}
                  className={`focus-ring min-h-11 rounded-full border px-4 py-2 text-base font-medium transition disabled:opacity-50 ${
                    activeSample === s.id
                      ? 'border-electric-400 bg-electric-500/20 text-neutral-900'
                      : 'border-line bg-ink-900/70 text-slate-200 hover:border-electric-500/50'
                  }`}
                >
                  {SHORT_TITLES[s.id] ?? s.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="message" className="mb-2 block text-lg font-semibold text-neutral-900">
            The message
          </label>
          <div className={`rounded-2xl border bg-ink-950/80 transition focus-within:border-electric-500/70 ${voice.listening ? 'border-red-400/60' : 'border-line'}`}>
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
              rows={7}
              placeholder="Paste the SMS, WhatsApp message or email here…"
              aria-invalid={tooLong}
              aria-describedby="message-help"
              className="w-full resize-y rounded-t-2xl bg-transparent p-4 text-lg leading-relaxed text-slate-100 outline-none placeholder:text-slate-500"
            />
            {voice.interim && <p className="px-4 pb-2 text-base italic text-slate-400">{voice.interim}…</p>}
            <div className="flex flex-wrap items-center gap-2 border-t border-line p-3">
              <button
                type="button"
                onClick={pasteFromClipboard}
                disabled={loading}
                className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-ink-900 px-4 text-base font-semibold text-slate-100 hover:border-electric-500/50"
              >
                <ClipboardPaste className="h-5 w-5 text-electric-300" aria-hidden="true" /> Paste
              </button>
              {voice.supported && (
                <button
                  type="button"
                  onClick={() => (voice.listening ? voice.stop() : voice.start())}
                  disabled={loading}
                  aria-pressed={voice.listening}
                  className={`focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-base font-semibold transition ${
                    voice.listening ? 'animate-soft-pulse bg-red-500 text-white' : 'border border-line bg-ink-900 text-slate-100 hover:border-electric-500/50'
                  }`}
                >
                  {voice.listening ? <Square className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5 text-electric-300" aria-hidden="true" />}
                  {voice.listening ? 'Stop' : 'Speak'}
                </button>
              )}
              {message && (
                <button
                  type="button"
                  onClick={checkAnother}
                  disabled={loading}
                  className="focus-ring inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-base font-medium text-slate-400 hover:text-neutral-900"
                >
                  <Eraser className="h-5 w-5" aria-hidden="true" /> Clear
                </button>
              )}
              <span className={`ml-auto text-sm tabular-nums ${tooLong ? 'font-semibold text-red-300' : 'text-slate-500'}`}>
                {message.length.toLocaleString()} / {maxChars.toLocaleString()}
              </span>
            </div>
          </div>
          <p id="message-help" className="mt-2 flex items-center gap-2 text-base text-slate-400">
            <Lock className="h-4 w-4 shrink-0 text-electric-400" aria-hidden="true" />
            We hide phone, card and Aadhaar numbers before checking. Nothing is saved.
          </p>
          {voice.error && <p className="mt-2 text-base text-amber-200">{voice.error}</p>}
        </div>

        <details className="group rounded-2xl border border-line bg-ink-900/40 px-4">
          <summary className="focus-ring flex min-h-12 cursor-pointer list-none items-center justify-between rounded-lg text-base font-medium text-slate-300">
            More options (optional)
            <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-5 pb-4 pt-2 md:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-base text-slate-300">Where did you get it?</legend>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((c) => (
                  <label
                    key={c.id}
                    className={`min-h-11 cursor-pointer rounded-xl border px-3.5 py-2 text-base font-medium transition focus-within:outline-2 focus-within:outline-electric-400 ${
                      channel === c.id ? 'border-electric-500/60 bg-electric-500/15 text-neutral-900' : 'border-line bg-ink-900/60 text-slate-300 hover:text-neutral-900'
                    }`}
                  >
                    <input type="radio" name="channel" value={c.id} checked={channel === c.id} onChange={() => setChannel(c.id)} className="sr-only" />
                    {c.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="category" className="mb-2 block text-base text-slate-300">
                What kind of scam do you think it is?
              </label>
              <select
                id="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="focus-ring min-h-12 w-full rounded-xl border border-line bg-ink-900 px-3 text-base text-slate-200"
              >
                {CATEGORY_HINTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </details>

        <ErrorBanner message={error} />

        <button
          type="submit"
          disabled={loading}
          className="focus-ring inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-neutral-900 px-7 text-xl font-bold text-white shadow-lg shadow-black/10 transition hover:bg-neutral-700 disabled:cursor-wait disabled:opacity-70"
        >
          <ScanSearch className="h-6 w-6" aria-hidden="true" />
          {loading ? 'Checking…' : 'Check this message'}
        </button>
      </form>

      <section ref={resultsRef} className="scroll-mt-24 pt-10" aria-label="Result">
        {loading && <LoadingState />}
        {status === 'done' && result && <ResultDashboard result={result} message={analyzedMessage} onCheckAnother={checkAnother} />}
        {status === 'error' && !result && <ErrorBanner message={error} onRetry={() => analyze()} />}
      </section>
    </div>
  );
}
