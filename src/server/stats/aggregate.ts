/**
 * Running totals. For every option (an item, a rune page…) we keep [games, wins].
 * One Totals object exists per champion + rank group + role (+ "all" or "best players").
 */
import type { GameRecord } from './record';

/** option → [games, wins] */
export type Counts = Record<string, [number, number]>;

export interface Totals {
  /** games */
  g: number;
  /** wins */
  w: number;
  /** games that had a timeline */
  tg: number;
  /** every finished item */
  it: Counts;
  /** 1st / 2nd / 3rd finished item */
  s1: Counts;
  s2: Counts;
  s3: Counts;
  /** first three items together, "id-id-id" */
  path: Counts;
  bo: Counts;
  /** full rune page "a.b.c…" */
  ru: Counts;
  /** keystone */
  ks: Counts;
  /** summoner spells "a,b" */
  sp: Counts;
  /** starting items "a,b" */
  st: Counts;
  /** skill max order "Q>E>W" */
  so: Counts;
  /** max order + first 15 level-ups "Q>E>W|QWEQQ…" */
  sq: Counts;
  /** first three skills "QEW" */
  f3: Counts;
}

type CountKey = Exclude<keyof Totals, 'g' | 'w' | 'tg'>;
const COUNT_KEYS: CountKey[] = ['it', 's1', 's2', 's3', 'path', 'bo', 'ru', 'ks', 'sp', 'st', 'so', 'sq', 'f3'];

export const emptyTotals = (): Totals => ({
  g: 0,
  w: 0,
  tg: 0,
  it: {},
  s1: {},
  s2: {},
  s3: {},
  path: {},
  bo: {},
  ru: {},
  ks: {},
  sp: {},
  st: {},
  so: {},
  sq: {},
  f3: {},
});

function bump(counts: Counts, key: string | number | null | undefined, win: number) {
  if (key == null || key === '') return;
  const e = (counts[key] ??= [0, 0]);
  e[0]++;
  e[1] += win;
}

/** "QWEQQRQEQ…" → "Q>E>W" (which basic skill reached level 5 first). Null when too short. */
export function maxOrder(seq: string): string | null {
  const n: Record<string, number> = { Q: 0, W: 0, E: 0 };
  const done: string[] = [];
  for (const ch of seq) if (ch in n && ++n[ch] === 5) done.push(ch);
  for (const k of ['Q', 'W', 'E']) if (!done.includes(k)) done.push(k);
  return seq.length >= 11 ? done.join('>') : null;
}

export function addRecord(A: Totals, r: GameRecord) {
  A.g++;
  A.w += r.w;
  new Set(r.it).forEach((id) => bump(A.it, id, r.w));
  if (r.it[0]) bump(A.s1, r.it[0], r.w);
  if (r.it[1]) bump(A.s2, r.it[1], r.w);
  if (r.it[2]) bump(A.s3, r.it[2], r.w);
  if (r.it.length >= 3) bump(A.path, r.it.slice(0, 3).join('-'), r.w);
  bump(A.bo, r.bo, r.w);
  if (r.ru) {
    bump(A.ru, r.ru.join('.'), r.w);
    bump(A.ks, r.ru[1], r.w);
  }
  bump(A.sp, r.sp.join(','), r.w);
  if (r.sk != null) {
    A.tg++;
    if (r.st?.length) bump(A.st, r.st.join(','), r.w);
    const mo = maxOrder(r.sk);
    if (mo) {
      bump(A.so, mo, r.w);
      bump(A.sq, mo + '|' + r.sk.slice(0, 15), r.w);
    }
    if (r.sk.length >= 3) bump(A.f3, r.sk.slice(0, 3), r.w);
  }
}

/** Max options kept per list. Rare options are dropped so blobs stay small. */
const LIMITS: Partial<Record<CountKey, number>> = {
  s1: 40,
  s2: 40,
  s3: 40,
  path: 80,
  ru: 60,
  sp: 20,
  st: 30,
  sq: 40,
  f3: 12,
  it: 150,
};

export function prune(A: Totals) {
  for (const [k, max] of Object.entries(LIMITS) as [CountKey, number][]) {
    const entries = Object.entries(A[k]);
    if (entries.length > max * 1.5) A[k] = Object.fromEntries(entries.sort((a, b) => b[1][0] - a[1][0]).slice(0, max));
  }
}

/** Adds several totals together (e.g. all rank groups). */
export function mergeTotals(list: (Totals | null | undefined)[]): Totals {
  const A = emptyTotals();
  for (const x of list) {
    if (!x) continue;
    A.g += x.g;
    A.w += x.w;
    A.tg += x.tg;
    for (const k of COUNT_KEYS)
      for (const [o, [g, w]] of Object.entries(x[k] ?? {})) {
        const e = (A[k][o] ??= [0, 0]);
        e[0] += g;
        e[1] += w;
      }
  }
  return A;
}
