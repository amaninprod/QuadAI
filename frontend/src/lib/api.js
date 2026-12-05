import axios from 'axios';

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
  if (error.response.status >= 500) return 'Something went wrong on our side. Please try again.';
  return 'The request could not be completed. Please check your message and try again.';
}

export const api = {
  health: () => client.get('/api/health').then((r) => r.data),
  samples: () => client.get('/api/samples').then((r) => r.data),
  analyze: (payload) => client.post('/api/analyze', payload).then((r) => r.data),
  quiz: () => client.get('/api/quiz').then((r) => r.data),
  checkQuiz: (scenarioId, selectedOptionIds) =>
    client.post('/api/quiz/check', { scenarioId, selectedOptionIds }).then((r) => r.data),
};
