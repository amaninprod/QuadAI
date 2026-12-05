/** Plain-language wording for non-technical users. Technical names stay in "details". */

export const PLAIN_TACTICS = {
  authority_impersonation: {
    label: 'Pretending to be police, bank or government',
    example: '"I am calling from CBI / your bank / customs."',
    tip: 'Hang up and call the office yourself on a number from its official website.',
  },
  fear_induction: {
    label: 'Scaring you with threats',
    example: '"You will be arrested." "Your account will be blocked."',
    tip: 'Real officials never threaten arrest on a call. Stay calm and hang up.',
  },
  artificial_urgency: {
    label: 'Rushing you to act fast',
    example: '"Within 2 hours." "Today itself." "Last warning."',
    tip: 'Slow down. Anything genuine can wait until you have checked.',
  },
  isolation_secrecy: {
    label: 'Telling you to keep it secret',
    example: '"Do not tell your family." "Stay on the video call."',
    tip: 'Tell a family member right away. Secrecy is the biggest scam sign.',
  },
  trust_exploitation: {
    label: 'Pretending to be someone you trust',
    example: '"Hi Ma, this is my new number." "Amazon HR here."',
    tip: 'Call the person back on the number already saved in your phone.',
  },
  financial_pressure: {
    label: 'Asking you to pay money',
    example: '"Pay a small fee." "Transfer to the verification account."',
    tip: 'Never pay to get a job, prize, refund or to "prove" you are innocent.',
  },
  emotional_manipulation: {
    label: 'Playing with your feelings',
    example: '"Your son is in hospital, send money now."',
    tip: 'Pause and check with the person directly before doing anything.',
  },
  credential_harvesting: {
    label: 'Asking for OTP, PIN or passwords',
    example: '"Share the OTP to complete KYC." "Install AnyDesk."',
    tip: 'Never share an OTP, PIN or password. No real bank will ever ask.',
  },
  reward_greed: {
    label: 'Offering something too good to be true',
    example: '"You won a lottery." "Earn ₹5,000 a day." "300% returns."',
    tip: 'If it sounds too good to be true, it is. Do not pay anything to claim it.',
  },
};

export const STRENGTH_WORDS = { HIGH: 'Strong sign', MEDIUM: 'Clear sign', LOW: 'Small sign' };

export const VERDICTS = {
  LOW: {
    title: 'Looks safe',
    sub: 'We did not find scam tricks in this message.',
    banner: 'bg-emerald-500/15 border-emerald-400/40',
    title_color: 'text-emerald-200',
    icon_bg: 'bg-emerald-500',
  },
  MEDIUM: {
    title: 'Be careful',
    sub: 'Some warning signs. Check before you reply, pay or share anything.',
    banner: 'bg-amber-500/15 border-amber-400/40',
    title_color: 'text-amber-200',
    icon_bg: 'bg-amber-500',
  },
  HIGH: {
    title: 'This looks like a scam',
    sub: 'Do not reply, pay or share anything.',
    banner: 'bg-orange-500/15 border-orange-400/50',
    title_color: 'text-orange-200',
    icon_bg: 'bg-orange-500',
  },
  CRITICAL: {
    title: 'This is a scam',
    sub: 'Stop. Do not pay, click any link or share any code.',
    banner: 'bg-red-500/15 border-red-400/50',
    title_color: 'text-red-200',
    icon_bg: 'bg-red-500',
  },
};
