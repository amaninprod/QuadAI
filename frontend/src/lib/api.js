import axios from 'axios';
import { FALLBACK_SAMPLES } from './samples.js';
import { coachFromAnalysis } from './liveCoach.js';
import { compactAnalysis, offlineResponse } from './scambait.js';
import { buildReportFromAnalysis } from './intel.js';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 45000,
  headers: { 'Content-Type': 'application/json' },
});

/** Turns any axios failure into one friendly sentence for the UI. */
export function friendlyError(error) {
  if (error?.code === 'ECONNABORTED') return 'The analysis took too long. Please try again in a moment.';
  if (!error?.response) return 'Cannot reach the Scamurai server. Check your internet connection or make sure the backend is running.';
  const detail = error.response.data?.detail;
  if (typeof detail === 'string') return detail;
  if (error.response.status === 429) return 'Too many checks in a short time. Please wait a minute and try again.';
  if (error.response.status >= 500) return 'Something went wrong on our side. Please try again.';
  return 'The request could not be completed. Please check your message and try again.';
}

const asList = (data, key) => (Array.isArray(data) ? data : Array.isArray(data?.[key]) ? data[key] : []);

export const api = {
  health: () => client.get('/api/health').then((r) => r.data),

  /** Sample scams for the analyzer. Falls back to a bundled copy so the demo never shows an empty list. */
  samples: () =>
    client
      .get('/api/samples')
      .then((r) => {
        const list = asList(r.data, 'samples');
        return list.length ? list : FALLBACK_SAMPLES;
      })
      .catch(() => FALLBACK_SAMPLES),

  analyze: (payload) => client.post('/api/analyze', payload).then((r) => r.data),

  /**
   * Live call coaching. Uses /api/live/coach when the backend has it; otherwise falls back to
   * /api/analyze plus pre-written safe lines, so the feature keeps working either way.
   */
  liveCoach: async (transcript, language = 'en') => {
    try {
      const r = await client.post('/api/live/coach', { transcript, language });
      return { ...r.data, coachSource: 'live' };
    } catch (error) {
      const status = error?.response?.status;
      if (status !== 404 && status !== 405) throw error;
      const analysis = await client
        .post('/api/analyze', { message: transcript, channel: 'call_transcript', categoryHint: null })
        .then((res) => res.data);
      return coachFromAnalysis(analysis);
    }
  },

  /** ScamBait reply. Falls back to offline persona replies if the endpoint is missing or fails. */
  scambaitRespond: async (payload) => {
    try {
      const r = await client.post('/api/scambait/respond', payload);
      return r.data;
    } catch (error) {
      if (error?.response?.status === 429) throw error;
      return offlineResponse(payload);
    }
  },

  /**
   * Scam Intelligence report. Uses /api/intel/report when available; otherwise builds the report
   * from the existing Gemini analysis (/api/analyze) plus on-device indicator extraction.
   */
  intelReport: async ({ text, source, analysis, conversation }) => {
    try {
      const r = await client.post('/api/intel/report', {
        text,
        // The backend accepts message | xray | scambait; a live-call transcript is sent as a message.
        source: ['message', 'xray', 'scambait'].includes(source) ? source : 'message',
        scamAnalysis: compactAnalysis(analysis),
        // Live-call lines can have an unclear speaker; then the labelled transcript text carries everything.
        conversation: (conversation || []).every((m) => m.role === 'scammer' || m.role === 'user')
          ? (conversation || []).map(({ role, text: t }) => ({ role, text: t }))
          : [],
      });
      return { ...r.data, builtFrom: 'intel' };
    } catch (error) {
      const status = error?.response?.status;
      if (status === 413 || status === 429) throw error;
      const base =
        analysis ||
        (await client.post('/api/analyze', { message: text.slice(0, 5000), channel: conversation?.length ? 'call_transcript' : 'auto', categoryHint: null }).then((res) => res.data));
      return buildReportFromAnalysis({ text, analysis: base, conversation: conversation || [] });
    }
  },

  /** Call recording -> transcript (audio sent to the backend only after the user consents). */
  transcribeRecording: (payload) => client.post('/api/intel/transcribe', payload, { timeout: 120000 }).then((r) => r.data),

  quiz: () => client.get('/api/quiz').then((r) => asList(r.data, 'scenarios')),

  checkQuiz: (scenarioId, selectedOptionIds) =>
    client.post('/api/quiz/check', { scenarioId, selectedOptionIds }).then((r) => r.data),
};
