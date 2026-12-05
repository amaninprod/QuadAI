function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Builds a forgiving matcher: case-insensitive, flexible whitespace, curly or straight quotes. */
function matcherFor(evidence) {
  const cleaned = evidence.trim().replace(/^["'“”‘’]+|["'“”‘’.,!?]+$/g, '');
  if (cleaned.length < 4 || /\[(PHONE|CODE|EMAIL|UPI_ID|CARD_NUMBER|AADHAAR|PAN|ACCOUNT_NUMBER)\]/.test(cleaned)) return null;
  const pattern = escapeRegExp(cleaned)
    .replace(/\s+/g, '\\s+')
    .replace(/['’‘]/g, "['’‘]")
    .replace(/["“”]/g, '["“”]');
  return new RegExp(pattern, 'i');
}

/**
 * Splits the message into plain and highlighted segments, one highlight per tactic.
 * Overlapping evidence keeps the earlier, longer match.
 * @returns {Array<{text: string, tactic?: object, index?: number}>}
 */
export function buildSegments(message, tactics) {
  const ranges = [];
  tactics.forEach((tactic, index) => {
    const re = matcherFor(tactic.evidence || '');
    const match = re && re.exec(message);
    if (match) ranges.push({ start: match.index, end: match.index + match[0].length, tactic, index });
  });
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const segments = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor) segments.push({ text: message.slice(cursor, range.start) });
    segments.push({ text: message.slice(range.start, range.end), tactic: range.tactic, index: range.index });
    cursor = range.end;
  }
  if (cursor < message.length) segments.push({ text: message.slice(cursor) });
  return segments;
}
