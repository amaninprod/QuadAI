/**
 * Validates and cleans the model's JSON so the UI never receives malformed,
 * oversized or unexpected data, whatever the model returns.
 */
import { TACTICS, SCAM_TYPES } from '../shared/tactics.js';

const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

/**
 * @param {unknown} raw parsed JSON from the model
 * @returns {{risk:number, scamType:string, summary:string, tactics:Array, sayThis:string, nextSteps:string[]}}
 */
export function normalizeAiResult(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError('AI response is not an object');
  }
  const risk = Number(raw.risk);
  if (!Number.isFinite(risk)) throw new TypeError('AI response has no numeric risk');

  const seen = new Set();
  const tactics = (Array.isArray(raw.tactics) ? raw.tactics : [])
    .filter((t) => t && Object.hasOwn(TACTICS, t.id) && !seen.has(t.id) && seen.add(t.id))
    .slice(0, 7)
    .map((t) => ({
      id: t.id,
      label: TACTICS[t.id].label,
      quote: clip(t.quote, 200),
      explanation: clip(t.explanation, 240) || TACTICS[t.id].why,
    }));

  return {
    risk: Math.round(Math.min(100, Math.max(0, risk))),
    scamType: Object.hasOwn(SCAM_TYPES, raw.scamType) ? raw.scamType : 'other',
    summary: clip(raw.summary, 300),
    tactics,
    sayThis: clip(raw.sayThis, 200),
    nextSteps: (Array.isArray(raw.nextSteps) ? raw.nextSteps : [])
      .map((s) => clip(s, 200))
      .filter(Boolean)
      .slice(0, 3),
  };
}
