/**
 * Bundled copy of the sample scams, used only if GET /api/samples is unreachable.
 * All names, numbers and links are fictional.
 */
export const FALLBACK_SAMPLES = [
  {
    id: 'cbi-digital-arrest',
    title: 'Fake CBI digital arrest',
    channel: 'call_transcript',
    category: 'Digital Arrest Scam',
    message:
      'Caller: Good afternoon, I am Inspector Rajesh Sharma calling from CBI Mumbai cyber crime branch. A parcel booked on your Aadhaar was seized by customs and it contained MDMA drugs and 5 fake passports. A money laundering case has been registered against you and an arrest warrant is issued. You are now under digital arrest. Stay on this video call and do not disconnect. Do not tell your family, this is a matter of national security. To prove your innocence you must transfer your savings to the RBI verification account within 2 hours. The money will be refunded after verification, otherwise officers will reach your house today.',
  },
  {
    id: 'bank-kyc-otp',
    title: 'Bank KYC and OTP theft',
    channel: 'sms',
    category: 'Bank / KYC / OTP Scam',
    message:
      'Dear Customer, your SBI YONO account will be BLOCKED today due to pending KYC update. Update your PAN immediately at http://sbi-kyc-update.top/verify to avoid suspension. Our executive will call you, please share the OTP received to complete verification. - SBI Team',
  },
  {
    id: 'courier-customs',
    title: 'Courier delivery scam',
    channel: 'sms',
    category: 'Courier / Parcel Scam',
    message:
      'India Post: Your package is held at our warehouse due to incomplete address. Pay a redelivery fee of Rs 25 within 12 hours or the parcel will be returned to sender. Update details here: https://indiapost-redelivery.xyz/track',
  },
  {
    id: 'wfh-job',
    title: 'Fake work-from-home job',
    channel: 'whatsapp',
    category: 'Job / Task Scam',
    message:
      'Hello! I am Priya from Amazon HR team. We are hiring part-time work from home. Just like YouTube videos and rate hotels, earn Rs 3000 to 8000 per day. No experience needed. Limited slots available, reply YES today. After joining our Telegram task group, pay a refundable registration fee of Rs 1500 to unlock premium tasks.',
  },
  {
    id: 'investment',
    title: 'Fake investment opportunity',
    channel: 'whatsapp',
    category: 'Investment / Trading Scam',
    message:
      "Congratulations! You have been selected for our exclusive VIP stock trading group run by SEBI-registered experts. Members are getting guaranteed returns of 300% in 30 days. Double your money with zero risk. Only 5 seats left, offer closes tonight. Install our trading app from the link and deposit minimum Rs 10,000 to start. Don't discuss with others, this tip is confidential.",
  },
  {
    id: 'genuine-otp',
    title: 'Genuine bank OTP (safe example)',
    channel: 'sms',
    category: 'No Clear Scam Indicators',
    message:
      '482913 is your OTP for a transaction of Rs 1,250.00 at Swiggy on your HDFC Bank card ending 4421. Valid for 5 minutes. Do not share this OTP with anyone. If not initiated by you, call the number on the back of your card.',
  },
];
