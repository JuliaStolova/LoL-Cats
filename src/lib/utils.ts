/** Small helpers used all over the app. */

/** Joins class names, skipping empty values: cx('a', isOn && 'b') */
export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

/** Random integer in [0, n). */
export const rand = (n: number) => Math.floor(Math.random() * n);

/** Random element of an array. */
export const pick = <T>(arr: readonly T[]): T => arr[rand(arr.length)];

/** Shuffled copy of an array (Fisher–Yates). */
export function shuffle<T>(arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Stable 32-bit string hash (FNV-1a). Same input → same number, on every machine. */
export function hash(s: string): number {
  let x = 2166136261;
  for (const ch of s) {
    x ^= ch.charCodeAt(0);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}

/** Deterministic pseudo-random generator (mulberry32): same seed → same sequence. */
export function seededRandom(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 0.534 → "53%" */
export const pct = (x: number) => Math.round(x * 100) + '%';

/** 125000 ms → "2:05" */
export const mmss = (ms: number) => {
  const t = Math.round(ms / 1000);
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
};

/** Removes Riot's HTML-ish markup from descriptions (keeps line breaks and list bullets). */
export const cleanText = (s = '') =>
  s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li>/gi, '\n• ')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^}]*\}\}/g, '…')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
