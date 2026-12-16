/**
 * Picks the recommended build from running totals.
 *
 * Rule: among options picked often enough, take the one with the highest win rate. The win rate
 * is "smoothed" — every option starts as if it had PRIOR games at 50% — so an item with 3 games
 * and 3 wins can't beat an item with 900 games at 54%.
 */
import type { BestAndPopular, BuildRecommendation, CoreItem, StatOption } from '@/lib/stats/types';
import type { Counts, Totals } from './aggregate';

export const PRIOR = 10;
export const smoothedWinRate = (wins: number, games: number) => (wins + PRIOR / 2) / (games + PRIOR);

interface Ranked {
  k: string;
  g: number;
  w: number;
  wr: number;
  pick: number;
  s: number;
}

interface RankOptions {
  /** Minimum games… */
  min?: number;
  /** …or this share of all games, whichever is larger. */
  share?: number;
  top?: number;
  skip?: (key: string) => boolean;
}

export function rankOptions(
  counts: Counts | undefined,
  total: number,
  { min = 5, share = 0.03, top = 4, skip }: RankOptions = {},
) {
  const need = Math.max(min, Math.ceil(total * share));
  const all: Ranked[] = Object.entries(counts ?? {})
    .filter(([k]) => !skip?.(k))
    .map(([k, [g, w]]) => ({ k, g, w, wr: w / g, pick: g / Math.max(1, total), s: smoothedWinRate(w, g) }));
  let ok = all.filter((e) => e.g >= need);
  if (!ok.length) ok = all.filter((e) => e.g >= Math.min(need, 3));
  return {
    best: [...ok].sort((a, b) => b.s - a.s || b.g - a.g).slice(0, top),
    popular: [...all].sort((a, b) => b.g - a.g)[0] ?? null,
  };
}

const toOption = <T>(e: Ranked, parse: (k: string) => T): StatOption<T> => ({
  id: parse(e.k),
  g: e.g,
  wr: e.wr,
  pick: e.pick,
});
const num = (k: string) => Number(k);
const list = (sep: string) => (k: string) => k.split(sep).map(Number);

function pack<T>(r: ReturnType<typeof rankOptions>, parse: (k: string) => T): BestAndPopular<T> {
  return { best: r.best.map((e) => toOption(e, parse)), popular: r.popular ? toOption(r.popular, parse) : null };
}

type Meta = Pick<BuildRecommendation, 'group' | 'role' | 'who' | 'patch'>;

export function recommend(A: Totals | null, meta: Meta): BuildRecommendation | null {
  if (!A || !A.g) return null;
  const total = A.g;

  // Core: the best first-three-items path, with the best alternatives for each slot.
  const paths = rankOptions(A.path, total, { min: 5, share: 0.02, top: 3 });
  let core: CoreItem[];
  if (paths.best.length) {
    const ids = paths.best[0].k.split('-').map(Number);
    core = ids.map((id, i) => {
      const slot = [A.s1, A.s2, A.s3][i];
      const [g, w] = slot?.[id] ?? [0, 0];
      const alts = rankOptions(slot, total, { top: 4, skip: (k) => Number(k) === id }).best.slice(0, 2);
      return { id, g, wr: g ? w / g : null, pick: g / total, alts: alts.map((e) => toOption(e, num)) };
    });
  } else {
    core = [A.s1, A.s2, A.s3]
      .map((s) => rankOptions(s, total, { top: 3 }))
      .filter((r) => r.best.length)
      .map((r) => ({ ...toOption(r.best[0], num), alts: r.best.slice(1, 3).map((e) => toOption(e, num)) }));
  }
  const coreIds = new Set(core.map((c) => c.id));
  const late = rankOptions(A.it, total, { top: 6, share: 0.04, skip: (k) => coreIds.has(Number(k)) }).best.map((e) =>
    toOption(e, num),
  );

  const tg = A.tg;
  const so = rankOptions(A.so, tg, { min: 3, top: 2 });
  let skills: BuildRecommendation['skills'] = null;
  if (so.best.length) {
    const order = so.best[0].k;
    const seqs = Object.entries(A.sq)
      .filter(([k]) => k.startsWith(order + '|'))
      .sort((a, b) => b[1][0] - a[1][0]);
    const f3 = rankOptions(A.f3, tg, { min: 2, top: 1 });
    skills = {
      order,
      g: so.best[0].g,
      wr: so.best[0].wr,
      pick: so.best[0].pick,
      seq: seqs[0]?.[0].split('|')[1] ?? null,
      first: f3.best[0]?.k ?? null,
      alt: so.best[1] ? { order: so.best[1].k, g: so.best[1].g, wr: so.best[1].wr } : null,
      popular:
        so.popular && so.popular.k !== order ? { order: so.popular.k, g: so.popular.g, wr: so.popular.wr } : null,
    };
  }

  return {
    ...meta,
    games: total,
    wr: A.w / total,
    timelineGames: tg,
    core,
    popularPath: paths.popular
      ? {
          ids: paths.popular.k.split('-').map(Number),
          g: paths.popular.g,
          wr: paths.popular.wr,
          pick: paths.popular.pick,
        }
      : null,
    late,
    boots: pack(rankOptions(A.bo, total, { top: 3 }), num),
    start: pack(rankOptions(A.st, tg, { min: 3, top: 2 }), list(',')),
    runes: pack(rankOptions(A.ru, total, { min: 5, share: 0.02, top: 3 }), list('.')),
    spells: pack(rankOptions(A.sp, total, { top: 2 }), list(',')),
    skills,
  };
}
