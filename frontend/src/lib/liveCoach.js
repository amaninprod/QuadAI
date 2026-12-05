/**
 * Safe, pre-written coaching lines. Used to turn a regular /api/analyze result into live
 * coaching when the dedicated /api/live/coach endpoint is unavailable.
 * Lines expose an impostor or end the call; none of them prolong the conversation or reveal anything.
 */

const ASK_BY_TACTIC = {
  authority_impersonation: 'What is your full name, badge number and office landline? I will call your office back myself.',
  fear_induction: 'Please send the notice by official post. I will visit the police station in person with my family.',
  artificial_urgency: 'Why can this not wait until I verify it with the official office?',
  isolation_secrecy: 'I am adding my son to this call. Please explain everything to him.',
  trust_exploitation: 'I will call you back on the number saved in my phone.',
  financial_pressure: 'I will only pay in person at the official office, with a printed receipt.',
  emotional_manipulation: 'Let me call you back on your usual number in five minutes.',
  credential_harvesting: 'I will visit my bank branch in person instead. Which branch are you from?',
  reward_greed: 'Please send the offer from an official company email. I will check it on the website.',
};

const DO_NOT_BY_TACTIC = {
  credential_harvesting: 'Do not share any OTP, PIN, CVV or password, and do not install any app.',
  financial_pressure: 'Do not send money, pay any fee or scan any QR code.',
  isolation_secrecy: 'Do not stay alone on this call. Tell a family member right now.',
  authority_impersonation: 'Do not trust the caller ID, uniform or ID card shown on video. They can be faked.',
  fear_induction: 'Do not panic. Real police never arrest anyone over a phone or video call.',
  artificial_urgency: 'Do not rush. A real officer will give you time to verify.',
  reward_greed: 'Do not pay anything to receive a prize, job or refund.',
};

const EXIT_LINE = 'I will verify this by calling the official number myself. I am ending this call now. Goodbye.';

const ALERTS = {
  CRITICAL: 'This matches a known scam pattern. Do not pay or share anything. End the call.',
  HIGH: 'Strong scam warning signs. Do not pay or share anything.',
  MEDIUM: 'Some warning signs. Verify before you do anything.',
  LOW: 'No strong warning signs yet. Keep listening and never share codes.',
};

export function coachFromAnalysis(analysis) {
  const level = analysis.riskLevel;
  const ids = (analysis.manipulationTactics || []).map((t) => t.id);
  const ask = [...new Set(ids.map((id) => ASK_BY_TACTIC[id]).filter(Boolean))].slice(0, 3);
  const doNot = [...new Set(ids.map((id) => DO_NOT_BY_TACTIC[id]).filter(Boolean))].slice(0, 3);
  const hangUp = level === 'HIGH' || level === 'CRITICAL';

  let sayThis = 'Sorry, who is calling, and from which office?';
  if (hangUp) sayThis = EXIT_LINE;
  else if (level === 'MEDIUM') sayThis = ask[0] || ASK_BY_TACTIC.authority_impersonation;

  return {
    ...analysis,
    alert: ALERTS[level] || ALERTS.LOW,
    sayThis,
    askThis: ask.length ? ask : ['Who is calling, and what is your official office number?'],
    doNot: doNot.length ? doNot : ['Do not share OTPs, PINs, Aadhaar or bank details on a call.'],
    shouldHangUp: hangUp,
    coachSource: 'fallback',
  };
}

/** A scripted scam call for demos. Clearly labelled in the UI as a simulation. */
export const DEMO_CALL = [
  { speaker: 'Caller', text: 'Hello, am I speaking with Mr. Sharma? This is Inspector Vikram Rathore from the Mumbai Cyber Crime Branch.' },
  { speaker: 'You', text: 'Yes, this is Sharma. What is this about?' },
  { speaker: 'Caller', text: 'A FedEx parcel in your name was seized at Mumbai airport. It contains five fake passports and two hundred grams of MDMA drugs.' },
  { speaker: 'Caller', text: 'Your Aadhaar is linked to a money laundering case. An arrest warrant has been issued by the CBI.' },
  { speaker: 'You', text: 'What? I have not sent any parcel.' },
  { speaker: 'Caller', text: 'Sir, you are now under digital arrest. Do not disconnect this call and do not tell anyone in your family. This is a matter of national security.' },
  { speaker: 'Caller', text: 'To prove your innocence, you must transfer your savings to the RBI verification account within one hour. It will be refunded after the investigation.' },
  { speaker: 'Caller', text: 'Also share the OTP you will receive now, so we can verify your bank account.' },
];

export function demoLineToText(line) {
  return `${line.speaker}: ${line.text}`;
}

/**
 * How the scripted demo caller reacts to what the user says. Real scammers dodge every
 * verification step and escalate threats when you try to leave, so each reply shows why
 * the coach's questions work. The order matters: ending the call is checked first.
 */
const CALLER_REPLIES = [
  {
    match: /goodbye|good bye|ending (this|the) call|hang(ing)? up|disconnect|bye|अलविदा|कॉल (काट|बंद)|फ़ोन रख/i,
    text: 'Sir, do not disconnect! If you cut this call, the arrest team will reach your house in thirty minutes!',
    endsCall: true,
  },
  {
    match: /badge|employee|full name|id number|officer number|बैज|नाम|आईडी/i,
    text: 'My badge number is not your concern. I am a senior officer. Just follow my instructions and stay on the call.',
  },
  {
    match: /landline|office|call (you )?back|official number|which (department|branch)|दफ़्तर|दफ्तर|ऑफिस|लैंडलाइन|वापस/i,
    text: 'You cannot call back. This is a confidential CBI line. Disconnecting will be treated as non-cooperation.',
  },
  {
    match: /notice|written|writing|post|police station|in person|visit|नोटिस|लिखित|थाने/i,
    text: 'There is no time for paperwork. The warrant is already issued. You must transfer the money within one hour.',
  },
  {
    match: /son|daughter|family|husband|wife|brother|adding|बेटा|बेटी|परिवार|पति|पत्नी/i,
    text: 'No! Do not involve your family. This is a matter of national security. They can also be arrested.',
  },
  {
    match: /bank|branch|बैंक|ब्रांच/i,
    text: 'Your bank officials are also under investigation. Do not go to the branch. Deal only with me.',
  },
  {
    match: /otp|pin|password|ओटीपी|पिन/i,
    text: 'The OTP is only for verification. Share it quickly, time is running out.',
  },
  {
    match: /receipt|pay|money|transfer|पैसे|भुगतान/i,
    text: 'There is no receipt in a secret investigation. Just transfer the amount to the account I give you.',
  },
];

const DEFAULT_CALLER_REPLY = 'Stop wasting time, sir. Transfer the money now or face arrest today.';

export const DEMO_NUDGE = 'Hello? Are you still there? Your time is running out. Transfer the money now.';

export function callerReplyFor(userLine) {
  const reply = CALLER_REPLIES.find((r) => r.match.test(userLine));
  return reply ? { text: reply.text, endsCall: Boolean(reply.endsCall) } : { text: DEFAULT_CALLER_REPLY, endsCall: false };
}
