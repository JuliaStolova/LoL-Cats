'use client';

/**
 * Browser helpers for /api/builds: fetch once, cache, and expose a React hook.
 *
 *   const stats = useBuildStats(champ, 'GOLD_PLAT', 'mid', 'all');
 *   if (stats.status === 'ok') stats.data.rec.core …
 */
import { useEffect, useState } from 'react';
import { POSITION_OF } from '@/lib/game-data/roles';
import type { Champion, Role } from '@/lib/game-data/types';
import { MIN_STATS_GAMES, RANK_GROUPS, groupOfTier, type RankGroupFilter } from './rank-groups';
import type { BenchResponse, ChampionStatsResponse } from './types';

/** Rank group choices for the pickers, including "All ranks". */
export const RANK_CHOICES: { id: RankGroupFilter; label: string; color?: string }[] = [
  { id: 'ALL', label: 'All ranks' },
  ...RANK_GROUPS.map((g) => ({ id: g.id, label: g.label, color: g.color })),
];

/** Old saved choices used single ranks ("GOLD", "IRON_BRONZE"…): map them to their group. */
export function normalizeGroup(id: unknown): RankGroupFilter {
  const s = String(id ?? '');
  if (RANK_CHOICES.some((b) => b.id === s)) return s as RankGroupFilter;
  return groupOfTier(s.split('_')[0]) ?? 'ALL';
}

const cache = new Map<string, Promise<unknown>>();

async function getJson<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    const p = fetch(url).then(async (r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
    p.catch(() => cache.delete(url)); // don't cache failures
    cache.set(url, p);
  }
  return cache.get(url) as Promise<T>;
}

export const loadChampionStats = (champ: Champion, group: RankGroupFilter, role: Role, who: 'all' | 'best' = 'all') =>
  getJson<ChampionStatsResponse>(
    '/api/builds?' + new URLSearchParams({ op: 'champ', id: champ.key, group, role: POSITION_OF[role], who }),
  );

export const loadBenchmarks = (group: RankGroupFilter) =>
  getJson<BenchResponse>('/api/builds?' + new URLSearchParams({ op: 'bench', group }));

export type BuildStatsState =
  | { status: 'loading' }
  | { status: 'unavailable' }
  /** Some games, but fewer than MIN_STATS_GAMES. */
  | { status: 'thin'; data: ChampionStatsResponse }
  | { status: 'ok'; data: ChampionStatsResponse };

export function useBuildStats(
  champ: Champion | null,
  group: RankGroupFilter,
  role: Role,
  who: 'all' | 'best' = 'all',
): BuildStatsState {
  // The result is stored together with the request it answers. When the inputs change,
  // the stored result no longer matches, so we report 'loading' without an extra setState.
  const key = champ ? [champ.key, group, role, who].join('|') : '';
  const [result, setResult] = useState<{ key: string; state: BuildStatsState } | null>(null);
  useEffect(() => {
    if (!champ) return;
    let alive = true;
    loadChampionStats(champ, group, role, who).then(
      (data) =>
        alive &&
        setResult({ key, state: { status: data.rec && data.rec.games >= MIN_STATS_GAMES ? 'ok' : 'thin', data } }),
      () => alive && setResult({ key, state: { status: 'unavailable' } }),
    );
    return () => {
      alive = false;
    };
  }, [champ, group, role, who, key]);
  return result?.key === key ? result.state : { status: 'loading' };
}

/** Measured rank averages, or null while loading / unavailable. */
export function useBenchmarks(group: RankGroupFilter): BenchResponse | null | 'unavailable' {
  const [result, setResult] = useState<{ group: RankGroupFilter; data: BenchResponse | 'unavailable' } | null>(null);
  useEffect(() => {
    let alive = true;
    loadBenchmarks(group).then(
      (d) => alive && setResult({ group, data: d }),
      () => alive && setResult({ group, data: 'unavailable' }),
    );
    return () => {
      alive = false;
    };
  }, [group]);
  return result?.group === group ? result.data : null;
}
