/**
 * JSON shapes returned by /api/builds. Shared by the server (which builds them)
 * and the browser (which shows them). See docs/crawler.md for how the numbers are collected.
 */
import type { RiotPosition } from '@/lib/game-data/types';
import type { RankGroupFilter, RankGroupId } from './rank-groups';

/** One option (an item, a rune page…) with its games, win rate and pick rate. */
export interface StatOption<T = number> {
  id: T;
  /** Games in which this option was picked. */
  g: number;
  /** Win rate 0–1. */
  wr: number;
  /** Share of all games 0–1. */
  pick: number;
}

export interface BestAndPopular<T = number> {
  /** Highest (smoothed) win rate among options picked often enough. */
  best: StatOption<T>[];
  /** The most picked option, whatever its win rate. */
  popular: StatOption<T> | null;
}

export interface CoreItem {
  id: number;
  g: number;
  wr: number | null;
  pick: number;
  alts: StatOption[];
}

export interface SkillStats {
  /** Max order like "Q>E>W". */
  order: string;
  g: number;
  wr: number;
  pick: number;
  /** First 15 level-ups, e.g. "QWEQQRQEQEREEWW". */
  seq: string | null;
  /** First three skills, e.g. "QEW". */
  first: string | null;
  alt: { order: string; g: number; wr: number } | null;
  popular: { order: string; g: number; wr: number } | null;
}

export interface BuildRecommendation {
  group: RankGroupFilter;
  role: RiotPosition;
  who: 'all' | 'best';
  patch: string | null;
  games: number;
  wr: number;
  /** Games that also had a timeline (starting items, skill order). */
  timelineGames: number;
  core: CoreItem[];
  popularPath: { ids: number[]; g: number; wr: number; pick: number } | null;
  late: StatOption[];
  boots: BestAndPopular;
  start: BestAndPopular<number[]>;
  runes: BestAndPopular<number[]>;
  spells: BestAndPopular<number[]>;
  skills: SkillStats | null;
}

export interface ChampionStatsResponse {
  id: number;
  patch: string | null;
  /** True when the current patch had too few games and the previous patch is shown. */
  previous: boolean;
  /** Games per rank group and lane on the current patch. */
  coverage: Partial<Record<RankGroupId, Partial<Record<RiotPosition, { all: number; best: number }>>>>;
  rec: BuildRecommendation | null;
}

/** Average player of one role, measured from collected ranked games. */
export interface RoleBenchmark {
  games: number;
  /** Creep score per minute. */
  csm: number;
  /** CS at 10 minutes (null when not enough data). */
  cs10: number | null;
  gpm: number;
  /** Damage to champions per minute. */
  dmgm: number;
  /** Share of team damage 0–1. */
  share: number;
  /** Kill participation 0–1. */
  kp: number;
  kda: number;
  deaths: number;
  /** Vision score per minute. */
  vism: number;
  /** Control wards placed per game. */
  cw: number;
}

export interface BenchResponse {
  group: RankGroupFilter;
  patches: (string | null)[];
  roles: Partial<Record<RiotPosition, RoleBenchmark>>;
}

export interface CrawlerStatus {
  lastRun: number | null;
  totals: { games?: number; records?: number; seeds?: number };
  perGroup: Partial<Record<RankGroupId, number>>;
  regions: string[];
  lastErrors: string[];
  heartbeat: unknown;
}
