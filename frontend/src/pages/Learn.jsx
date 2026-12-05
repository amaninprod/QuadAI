import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  GraduationCap,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Square,
  SquareCheckBig,
  Trophy,
  XCircle,
  Award,
} from 'lucide-react';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Confetti from '../components/Confetti.jsx';
import { api, friendlyError } from '../lib/api.js';
import { TACTIC_ICONS } from '../components/TacticCard.jsx';

function MessageBubble({ scenario }) {
  return (
    <div className="rounded-2xl border border-line bg-ink-950/80 p-4 sm:p-5">
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> {scenario.channel} · {scenario.category}
      </p>
      <div className="max-w-2xl rounded-2xl rounded-tl-sm bg-ink-800 px-5 py-4 text-lg leading-relaxed text-slate-100 shadow-inner">
        {scenario.message}
      </div>
    </div>
  );
}

function OptionRow({ option, checked, result, disabled, onToggle }) {
  const reviewed = Boolean(result);
  let tone = checked ? 'border-electric-500/60 bg-electric-500/10' : 'border-line bg-ink-900/60 hover:border-electric-500/40';
  if (reviewed) tone = result.correct ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-red-500/40 bg-red-500/5';

  const Box = checked ? SquareCheckBig : Square;
  return (
    <li>
      <label className={`flex min-h-14 cursor-pointer gap-3 rounded-2xl border p-4 transition ${tone} ${disabled ? 'cursor-default' : ''}`}>
        <input type="checkbox" className="sr-only" checked={checked} disabled={disabled} onChange={onToggle} />
        <Box className={`mt-0.5 h-6 w-6 shrink-0 ${checked ? 'text-electric-300' : 'text-slate-500'}`} aria-hidden="true" />
        <span className="flex-1">
          <span className="block text-lg font-medium text-slate-100">{option.text}</span>
          {reviewed && (
            <span className="mt-2 block text-base leading-relaxed text-slate-300">
              <span className={`mr-1.5 font-semibold ${result.isRedFlag ? 'text-orange-300' : 'text-emerald-300'}`}>
                {result.isRedFlag ? 'Red flag.' : 'Not a red flag on its own.'}
              </span>
              {result.explanation}
            </span>
          )}
        </span>
        {reviewed &&
          (result.correct ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" aria-label="You got this right" />
          ) : (
            <XCircle className="h-5 w-5 shrink-0 text-red-300" aria-label="You got this wrong" />
          ))}
      </label>
    </li>
  );
}

export default function Learn() {
  const [scenarios, setScenarios] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState({}); // scenarioId -> Set of option ids
  const [results, setResults] = useState({}); // scenarioId -> check response
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoadError('');
    api
      .quiz()
      .then((list) => {
        setScenarios(list);
        if (!list.length) setLoadError('No practice scenarios are available right now.');
      })
      .catch((err) => setLoadError(friendlyError(err)));
  };
  useEffect(load, []);

  const scenario = scenarios[index];
  const chosen = useMemo(() => (scenario && selected[scenario.id]) || new Set(), [scenario, selected]);
  const result = scenario ? results[scenario.id] : null;
  const resultById = useMemo(() => Object.fromEntries((result?.options ?? []).map((o) => [o.id, o])), [result]);

  const completed = Object.keys(results).length;
  const totalScore = Object.values(results).reduce((sum, r) => sum + r.score, 0);
  const totalPossible = Object.values(results).reduce((sum, r) => sum + r.total, 0);
  const allDone = scenarios.length > 0 && completed === scenarios.length;

  function toggle(optionId) {
    if (!scenario || result) return;
    setSelected((prev) => {
      const next = new Set(prev[scenario.id] ?? []);
      next.has(optionId) ? next.delete(optionId) : next.add(optionId);
      return { ...prev, [scenario.id]: next };
    });
  }

  async function check() {
    if (!scenario) return;
    if (chosen.size === 0) {
      setError('Select at least one option you think is a red flag.');
      return;
    }
    setError('');
    setChecking(true);
    try {
      const data = await api.checkQuiz(scenario.id, [...chosen]);
      setResults((prev) => ({ ...prev, [scenario.id]: data }));
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setChecking(false);
    }
  }

  function retry() {
    if (!scenario) return;
    setResults(({ [scenario.id]: _drop, ...rest }) => rest);
    setSelected(({ [scenario.id]: _drop, ...rest }) => rest);
  }

  function restartAll() {
    setResults({});
    setSelected({});
    setIndex(0);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 pb-10 pt-12 sm:px-6">
      <header>
        <p className="flex items-center gap-2 text-sm font-semibold text-electric-400">
          <GraduationCap className="h-4 w-4" aria-hidden="true" /> Scam Awareness Simulator
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">Can you spot the scam?</h1>
        <p className="mt-3 text-lg text-slate-300">
          Read the message, then tap every warning sign you can find. Get them all right to earn your Scam Spotter badge!
        </p>
      </header>

      {loadError && (
        <div className="mt-8">
          <ErrorBanner message={loadError} onRetry={load} />
        </div>
      )}

      {scenarios.length > 0 && (
        <>
          {/* Progress / scenario tabs */}
          <nav className="mt-8 flex flex-wrap items-center gap-2" aria-label="Scenarios">
            {scenarios.map((s, i) => {
              const r = results[s.id];
              const active = i === index;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setIndex(i);
                    setError('');
                  }}
                  aria-current={active ? 'step' : undefined}
                  className={`focus-ring inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    active ? 'border-electric-500/60 bg-electric-500/15 text-neutral-900' : 'border-line bg-ink-900/60 text-slate-400 hover:text-neutral-900'
                  }`}
                >
                  {r ? (
                    r.allCorrect ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-yellow-300" aria-hidden="true" />
                    )
                  ) : (
                    <Circle className="h-4 w-4" aria-hidden="true" />
                  )}
                  {i + 1}. {s.title}
                </button>
              );
            })}
            {completed > 0 && (
              <span className="ml-auto inline-flex items-center gap-1.5 text-sm text-slate-400">
                <Trophy className="h-4 w-4 text-yellow-300" aria-hidden="true" /> {totalScore}/{totalPossible} correct
              </span>
            )}
          </nav>

          {scenario && (
            <section key={scenario.id} className="card animate-fade-up mt-6 space-y-6 p-5 sm:p-7" aria-labelledby="scenario-title">
              <div className="flex items-center justify-between">
                <h2 id="scenario-title" className="text-xl font-semibold text-neutral-900">
                  {scenario.title}
                </h2>
                <span className="font-mono text-xs text-slate-500">
                  SCENARIO {index + 1}/{scenarios.length}
                </span>
              </div>

              <MessageBubble scenario={scenario} />

              <fieldset>
                <legend className="mb-3 text-xl font-semibold text-neutral-900">{scenario.question}</legend>
                <ul className="space-y-2.5">
                  {scenario.options.map((o) => (
                    <OptionRow
                      key={o.id}
                      option={o}
                      checked={chosen.has(o.id)}
                      result={resultById[o.id]}
                      disabled={Boolean(result) || checking}
                      onToggle={() => toggle(o.id)}
                    />
                  ))}
                </ul>
              </fieldset>

              <ErrorBanner message={error} />

              {!result ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={check}
                    disabled={checking}
                    className="focus-ring inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 font-semibold text-white shadow-lg shadow-black/10 transition hover:bg-neutral-700 disabled:opacity-70"
                  >
                    {checking ? 'Checking…' : 'Check my answers'}
                  </button>
                </div>
              ) : (
                <div className="space-y-5 animate-fade-up" aria-live="polite">
                  {result.allCorrect && <Confetti key={scenario.id} />}
                  <div
                    className={`rounded-xl border px-4 py-3 ${
                      result.allCorrect ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-yellow-500/30 bg-yellow-500/10 text-yellow-100'
                    }`}
                  >
                    <p className="text-lg font-semibold">
                      {result.allCorrect ? '🎉 ' : ''}{result.score}/{result.total} correct · {result.verdict}
                    </p>
                  </div>

                  {result.tactics?.length > 0 && (
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-neutral-900">Manipulation tactics used in this scam</h3>
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {result.tactics.map((t) => {
                          const Icon = TACTIC_ICONS[t.id] ?? Lightbulb;
                          return (
                            <li key={t.id} className="flex items-start gap-3 rounded-xl border border-line bg-ink-900/60 p-3">
                              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-electric-300" aria-hidden="true" />
                              <span>
                                <span className="block text-sm font-semibold text-slate-100">{t.name}</span>
                                <span className="block text-xs leading-relaxed text-slate-400">{t.description || t.why}</span>
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {result.lesson && (
                    <div className="flex items-start gap-3 rounded-xl border border-electric-500/30 bg-electric-500/10 p-4">
                      <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-electric-300" aria-hidden="true" />
                      <p className="text-lg leading-relaxed text-slate-100">
                        <span className="font-semibold">What to do: </span>
                        {result.lesson}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                    <button
                      type="button"
                      onClick={retry}
                      className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 hover:text-neutral-900"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" /> Try this one again
                    </button>
                    {index < scenarios.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setIndex(index + 1);
                          setError('');
                        }}
                        className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 font-semibold text-white transition hover:bg-neutral-700"
                      >
                        Next scenario <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>
              )}
            </section>
          )}

          {allDone && (
            <section className="card animate-fade-up mt-6 flex flex-col items-center gap-4 p-8 text-center">
              {totalScore === totalPossible && <Confetti />}
              <span className="animate-pop-in grid h-24 w-24 place-items-center rounded-full bg-linear-to-br from-yellow-300 to-amber-500 shadow-xl shadow-amber-900/40">
                <Award className="h-12 w-12 text-neutral-900" aria-hidden="true" />
              </span>
              <p className="text-lg font-bold uppercase tracking-wider text-yellow-300">{totalScore === totalPossible ? 'Scam Spotter badge earned!' : totalScore >= totalPossible * 0.7 ? 'Almost a Scam Spotter!' : 'Keep practising!'}</p>
              <h2 className="text-2xl font-bold text-neutral-900">
                You scored {totalScore} out of {totalPossible}
              </h2>
              <p className="max-w-lg text-slate-400">
                Remember the pattern: authority + fear + urgency + secrecy + a request for money or codes = stop and verify.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={restartAll}
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl border border-line px-5 py-3 font-semibold text-slate-200 hover:border-electric-500/50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Start over
                </button>
                <Link
                  to="/analyze"
                  className="focus-ring inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 font-semibold text-white hover:bg-neutral-700"
                >
                  Check a real message <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
