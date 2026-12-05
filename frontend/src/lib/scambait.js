/**
 * ScamBait: a SIMULATED conversation playground. Nothing is ever sent to a real person.
 * This module holds personas, the demo scenario, scripted scammer follow-ups, the offline
 * fallback replies, and the hand-off of a Scam X-Ray result into ScamBait.
 */

export const PERSONAS = [
  {
    id: 'CONFUSED_UNCLE',
    emoji: '🧓',
    name: 'The Confused Uncle',
    blurb: 'Pretends not to understand technology.',
    image: '/personas/confused-uncle.jpg',
  },
  {
    id: 'CURIOUS_DETECTIVE',
    emoji: '🕵️',
    name: 'The Curious Detective',
    blurb: 'Asks for verifiable details.',
    image: '/personas/curious-detective.jpg',
  },
  {
    id: 'OVERLY_POLITE',
    emoji: '🙏',
    name: 'The Overly Polite Customer',
    blurb: 'Responds politely and asks harmless questions.',
    image: '/personas/overly-polite.jpg',
  },
  {
    id: 'TECHNICAL_PROFESSOR',
    emoji: '🧑‍🏫',
    name: 'The Technical Professor',
    blurb: 'Asks elaborate but harmless clarification questions.',
    image: '/personas/technical-professor.jpg',
  },
];

export const DEMO_SCENARIO = {
  id: 'demo-digital-arrest',
  title: 'Fake Mumbai Cyber Crime officer',
  message:
    'Hello sir, this is an officer from Mumbai Cyber Crime. Your Aadhaar is linked to a money laundering case. You must cooperate immediately. Do not disconnect this call.',
};

/** Scripted, generic scammer follow-ups so the simulation can continue turn after turn. */
const SCRIPTS = {
  arrest: [
    'Sir, this is a very serious matter. I am Inspector Rajesh Kumar. The case details are confidential, so you must not tell anyone in your family.',
    'To prove your innocence, you must transfer your savings to the RBI verification account. It will be refunded within 24 hours after checking.',
    'Why are you asking so many questions? If you do not cooperate in the next 30 minutes, an arrest warrant will be issued in your name.',
    'Okay sir, last step. Just share the OTP you receive now so we can verify your bank account and close the case.',
  ],
  bank: [
    'Your account will be permanently blocked in 2 hours if KYC is not updated. Please act fast.',
    'Click the link I sent and enter your card details to complete the KYC verification.',
    'Our system has sent you an OTP. Please share it with me to confirm your identity.',
    'Sir, this is your final warning. After this the account cannot be restored.',
  ],
  job: [
    'Congratulations, you are selected! Just pay the registration fee of Rs 1500 to activate your account.',
    'Many members earned Rs 50,000 this week alone. The fee is fully refundable.',
    'The offer closes tonight. Please send the payment screenshot to confirm your seat.',
    'Join our Telegram group now to receive your first paid task.',
  ],
  generic: [
    'Please respond quickly, this is urgent and time-sensitive.',
    'We need you to verify your details right now to avoid any problem.',
    'Send the payment to confirm, otherwise the process will be cancelled.',
    'Why are you delaying? This is your final warning.',
  ],
};

export function scriptFor(text = '', category = '') {
  const t = `${text} ${category}`.toLowerCase();
  if (/arrest|police|cbi|cyber crime|laundering|warrant|customs|narcotic/.test(t)) return SCRIPTS.arrest;
  if (/bank|kyc|otp|account|card|upi/.test(t)) return SCRIPTS.bank;
  if (/job|task|invest|earn|salary|hiring|trading/.test(t)) return SCRIPTS.job;
  return SCRIPTS.generic;
}

/* ---------------- Offline fallback (used only if the AI endpoint is unavailable) ---------------- */

const OFFLINE_REPLIES = {
  CONFUSED_UNCLE: [
    'Arre, Mumbai Cyber Crime? But I am not in Mumbai, beta. Which office exactly? My grandson says this phone has too many offices inside it.',
    'Money laundering? The only thing I launder is my shirts on Sunday! Please go slowly. What is the case number? I will write it in my diary.',
    'RBI account? My bank always says never send money on the phone. Can you please send a letter by post instead?',
    'Sorry beta, my hearing is weak. You said warrant? Which police station? I will go there with my son tomorrow morning.',
    'OTP? I do not know what that is. My phone only shows cricket scores. Let me first ask my family.',
  ],
  CURIOUS_DETECTIVE: [
    'Thank you. Before we continue, please share your full name, badge number and the official case reference so I can verify it.',
    'Which police station registered this case, and what is its official landline? I will call them back directly.',
    'Government agencies do not collect money over a call. Can you issue the notice through the official cybercrime.gov.in portal?',
    'If this is genuine, there will be a written court order. Please email it from an official .gov.in address.',
    'I will not share any OTP. Tell me how I can independently verify this through the bank’s official helpline.',
  ],
  OVERLY_POLITE: [
    'Good afternoon, sir. Thank you so much for informing me. With great respect, may I kindly know your department’s official number so I can call back?',
    'I truly appreciate your patience, sir. Kindly send the case details in writing and I will gladly review them with my family.',
    'I am terribly sorry for the trouble, but I am not comfortable sending money over a call. Could you kindly guide me to the official office?',
    'Thank you for your concern, sir. With all respect, I will visit the nearest police station in person to cooperate fully.',
    'So sorry, sir, I never share OTPs, as my bank has kindly advised. Please do let me know the official verification channel.',
  ],
  TECHNICAL_PROFESSOR: [
    'Fascinating. Before I proceed, kindly specify under which section of which Act this case is registered, and the exact jurisdiction of your office.',
    'Procedurally, a summons is issued in writing, with a seal and a case number. Could you explain why this matter is being handled over a phone call instead?',
    'I must ask: which RBI circular requires a citizen to transfer funds to a "verification account"? Please cite it officially so I can read it myself.',
    'Interesting. What verification protocol does your department follow? I would like to confirm it independently through the official website.',
    'One more clarification: an OTP is meant for the account holder alone. Which regulation permits an officer to request one? I will not share it, naturally.',
  ],
};

const NEXT_TACTICS = [
  'Pressure to stay on the line and keep it secret',
  "Demand for a 'verification' payment",
  'Threat of immediate arrest or account block',
  'Request for an OTP or bank details',
];

const IDENTITY_PATTERNS = [
  /\b(?:i am|i'm|this is)\s+((?:an?\s+)?(?:officer|inspector|constable|manager|executive|agent)[^.,!?\n]{0,50})/i,
  /\b(?:calling from|from the|from)\s+((?:mumbai|delhi|cbi|rbi|customs|cyber|income tax|trai|sbi|hdfc|icici|amazon|fedex)[^.,!?\n]{0,40})/i,
];

export function claimedIdentityFrom(messages) {
  for (const m of messages) {
    if (m.role !== 'scammer') continue;
    for (const re of IDENTITY_PATTERNS) {
      const match = re.exec(m.text);
      if (match) return match[1].trim().replace(/^an?\s+/i, '').replace(/^\w/, (c) => c.toUpperCase());
    }
  }
  return null;
}

export function offlineResponse({ personality, conversationHistory, scamAnalysis }) {
  const userTurns = conversationHistory.filter((m) => m.role === 'user').length;
  const replies = OFFLINE_REPLIES[personality] ?? OFFLINE_REPLIES.CURIOUS_DETECTIVE;
  const level = scamAnalysis?.riskLevel;
  return {
    reply: replies[userTurns % replies.length],
    detectedTactics: [],
    claimedIdentity: claimedIdentityFrom(conversationHistory),
    predictedNextTactic: NEXT_TACTICS[userTurns % NEXT_TACTICS.length],
    safetyStatus: level === 'LOW' ? 'SAFE' : level === 'MEDIUM' ? 'CAUTION' : 'DANGER',
    safetyNote: 'Nothing personal has been shared. Keep it that way.',
    intelligenceUpdate: [],
    explanation: 'It asks for details only a real official could verify, and shares nothing personal. Scammers usually dodge questions like this.',
    engine: 'demo',
    model: null,
  };
}

/* ---------------- Hand-off from Scam X-Ray ---------------- */

const HANDOFF_KEY = 'scamsathi:scambait-handoff';

export function saveHandoff(message, analysis) {
  try {
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ message, analysis, at: Date.now() }));
  } catch {
    /* storage unavailable: router state still carries it */
  }
}

export function loadHandoff() {
  try {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearHandoff() {
  try {
    sessionStorage.removeItem(HANDOFF_KEY);
  } catch {
    /* ignore */
  }
}

/** Only the parts of an X-Ray result the conversation engine needs. */
export function compactAnalysis(analysis) {
  if (!analysis) return {};
  return {
    riskLevel: analysis.riskLevel,
    riskScore: analysis.riskScore,
    scamCategory: analysis.scamCategory,
    manipulationTactics: (analysis.manipulationTactics || []).map(({ id, name, evidence }) => ({ id, name, evidence })),
  };
}
