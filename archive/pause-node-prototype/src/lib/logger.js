/**
 * Structured JSON logs. Cloud Run forwards stdout to Cloud Logging, which
 * reads the `severity` field. Transcripts are never logged.
 * @param {'DEBUG'|'INFO'|'WARNING'|'ERROR'} severity
 * @param {string} message
 * @param {Record<string, unknown>} [fields]
 */
export function log(severity, message, fields = {}) {
  const line = JSON.stringify({ severity, message, ...fields, time: new Date().toISOString() });
  if (severity === 'ERROR') console.error(line);
  else console.log(line);
}
