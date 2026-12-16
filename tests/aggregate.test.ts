import { describe, expect, it } from 'vitest';
import { addRecord, emptyTotals, maxOrder, mergeTotals } from '@/server/stats/aggregate';
import { PRIOR, rankOptions, recommend, smoothedWinRate } from '@/server/stats/recommend';
import type { GameRecord } from '@/server/stats/record';

const rec = (over: Partial<GameRecord> = {}): GameRecord => ({
  t: 0,
  v: '16.24',
  w: 1,
  pid: 'x',
  c: 1,
  r: 'MIDDLE',
  it: [3031, 3094, 3036],
  bo: 3006,
  ru: null,
  sp: [4, 14],
  x: { csm: 7, cs10: 70, gpm: 420, dmgm: 700, share: 0.25, kp: 0.5, kda: 3, deaths: 4, vism: 0.8, cw: 2 },
  ...over,
});

describe('maxOrder', () => {
  it('reads which ability was maxed first, second, third', () => {
    expect(maxOrder('QWEQQRQWQWRWWEEREE')).toBe('Q>W>E');
    expect(maxOrder('QWE')).toBeNull(); // too short to know
  });
});

describe('totals', () => {
  it('counts games, wins and boots', () => {
    const A = emptyTotals();
    addRecord(A, rec({ w: 1 }));
    addRecord(A, rec({ w: 0 }));
    expect(A.g).toBe(2);
    expect(A.w).toBe(1);
    expect(A.bo['3006']).toEqual([2, 1]);
  });

  it('merges totals from several rank groups', () => {
    const a = emptyTotals();
    const b = emptyTotals();
    addRecord(a, rec());
    addRecord(b, rec({ w: 0 }));
    const m = mergeTotals([a, b, null]);
    expect(m.g).toBe(2);
    expect(m.it['3031']).toEqual([2, 1]);
  });
});

describe('win rate smoothing', () => {
  it('pulls tiny samples towards 50%', () => {
    expect(smoothedWinRate(1, 1)).toBeCloseTo((1 + PRIOR / 2) / (1 + PRIOR));
    expect(smoothedWinRate(1, 1)).toBeLessThan(0.6);
    expect(smoothedWinRate(600, 1000)).toBeCloseTo(0.6, 2);
  });

  it('ignores options picked in too few games (5 games or 3% of all games)', () => {
    // "a" won 6 of 6 games, but 6 < 3% of 500 games, so it can't be recommended
    const r = rankOptions({ a: [6, 6], b: [400, 220] }, 500);
    expect(r.best.map((e) => e.k)).toEqual(['b']);
    expect(r.popular?.k).toBe('b');
  });

  it('builds a recommendation with boots', () => {
    const A = emptyTotals();
    for (let i = 0; i < 30; i++) addRecord(A, rec({ w: i % 2 ? 1 : 0 }));
    const out = recommend(A, { group: 'ALL', role: 'MIDDLE', who: 'all', patch: '16.24' })!;
    expect(out.core.map((c) => c.id)).toEqual([3031, 3094, 3036]);
    expect(out.boots.best[0]).toMatchObject({ id: 3006, g: 30, wr: 0.5 });
  });
});
