/**
 * Removes sensitive numbers and identifiers before any text leaves the
 * device or reaches the AI model. Runs in both the browser and Node.
 *
 * Order matters: longer numbers (cards) are matched before shorter ones
 * (phone, Aadhaar) so a card number is never half-redacted.
 */

const PATTERNS = [
  ['[EMAIL]', /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g],
  ['[UPI_ID]', /\b[\w.-]{2,}@(ok\w+|ybl|ibl|axl|paytm|upi|apl|airtel|fbl|icici|sbi|hdfcbank|axisbank|kotak|yesbank|freecharge|slc)\b/gi],
  ['[CARD_NUMBER]', /(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g],
  ['[PHONE]', /(?<!\d)(?:\+?91[ -]?)?[6-9]\d{4}[ -]?\d{5}(?!\d)/g],
  ['[AADHAAR]', /(?<!\d)\d{4}[ -]?\d{4}[ -]?\d{4}(?!\d)/g],
  ['[PAN]', /\b[A-Z]{5}\d{4}[A-Z]\b/g],
  ['[ACCOUNT_NUMBER]', /(?<!\d)\d{9,18}(?!\d)/g],
];

// "OTP is 4 8 2 9 1 7", "my PIN 1234": keep the keyword, hide the digits.
const SECRET_CODE = /\b(otp|code|pin|password|passcode|cvv)\b([^\d\n]{0,20}?)((?:\d[ -]?){3,7}\d)(?!\d)/gi;

/**
 * @param {string} input
 * @returns {{text: string, count: number}} redacted text and number of redactions
 */
export function redact(input) {
  let text = String(input ?? '');
  let count = 0;

  text = text.replace(SECRET_CODE, (_m, keyword, gap) => {
    count += 1;
    return `${keyword}${gap}[CODE]`;
  });

  for (const [label, re] of PATTERNS) {
    text = text.replace(re, () => {
      count += 1;
      return label;
    });
  }

  return { text, count };
}
