/**
 * Entry point: wires configuration, Gemini and the Express app.
 */
import { createApp } from './app.js';
import { createAnalyzer } from './lib/analyze.js';
import { createGeminiAnalyzer } from './lib/gemini.js';
import { log } from './lib/logger.js';

const config = {
  port: Number(process.env.PORT) || 8080,
  apiKey: process.env.GEMINI_API_KEY,
  model: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  thinkingLevel: process.env.GEMINI_THINKING_LEVEL || 'LOW',
  timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 9000,
};

const gemini = config.apiKey
  ? createGeminiAnalyzer({
      apiKey: config.apiKey,
      model: config.model,
      thinkingLevel: config.thinkingLevel,
      timeoutMs: config.timeoutMs,
    })
  : null;

if (!gemini) log('WARNING', 'GEMINI_API_KEY is not set. Running with on-device rules only.');

const app = createApp({ analyze: createAnalyzer({ gemini, log }), log });

const server = app.listen(config.port, () => {
  log('INFO', 'Pause is running', { port: config.port, model: gemini ? config.model : 'rules-only' });
});

// Cloud Run sends SIGTERM before stopping an instance; finish in-flight requests first.
process.on('SIGTERM', () => {
  log('INFO', 'SIGTERM received, shutting down');
  server.close(() => process.exit(0));
});
