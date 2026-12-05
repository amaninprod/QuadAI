/**
 * Gemini client: sends redacted text and returns the model's structured verdict.
 */
import { GoogleGenAI } from '@google/genai';
import { SYSTEM_INSTRUCTION, RESPONSE_SCHEMA, buildUserPrompt } from './prompt.js';

/**
 * @param {object} options
 * @param {string} options.apiKey
 * @param {string} options.model
 * @param {string} [options.thinkingLevel] e.g. "LOW" or "MINIMAL" to cut latency
 * @param {number} [options.timeoutMs]
 * @param {{models: {generateContent: Function}}} [options.client] injectable for tests
 * @returns {(text: string, opts?: {mode?: string, signal?: AbortSignal}) => Promise<unknown>}
 */
export function createGeminiAnalyzer({ apiKey, model, thinkingLevel, timeoutMs = 9000, client }) {
  const ai = client ?? new GoogleGenAI({ apiKey });

  return async function analyzeWithGemini(text, { mode = 'call', signal } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('Gemini request timed out')), timeoutMs);
    const forwardAbort = () => controller.abort(signal.reason);
    signal?.addEventListener('abort', forwardAbort, { once: true });

    try {
      const response = await ai.models.generateContent({
        model,
        contents: buildUserPrompt(text, mode),
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseJsonSchema: RESPONSE_SCHEMA,
          maxOutputTokens: 2048,
          abortSignal: controller.signal,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });
      const body = response.text;
      if (!body) throw new Error('Gemini returned an empty response');
      return JSON.parse(body);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', forwardAbort);
    }
  };
}
