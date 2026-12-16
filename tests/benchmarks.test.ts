import { describe, expect, it } from 'vitest';
import { MIN_BENCH_GAMES, resolveBenchmarks } from '@/lib/match-analysis/benchmarks';
import type { BenchResponse } from '@/lib/stats/types';
import { roleBench } from './fixtures';

const resp = (group: BenchResponse['group'], games: number): BenchResponse => ({
  group,
  patches: ['16.24'],
  roles: { TOP: roleBench({ games }) },
});

describe('resolveBenchmarks', () => {
  it("uses the player's own rank group when it has enough games", () => {
    const b = resolveBenchmarks('GOLD_PLAT', resp('GOLD_PLAT', MIN_BENCH_GAMES), resp('ALL', 5000));
    expect(b.TOP).toMatchObject({ scope: 'group', group: 'GOLD_PLAT', games: MIN_BENCH_GAMES });
  });

  it('falls back to all ranks when the group is too small', () => {
    const b = resolveBenchmarks('MASTER_PLUS', resp('MASTER_PLUS', MIN_BENCH_GAMES - 1), resp('ALL', 5000));
    expect(b.TOP).toMatchObject({ scope: 'all', group: 'ALL', games: 5000 });
  });

  it('returns nothing rather than a tiny sample', () => {
    const b = resolveBenchmarks('MASTER_PLUS', resp('MASTER_PLUS', 6), resp('ALL', 40));
    expect(b.TOP).toBeUndefined();
  });
});
