/**
 * Analysis pipeline: redact -> on-device rules -> Gemini -> fuse -> cache.
 */
import { createHash } from 'node:crypto';
import { scoreTactics, levelFor, TACTIC_IDS } from '../shared/tactics.js';
import { redact } from '../shared/redact.js';
import { DEFAULT_SAY_THIS, HELPLINE_STEP, defaultSummary, defaultNextSteps } from '../shared/advice.js';
import { normalizeAiResult } from './normalize.js';
import { LruCache } from './cache.js';

/** Only the most recent part of a long call matters; it also bounds AI cost. */
export const MAX_ANALYSIS_CHARS = 4000;

/**
 * Asymmetric fusion. When the AI sees more danger than the rules, trust it
 * strongly (80/20). When the AI sees less danger, keep 40% weight on the
 * rules: a missed scam costs far more than a false alarm.
 */
export function fuseRisk(aiRisk, ruleRisk) {
  const fused = aiRisk >= ruleRisk ? 0.8 * aiRisk + 0.2 * ruleRisk : 0.6 * aiRisk + 0.4 * ruleRisk;
  return Math.round(fused);
}

function mergeTactics(primary, secondary) {
  const byId = new Map();
  for (const t of primary) byId.set(t.id, t);
  for (const t of secondary) if (!byId.has(t.id)) byId.set(t.id, t);
  return TACTIC_IDS.filter((id) => byId.has(id)).map((id) => byId.get(id));
}

function withHelpline(steps, level) {
  if (level !== 'danger' || steps.some((s) => /1930|cybercrime\.gov\.in/i.test(s))) return steps;
  return [...steps.slice(0, 2), HELPLINE_STEP];
}

function fromRules(rules, reason) {
  return {
    risk: rules.risk,
    level: rules.level,
    scamType: rules.scamType,
    summary: defaultSummary(rules.level, rules.scamType),
    tactics: rules.tactics,
    sayThis: DEFAULT_SAY_THIS,
    nextSteps: defaultNextSteps(rules.level),
    source: 'rules',
    ...(reason ? { note: reason } : {}),
  };
}

function fromAiAndRules(ai, rules) {
  const risk = fuseRisk(ai.risk, rules.risk);
  const level = levelFor(risk);
  let scamType = ai.scamType;
  if (level === 'safe') scamType = 'none';
  else if (scamType === 'none' || scamType === 'other') scamType = rules.scamType === 'none' ? 'other' : rules.scamType;

  return {
    risk,
    level,
    scamType,
    summary: ai.summary || defaultSummary(level, scamType),
    tactics: mergeTactics(ai.tactics, rules.tactics),
    sayThis: ai.sayThis || DEFAULT_SAY_THIS,
    nextSteps: withHelpline(ai.nextSteps.length ? ai.nextSteps : defaultNextSteps(level), level),
    source: 'ai+rules',
  };
}

/**
 * @param {object} [deps]
 * @param {Function|null} [deps.gemini] from createGeminiAnalyzer, or null for rules only
 * @param {LruCache} [deps.cache]
 * @param {Function} [deps.log]
 */
export function createAnalyzer({ gemini = null, cache = new LruCache(200), log = () => {} } = {}) {
  return async function analyze(rawText, { mode = 'call', signal } = {}) {
    const windowed = rawText.length > MAX_ANALYSIS_CHARS ? rawText.slice(-MAX_ANALYSIS_CHARS) : rawText;
    const { text, count } = redact(windowed);
    const rules = scoreTactics(text);

    if (!gemini) return { ...fromRules(rules), redactions: count };

    const key = createHash('sha256').update(`${mode}\u0000${text}`).digest('hex');
    const cached = cache.get(key);
    if (cached) return { ...cached, redactions: count, cached: true };

    try {
      const ai = normalizeAiResult(await gemini(text, { mode, signal }));
      const result = fromAiAndRules(ai, rules);
      cache.set(key, result); // only AI results are cached, so a transient failure never sticks
      return { ...result, redactions: count };
    } catch (err) {
      if (signal?.aborted) throw err;
      log('WARNING', 'AI analysis failed, using on-device rules', { error: err.message });
      return { ...fromRules(rules, 'AI check unavailable, showing on-device result'), redactions: count };
    }
  };
}
