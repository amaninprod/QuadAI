/**
 * Plain-language fallback advice, used when the AI is unavailable and to fill
 * any gaps in the AI's answer. Shared by the browser and the server.
 */
import { SCAM_TYPES } from './tactics.js';

export const DEFAULT_SAY_THIS = 'I will call back on the official number myself. Goodbye.';

export const HELPLINE_STEP = 'Call 1930 (National Cyber Crime Helpline) or report at cybercrime.gov.in.';

/** @param {'safe'|'caution'|'danger'} level */
export function defaultSummary(level, scamType = 'other') {
  if (level === 'danger') {
    const type = SCAM_TYPES[scamType] && scamType !== 'none' ? SCAM_TYPES[scamType] : SCAM_TYPES.other;
    return `This sounds like a ${type}. Do not send money or share any codes.`;
  }
  if (level === 'caution') return 'There are warning signs. Do not share any codes or send money until you have checked.';
  return 'No warning signs so far.';
}

/** @param {'safe'|'caution'|'danger'} level */
export function defaultNextSteps(level) {
  if (level === 'danger') {
    return [
      'Hang up now. Do not send money or share any OTP or PIN.',
      'Call someone you trust and tell them what happened.',
      HELPLINE_STEP,
    ];
  }
  if (level === 'caution') {
    return [
      'Do not share OTPs, PINs or bank details.',
      'Hang up and call back on an official number you look up yourself.',
      'Talk to someone you trust before doing anything.',
    ];
  }
  return ['Stay careful. Never share an OTP or PIN on a call.'];
}
