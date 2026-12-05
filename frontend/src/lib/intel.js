/**
 * Scam Intelligence helpers.
 *
 * Indicators (phone numbers, emails, URLs, payment details, sensitive-data requests, threats,
 * deadlines) are extracted ON-DEVICE from the original text, so every "observed" item is
 * literally present in what the user supplied. Nothing is invented: if a pattern is not
 * found, the item is reported as "unknown".
 */

import { claimedIdentityFrom } from './scambait.js';

export const STATUS = {
  observed: { label: 'Observed', hint: 'Explicitly present in the text', cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40' },
  inferred: { label: 'Inferred', hint: 'A reasonable interpretation', cls: 'bg-electric-500/10 text-electric-300 border-electric-500/40' },
  unknown: { label: 'Unknown', hint: 'Not established by the text', cls: 'bg-ink-700 text-slate-400 border-line' },
};

const SENTENCE_END = /[.!?\n]/;

function sentenceAround(text, index, length) {
  let s = index;
  while (s > 0 && !SENTENCE_END.test(text[s - 1]) && index - s < 140) s -= 1;
  let e = index + length;
  while (e < text.length && !SENTENCE_END.test(text[e]) && e - index < 160) e += 1;
  return text.slice(s, e).trim();
}

function uniqueMatches(text, re) {
  const out = new Map();
  for (const m of text.matchAll(re)) {
    const value = m[0].trim().replace(/[.,;:)\]]+$/, '');
    if (!out.has(value.toLowerCase())) out.set(value.toLowerCase(), value);
  }
  return [...out.values()];
}

/** Phone numbers, emails, URLs and UPI IDs literally present in the text. */
export function extractIndicators(text) {
  const urls = uniqueMatches(text, /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi);
  const emails = uniqueMatches(text, /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g);
  const upi = uniqueMatches(text, /\b[\w.-]{2,}@(?:ok\w+|ybl|ibl|axl|paytm|upi|apl|airtel|icici|sbi|hdfcbank|axisbank|kotak)\b/gi).filter(
    (u) => !emails.some((e) => e.toLowerCase() === u.toLowerCase()),
  );
  const phones = uniqueMatches(text, /(?<![\w\d])(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)|(?<![\w\d])1800[\s-]?\d{3}[\s-]?\d{4}(?!\d)/g);
  return { phones, emails, urls, upi };
}

const RULES = {
  sensitive: [
    ['OTP / one-time password', /\b(otp|one[- ]time password|verification code)\b/i],
    ['UPI PIN / ATM PIN', /\b(upi pin|atm pin|\bpin\b)\b/i],
    ['CVV / card details', /\b(cvv|card (number|details)|debit card|credit card|expiry)\b/i],
    ['Password / net-banking login', /\b(password|net ?banking|login details|user ?id)\b/i],
    ['Aadhaar details', /\baadhaar\b/i],
    ['PAN details', /\bpan( card| number)?\b/i],
    ['Bank account details', /\b(bank (account|details)|account number|ifsc)\b/i],
    ['KYC documents', /\bkyc\b/i],
    ['Remote access / app install', /\b(anydesk|teamviewer|quick ?support|screen ?shar\w*|install (the|this|our)? ?app|apk)\b/i],
  ],
  payment: [
    ['Bank transfer', /\b(transfer|send (the )?money|neft|rtgs|imps)\b/i],
    ["'Verification' / 'safe' account", /\b(rbi|verification|safe|secure) (account|amount)\b/i],
    ['UPI payment / QR code', /\b(upi|scan (the|this) qr|qr code|gpay|phonepe|paytm)\b/i],
    ['Fee / fine / deposit', /\b(fee|fine|penalty|deposit|charges?)\b/i],
    ['Gift cards / crypto', /\b(gift cards?|bitcoin|crypto|usdt)\b/i],
  ],
  threat: [
    ['Arrest / warrant', /\b(arrest(ed)?|warrant|digital arrest|jail|custody)\b/i],
    ['Legal case', /\b(case (has been |is )?(registered|filed)|fir|legal action|money laundering|court)\b/i],
    ['Account / service blocked', /\b(blocked|suspended|frozen|deactivated|disconnected)\b/i],
    ['Officers visiting', /\b(officers? will (reach|come|visit)|team will reach|reach your house)\b/i],
  ],
  promise: [
    ['Refund promised', /\b(refund(ed|able)?|money back)\b/i],
    ['Prize / reward', /\b(prize|lottery|won|reward|cashback|gift)\b/i],
    ['Earnings / returns', /\b(earn|per day|returns?|profit|double your money|income)\b/i],
  ],
  urgency: [
    ['Immediate action demanded', /\b(immediately|right now|urgent(ly)?|asap|at once)\b/i],
    ['Deadline', /\b(within \d+\s*(minutes?|hours?|hrs?|days?)|in the next \d+\s*(minutes?|hours?)|today( itself)?|tonight|before (midnight|evening))\b/i],
    ['Do not disconnect / stay on call', /\b(do not|don't) (disconnect|hang up|cut)|stay on (the|this) (video )?(call|line)\b/i],
    ['Last chance / final warning', /\b(last chance|final warning|last step|offer closes)\b/i],
  ],
};

function findAll(text, rules) {
  const out = [];
  for (const [item, re] of rules) {
    const m = re.exec(text);
    if (m) out.push({ item, status: 'observed', evidence: sentenceAround(text, m.index, m[0].length) });
  }
  return out;
}

export function extractSignals(text) {
  return {
    sensitive: findAll(text, RULES.sensitive),
    payment: findAll(text, RULES.payment),
    threats: [
      ...findAll(text, RULES.threat).map((t) => ({ ...t, type: 'threat', text: t.item })),
      ...findAll(text, RULES.promise).map((t) => ({ ...t, type: 'promise', text: t.item })),
    ],
    urgency: findAll(text, RULES.urgency).map((u) => ({ ...u, text: u.item })),
  };
}

/** Builds the transcript text sent for analysis from a ScamBait conversation. */
export function conversationToText(conversation) {
  const who = { scammer: 'Scammer', user: 'Victim', unknown: 'Speaker unclear' };
  return conversation.map((m) => `${who[m.role] ?? 'Speaker unclear'}: ${m.text}`).join('\n');
}

const NEXT_BY_CATEGORY = [
  [/arrest|police|cbi|laundering/i, "Demand a transfer to a so-called 'RBI verification' or 'safe' account, then ask for an OTP."],
  [/bank|kyc|otp/i, 'Send a fake KYC link or ask for the OTP to take over the account.'],
  [/courier|parcel/i, 'Ask for a small fee through a link to steal card details.'],
  [/job|task/i, 'Ask for a registration fee, then larger "task" deposits.'],
  [/invest|trading/i, 'Show fake profits, then ask for a bigger deposit or a withdrawal "tax".'],
];

/**
 * Fallback report, built from the existing Scam X-Ray analysis (Gemini) plus on-device extraction.
 * Used when /api/intel/report is unavailable. Shape matches the backend response.
 */
export function buildReportFromAnalysis({ text, analysis, conversation = [] }) {
  const signals = extractSignals(text);
  const msgs = conversation.length ? conversation : [{ role: 'scammer', text }];
  const identity = claimedIdentityFrom(msgs);
  const identityEvidence = identity ? msgs.find((m) => m.role === 'scammer' && m.text.toLowerCase().includes(identity.toLowerCase().slice(0, 12)))?.text : null;
  const category = analysis?.scamCategory || 'Unclassified';
  const next = NEXT_BY_CATEGORY.find(([re]) => re.test(category))?.[1] || 'Increase pressure and ask for money or personal details.';

  const timeline = conversation.length
    ? conversation.map((m, i) => ({
        step: i + 1,
        actor: m.role === 'scammer' ? 'scammer' : m.role === 'unknown' ? 'unknown' : 'victim',
        summary: m.text.length > 140 ? `${m.text.slice(0, 137)}…` : m.text,
        evidence: null,
      }))
    : text
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.trim().length > 3)
        .slice(0, 8)
        .map((s, i) => ({ step: i + 1, actor: 'scammer', summary: s.trim(), evidence: null }));

  return {
    executiveSummary: analysis?.summary || 'The text was analysed for scam indicators.',
    classification: {
      category,
      riskLevel: analysis?.riskLevel || 'MEDIUM',
      riskScore: analysis?.riskScore ?? 50,
      confidence: analysis?.insufficientContent ? 'LOW' : analysis?.engine === 'gemini' ? 'HIGH' : 'MEDIUM',
    },
    impersonatedIdentity: identity
      ? { value: identity, status: 'observed', evidence: identityEvidence }
      : { value: null, status: 'unknown', evidence: null },
    sensitiveInfoRequested: signals.sensitive,
    paymentRequests: signals.payment,
    threatsAndPromises: signals.threats,
    urgency: signals.urgency,
    tactics: (analysis?.manipulationTactics || []).map((t) => ({
      id: t.id,
      name: t.name,
      evidence: t.evidence,
      status: t.evidenceVerified === false ? 'inferred' : 'observed',
    })),
    timeline,
    predictedNextAction: { text: next, rationale: `Typical next step in a ${category.toLowerCase()}.` },
    recommendedActions: analysis?.recommendedActions || [],
    evidenceSummary: (analysis?.manipulationTactics || []).map((t) => `"${t.evidence}" (${t.name})`),
    engine: analysis?.engine || 'demo',
    model: analysis?.model || null,
    builtFrom: 'analysis',
  };
}

/** Plain-text version of the full report for the "Copy full report" button. */
export function reportToText(report, indicators, sourceLabel) {
  const line = (s = '') => s;
  const st = (s) => `[${(STATUS[s] || STATUS.unknown).label}]`;
  const list = (items, fmt) => (items.length ? items.map((x) => `  - ${fmt(x)}`).join('\n') : '  - Unknown: none found in the text');
  const ind = (label, values) => `  ${label}: ${values.length ? `${values.join(', ')} [Observed]` : 'none found [Unknown]'}`;
  return [
    line('SCAMSATHI – SCAM INTELLIGENCE REPORT'),
    line(`Source: ${sourceLabel}`),
    line(`Generated: ${new Date().toLocaleString('en-IN')}`),
    line(''),
    line('1. EXECUTIVE SUMMARY'),
    line(`  ${report.executiveSummary}`),
    line(''),
    line('2. SCAM CLASSIFICATION'),
    line(`  ${report.classification.category} – risk ${report.classification.riskScore}/100 (${report.classification.riskLevel}), confidence ${report.classification.confidence}`),
    line(''),
    line('3. SUSPECTED IMPERSONATED IDENTITY'),
    line(`  ${report.impersonatedIdentity.value || 'Not stated'} ${st(report.impersonatedIdentity.status)}`),
    line(''),
    line('4. EXTRACTED INDICATORS'),
    ind('Phone numbers', indicators.phones),
    ind('Email addresses', indicators.emails),
    ind('URLs', indicators.urls),
    ind('UPI IDs', indicators.upi),
    line('  Payment requested:'),
    list(report.paymentRequests, (p) => `${p.item} ${st(p.status)}${p.evidence ? ` – "${p.evidence}"` : ''}`),
    line(''),
    line('5. SENSITIVE INFORMATION REQUESTED'),
    list(report.sensitiveInfoRequested, (s) => `${s.item} ${st(s.status)}${s.evidence ? ` – "${s.evidence}"` : ''}`),
    line(''),
    line('6. PSYCHOLOGICAL TACTICS'),
    list(report.tactics, (t) => `${t.name} ${st(t.status)} – "${t.evidence}"`),
    line('  Threats and promises:'),
    list(report.threatsAndPromises, (t) => `${t.type === 'promise' ? 'Promise' : 'Threat'}: ${t.text} ${st(t.status)}`),
    line('  Urgency:'),
    list(report.urgency, (u) => `${u.text} ${st(u.status)}`),
    line(''),
    line('7. CONVERSATION TIMELINE'),
    list(report.timeline, (t) => `${t.step}. ${t.actor === 'scammer' ? 'Scammer' : 'Victim'}: ${t.summary}`),
    line(''),
    line('8. POTENTIAL NEXT SCAMMER ACTION (AI PREDICTION – NOT A FACT)'),
    line(`  ${report.predictedNextAction.text}`),
    line(''),
    line('9. RECOMMENDED ACTIONS'),
    list(report.recommendedActions, (a) => a),
    line(''),
    line('10. EVIDENCE SUMMARY'),
    list(report.evidenceSummary, (e) => e),
    line(''),
    line('REPORT THIS SCAM IN INDIA'),
    line('  Call the National Cyber Crime Helpline: 1930'),
    line('  Report online: https://cybercrime.gov.in'),
    line('  Keep screenshots, messages, phone numbers and transaction IDs as evidence.'),
    line('  If money was transferred, contact your bank or payment app immediately.'),
    line(''),
    line('Note: ScamSathi does not report incidents or verify identities. This report is an AI-assisted indicator, not proof.'),
  ].join('\n');
}
