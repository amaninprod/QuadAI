import { ShieldCheck, ShieldAlert, AlertTriangle, Siren } from 'lucide-react';

/** Visual language for each risk level. Colour is always paired with an icon and a text label. */
export const RISK_STYLES = {
  LOW: {
    label: 'Low risk',
    headline: 'No strong scam signals',
    icon: ShieldCheck,
    color: '#34d399',
    text: 'text-emerald-300',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    ring: 'ring-emerald-500/30',
  },
  MEDIUM: {
    label: 'Medium risk',
    headline: 'Be careful: verify before acting',
    icon: AlertTriangle,
    color: '#facc15',
    text: 'text-yellow-300',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    ring: 'ring-yellow-500/30',
  },
  HIGH: {
    label: 'High risk',
    headline: 'Likely a scam attempt',
    icon: ShieldAlert,
    color: '#fb923c',
    text: 'text-orange-300',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/30',
    ring: 'ring-orange-500/30',
  },
  CRITICAL: {
    label: 'Critical risk',
    headline: 'Stop. This matches a known scam pattern',
    icon: Siren,
    color: '#f87171',
    text: 'text-red-300',
    bg: 'bg-red-500/10',
    border: 'border-red-500/30',
    ring: 'ring-red-500/30',
  },
};

export const SEVERITY_STYLES = {
  HIGH: { label: 'High severity', dots: 3, text: 'text-red-300', bg: 'bg-red-500/10', border: 'border-red-500/30', mark: 'bg-red-500/25 decoration-red-400' },
  MEDIUM: { label: 'Medium severity', dots: 2, text: 'text-orange-300', bg: 'bg-orange-500/10', border: 'border-orange-500/30', mark: 'bg-orange-500/20 decoration-orange-400' },
  LOW: { label: 'Low severity', dots: 1, text: 'text-yellow-300', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', mark: 'bg-yellow-500/15 decoration-yellow-400' },
};

export const CHANNELS = [
  { id: 'auto', label: 'Auto-detect' },
  { id: 'sms', label: 'SMS' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'email', label: 'Email' },
  { id: 'call_transcript', label: 'Call transcript' },
];

export const CATEGORY_HINTS = [
  'Let AI identify it',
  'Digital Arrest Scam',
  'Bank / KYC / OTP Scam',
  'Courier / Parcel Scam',
  'Job / Task Scam',
  'Investment / Trading Scam',
  'Lottery / Prize / Refund Scam',
  'Family Emergency / Impersonation Scam',
  'Remote Access / Tech Support Scam',
];

export const CHANNEL_LABELS = Object.fromEntries(CHANNELS.map((c) => [c.id, c.label]));
