import type { Tone } from '@/components/ui/Pill';

/** "5m ago", "3h ago", "2d ago" */
export const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago';
};
/** 1234 → "1.2k" */
export const num = (n: number, d = 1) => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n.toFixed(d).replace(/\.0$/, ''));
export const scoreTone = (s: number): Tone => (s >= 75 ? 'good' : s >= 50 ? 'violet' : 'bad');
export const scoreWord = (s: number) =>
  s >= 85 ? 'Purr-fect game' : s >= 70 ? 'Great' : s >= 55 ? 'Solid' : s >= 40 ? 'Meh' : 'Rough game';
export const TIER_TONE: Record<string, string> = {
  IRON: '#7c6f6a',
  BRONZE: '#a0613c',
  SILVER: '#8f9bb3',
  GOLD: '#d4a017',
  PLATINUM: '#2fb3a7',
  EMERALD: '#10b981',
  DIAMOND: '#5b8def',
  MASTER: '#a855f7',
  GRANDMASTER: '#e11d48',
  CHALLENGER: '#f59e0b',
};
export const BLUE = '#3b82f6';
export const RED = '#e11d48';
