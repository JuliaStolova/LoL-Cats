/**
 * "The average player of your rank and role" — measured, not guessed.
 *
 * Numbers come from /api/builds?op=bench, which the crawler fills from real ranked Solo/Duo
 * games (all 10 players of every game). Riot publishes no such averages, so this is the most
 * official data available: Riot's own match records, averaged by us.
 *
 * If a rank group doesn't have enough games yet we fall back to all ranks together (and say so).
 * If even that is missing, there is no benchmark and the UI hides rank comparisons.
 */
import type { RiotPosition } from '@/lib/game-data/types';
import type { RankGroupFilter } from '@/lib/stats/rank-groups';
import type { BenchResponse, RoleBenchmark } from '@/lib/stats/types';

/** Fewer player-games than this and we don't trust the average. */
export const MIN_BENCH_GAMES = 100;

export type MetricKey = Exclude<keyof RoleBenchmark, 'games'>;

export interface Benchmark {
  values: RoleBenchmark;
  /** "group" = the player's own rank group; "all" = all ranks (fallback). */
  scope: 'group' | 'all';
  group: RankGroupFilter;
  /** Player-games the average is based on. */
  games: number;
}

export type Benchmarks = Partial<Record<RiotPosition, Benchmark>>;

/** Picks the best available benchmark for every role. */
export function resolveBenchmarks(
  group: RankGroupFilter,
  own: BenchResponse | null,
  all: BenchResponse | null,
): Benchmarks {
  const out: Benchmarks = {};
  for (const role of ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const) {
    const g = own?.roles[role];
    const a = all?.roles[role];
    if (g && g.games >= MIN_BENCH_GAMES)
      out[role] = { values: g, scope: group === 'ALL' ? 'all' : 'group', group, games: g.games };
    else if (a && a.games >= MIN_BENCH_GAMES) out[role] = { values: a, scope: 'all', group: 'ALL', games: a.games };
  }
  return out;
}

const pct = (v: number) => Math.round(v * 100) + '%';

export interface Metric {
  k: MetricKey;
  label: string;
  fmt: (v: number) => string;
  /** Lower is better (deaths). */
  lower?: boolean;
}

/** What we compare against the average player of the same rank & role. */
export const METRICS: Metric[] = [
  { k: 'csm', label: 'CS per minute', fmt: (v) => v.toFixed(1) },
  { k: 'cs10', label: 'CS at 10 minutes', fmt: (v) => String(Math.round(v)) },
  { k: 'gpm', label: 'Gold per minute', fmt: (v) => String(Math.round(v)) },
  { k: 'dmgm', label: 'Damage per minute', fmt: (v) => String(Math.round(v)) },
  { k: 'share', label: 'Share of team damage', fmt: pct },
  { k: 'kp', label: 'Kill participation', fmt: pct },
  { k: 'kda', label: 'KDA', fmt: (v) => v.toFixed(2) },
  { k: 'deaths', label: 'Deaths per game', fmt: (v) => v.toFixed(1), lower: true },
  { k: 'vism', label: 'Vision score per minute', fmt: (v) => v.toFixed(2) },
  { k: 'cw', label: 'Control wards per game', fmt: (v) => v.toFixed(1) },
];
