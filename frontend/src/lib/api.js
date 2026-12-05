import axios from 'axios';
import { FALLBACK_SAMPLES } from './samples.js';
import { coachFromAnalysis } from './liveCoach.js';
import { offlineResponse } from './scambait.js';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 45000,
  headers: { 'Content-Type': 'application/json' },
});

/** Turns any axios failure into one friendly sentence for the UI. */
export function friendlyError(error) {
  if (error?.code === 'ECONNABORTED') return 'The analysis took too long. Please try again in a moment.';
  if (!error?.response) return 'Cannot reach the ScamSathi server. Check your internet connection or make sure the backend is running.';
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

  quiz: () => client.get('/api/quiz').then((r) => asList(r.data, 'scenarios')),

  checkQuiz: (scenarioId, selectedOptionIds) =>
    client.post('/api/quiz/check', { scenarioId, selectedOptionIds }).then((r) => r.data),
};
