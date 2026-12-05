/**
 * Express app factory. Dependencies are injected so tests can run the real
 * HTTP stack without calling Gemini.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

const here = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(here, '..', 'public');
const SHARED_DIR = path.join(here, 'shared');

export const MAX_TEXT_CHARS = 8000;
const MODES = new Set(['call', 'message']);

/**
 * @param {object} deps
 * @param {(text: string, opts: {mode: string, signal: AbortSignal}) => Promise<object>} deps.analyze
 * @param {Function} [deps.log]
 * @param {number} [deps.rateLimitPerMinute]
 */
export function createApp({ analyze, log = () => {}, rateLimitPerMinute = 60 }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Cloud Run sits behind one proxy; needed for per-IP rate limits

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'"],
          'img-src': ["'self'", 'data:'],
          'connect-src': ["'self'"],
          'manifest-src': ["'self'"],
          'object-src': ["'none'"],
          'base-uri': ["'self'"],
          'form-action': ["'self'"],
          'frame-ancestors': ["'none'"],
        },
      },
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader('Permissions-Policy', 'microphone=(self), camera=(), geolocation=(), payment=()');
    next();
  });

  app.get('/healthz', (_req, res) => res.json({ status: 'ok' }));

  const apiLimiter = rateLimit({
    windowMs: 60_000,
    limit: rateLimitPerMinute,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many checks at once. Please wait a moment.' },
  });

  app.post('/api/analyze', apiLimiter, express.json({ limit: '32kb' }), async (req, res) => {
    const { text, mode = 'call' } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Please provide some text to check.' });
    }
    if (text.length > MAX_TEXT_CHARS) {
      return res.status(413).json({ error: 'That text is too long to check.' });
    }
    if (!MODES.has(mode)) {
      return res.status(400).json({ error: 'Unknown mode.' });
    }

    // If the browser gives up (a newer check replaced this one), stop paying for the AI call.
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) controller.abort();
    });

    const started = performance.now();
    try {
      const result = await analyze(text.trim(), { mode, signal: controller.signal });
      log('INFO', 'analysis complete', {
        mode,
        level: result.level,
        risk: result.risk,
        source: result.source,
        cached: Boolean(result.cached),
        latencyMs: Math.round(performance.now() - started),
      });
      return res.set('Cache-Control', 'no-store').json(result);
    } catch (err) {
      if (controller.signal.aborted) return undefined;
      throw err;
    }
  });

  app.use('/shared', express.static(SHARED_DIR, { maxAge: '1h' }));
  app.use(
    express.static(PUBLIC_DIR, {
      maxAge: '1h',
      setHeaders(res, filePath) {
        if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    }),
  );

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status ?? err.statusCode ?? 500;
    if (status >= 500) log('ERROR', 'request failed', { error: err.message });
    let message = 'Something went wrong. If you feel unsafe, hang up and call 1930.';
    if (status === 413) message = 'That text is too long to check.';
    else if (status < 500) message = 'That request could not be read.';
    res.status(status).json({ error: message });
  });

  return app;
}
