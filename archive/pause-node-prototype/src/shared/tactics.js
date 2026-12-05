/**
 * On-device scam tactic detector.
 *
 * Pure ES module with no dependencies, so the exact same code runs in the
 * browser (instant feedback, works offline) and on the server (fallback when
 * the AI is unavailable, and as a second opinion fused with Gemini's verdict).
 *
 * The rules target the psychological levers every "hook stage" scam pulls:
 * authority, a familiar voice, urgency, threats, secrecy, the ask, and the lure.
 */

export const TACTICS = Object.freeze({
  authority: {
    label: 'Pretending to be an official',
    why: 'Scammers pose as police, CBI, customs, RBI or bank staff so you obey without questioning.',
  },
  familiar: {
    label: 'Pretending to be someone you know',
    why: "AI can copy a loved one's voice. Hang up and call them back on the number saved in your phone.",
  },
  urgency: {
    label: 'Rushing you',
    why: 'Real officials give you time. A deadline of minutes or hours is a pressure trick.',
  },
  threat: {
    label: 'Threatening you',
    why: 'Talk of arrest, FIRs or blocked accounts is meant to make you panic and stop thinking.',
  },
  secrecy: {
    label: 'Keeping you alone',
    why: 'Real police never tell you to hide it from family or stay on a video call. Talk to someone you trust now.',
  },
  ask: {
    label: 'Asking for money, codes or access',
    why: 'No police, bank or government office asks for a transfer, OTP, UPI PIN or screen sharing on a call.',
  },
  lure: {
    label: 'An offer that is too good to be true',
    why: 'Easy money, prizes, refunds and guaranteed returns are bait to get your money or details.',
  },
});

export const TACTIC_IDS = Object.freeze(Object.keys(TACTICS));

export const SCAM_TYPES = Object.freeze({
  digital_arrest: 'digital arrest scam (fake police or CBI)',
  courier: 'courier or parcel scam',
  kyc_bank: 'bank, KYC or SIM scam',
  job_investment: 'job or investment scam',
  family_emergency: 'fake family emergency (the voice may be cloned)',
  lottery_refund: 'prize, lottery or refund scam',
  tech_support: 'remote-access scam',
  other: 'scam',
  none: 'no scam detected',
});

export const CAUTION_THRESHOLD = 30;
export const DANGER_THRESHOLD = 65;

/** @param {number} risk 0-100 */
export function levelFor(risk) {
  if (risk >= DANGER_THRESHOLD) return 'danger';
  if (risk >= CAUTION_THRESHOLD) return 'caution';
  return 'safe';
}

const rule = (tactic, weight, re) => ({ tactic, weight, re });

// Weights: within a tactic only the strongest matching rule counts, so a
// caller repeating "police" ten times cannot inflate the score.
const RULES = [
  rule('authority', 25, /\b(cbi|ncb|enforcement directorate|crime branch|cyber ?(crime|cell|police)|police (station|officer|inspector|headquarters)|inspector|dcp|ips officer|customs|trai|telecom regulatory|rbi|reserve bank|income tax (department|officer)|narcotics (bureau|department)|interpol|supreme court|high court|magistrate)\b/i),
  rule('authority', 15, /\b(calling from (your|the) bank|bank (manager|officer|executive)|fedex|dhl|blue ?dart|india post|customer care|electricity (board|department|office)|sim (department|team))\b/i),

  rule('familiar', 25, /\b(it'?s me,? (your|mom|mum|ma|papa|dad|beta)|this is my new number|my new number|i(?:'?m| am) in (trouble|hospital|jail|police custody|the police station)|(had|met with) an accident|i lost my phone)\b/i),

  rule('urgency', 15, /\b(immediately|right now|urgent(ly)?|within (\d+|one|two|three|four|24|twenty[- ]four) (minutes?|hours?|hrs?)|in the next \d+ (minutes?|hours?)|today itself|before (midnight|tonight|evening)|last (chance|warning|reminder)|expir(es|ing) (today|tonight)|(blocked|suspended|disconnected|deactivated) (today|tonight)|asap|hurry|no time)\b/i),

  rule('threat', 25, /\b(arrest(ed)?|warrant|fir|case (has been |is )?(registered|filed|booked)|money laundering|drugs|mdma|narcotics|illegal (items|parcel|transactions?)|jail|prison|legal action|seized)\b/i),
  rule('threat', 15, /\b((account|card|sim|number|connection|electricity) (will be |has been |is )?(blocked|suspended|frozen|deactivated|disconnected|cut)|penalty|criminal|on hold)\b/i),

  rule('secrecy', 35, /\b(digital arrest|(don'?t|do not|never) (tell|inform|share this with|discuss (this|it) with)|keep (this|it) (secret|confidential|between us)|stay on (the |this )?(video )?(call|line)|(don'?t|do not) (disconnect|cut|hang up|end)( the| this)?( call)?|(go|move) (in)?to a (private|closed|separate|empty) room|national security|under surveillance)\b/i),
  rule('secrecy', 20, /\b(confidential|video call|skype|switch on (your )?camera)\b/i),

  rule('ask', 35, /\b(otp|one[- ]time password|upi pin|cvv|atm pin|net ?banking password|safe account|(rbi|verification|secure) (account|amount|fee)|anydesk|teamviewer|quick ?support|rustdesk|screen ?shar(e|ing)|remote access|apk|gift cards?|bitcoin|crypto|usdt)\b/i),
  rule('ask', 25, /\b((update|complete|verify) (your )?(kyc|pan|aadhaar)|kyc (has )?(expired|pending|update))\b/i),
  rule('ask', 20, /\b(transfer|send (the |me )?money|deposit|processing fee|registration fee|security deposit|refundable|pay (now|rs\.?|₹|inr|a fine|the fine|a fee|the fee|penalty)|click (on )?(this|the) link|scan (this|the) qr|install (this|the) app|share (your )?(aadhaar|pan|bank) (details|number))/i),
  rule('ask', 20, /https?:\/\/\S*(\.(top|xyz|icu|click|link|online|site|live|shop|buzz)\b|bit\.ly|tinyurl)/i),

  rule('lure', 20, /\b(lottery|lucky draw|kbc|you(?:'ve| have) won|prize|cashback|refund|work from home|part[- ]time job|earn (rs\.?|₹|inr|\d+)|per day|daily (income|earning)|guaranteed (returns?|profit)|double your money|high returns|investment (plan|scheme|opportunity)|like (youtube )?videos|rate (hotels|products)|telegram task)\b/i),
];

const SENTENCE_END = /[.!?\n]/;

/** Returns the sentence around a match so we can quote the caller's own words. */
function sentenceAround(text, index, length) {
  let start = index;
  while (start > 0 && !SENTENCE_END.test(text[start - 1]) && index - start < 120) start -= 1;
  let end = index + length;
  while (end < text.length && !SENTENCE_END.test(text[end]) && end - index < 160) end += 1;
  return text.slice(start, end).trim();
}

function guessScamType(text, found, risk) {
  if (risk < CAUTION_THRESHOLD) return 'none';
  const has = (t) => found.has(t);
  if (/\bdigital arrest\b/i.test(text) || (has('authority') && has('threat') && (has('secrecy') || has('ask')))) {
    return 'digital_arrest';
  }
  if (has('familiar')) return 'family_emergency';
  if (/\b(anydesk|teamviewer|quick ?support|rustdesk|screen ?shar(e|ing)|remote access)\b/i.test(text)) return 'tech_support';
  if (/\b(parcel|courier|fedex|dhl|blue ?dart|india ?post|customs|package|delivery)\b/i.test(text)) return 'courier';
  if (/\b(kyc|bank|sim|aadhaar|pan|electricity|account)\b/i.test(text)) return 'kyc_bank';
  if (/\b(job|task|invest(ment)?|returns|trading|earn)\b/i.test(text)) return 'job_investment';
  if (/\b(lottery|prize|won|refund|cashback|kbc)\b/i.test(text)) return 'lottery_refund';
  return 'other';
}

/**
 * Scores a transcript or message for scam tactics.
 * @param {string} input
 * @returns {{risk:number, level:string, scamType:string, tactics:Array<{id:string,label:string,quote:string,explanation:string}>}}
 */
export function scoreTactics(input) {
  const text = String(input ?? '').replace(/[‘’]/g, "'");
  /** @type {Map<string, {weight:number, quote:string}>} */
  const found = new Map();

  for (const { tactic, weight, re } of RULES) {
    const match = re.exec(text);
    if (!match) continue;
    const previous = found.get(tactic);
    if (!previous || weight > previous.weight) {
      found.set(tactic, { weight, quote: sentenceAround(text, match.index, match[0].length) });
    }
  }

  let risk = 0;
  for (const { weight } of found.values()) risk += weight;

  const has = (t) => found.has(t);
  // Combinations are far more telling than any single word.
  if (has('authority') && has('threat') && (has('secrecy') || has('ask'))) risk += 15; // digital arrest pattern
  if (has('familiar') && (has('ask') || has('urgency') || has('secrecy'))) risk += 15; // cloned-voice emergency
  if ((found.get('ask')?.weight ?? 0) >= 35 && (has('urgency') || has('threat'))) risk += 10; // pressure + ask
  risk = Math.min(100, risk);

  const tactics = TACTIC_IDS.filter(has).map((id) => ({
    id,
    label: TACTICS[id].label,
    quote: found.get(id).quote,
    explanation: TACTICS[id].why,
  }));

  return { risk, level: levelFor(risk), scamType: guessScamType(text, found, risk), tactics };
}
