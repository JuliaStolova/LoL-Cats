/**
 * Rank groups used by the build statistics and the rank averages.
 * Shared by the crawler (server) and the wiki / match history (browser).
 */
export const RANK_GROUPS = [
  {
    id: 'IRON_SILVER',
    label: 'Iron–Silver',
    short: 'Iron–Silver',
    tiers: ['SILVER', 'BRONZE', 'IRON'],
    color: '#8f9bb3',
    apex: false,
  },
  {
    id: 'GOLD_PLAT',
    label: 'Gold–Platinum',
    short: 'Gold–Plat',
    tiers: ['PLATINUM', 'GOLD'],
    color: '#d4a017',
    apex: false,
  },
  {
    id: 'EMERALD_DIAMOND',
    label: 'Emerald–Diamond',
    short: 'Emerald–Dia',
    tiers: ['DIAMOND', 'EMERALD'],
    color: '#10b981',
    apex: false,
  },
  {
    id: 'MASTER_PLUS',
    label: 'Master+',
    short: 'Master+',
    tiers: ['CHALLENGER', 'GRANDMASTER', 'MASTER'],
    color: '#a855f7',
    apex: true,
  },
] as const;

export type RankGroupId = (typeof RANK_GROUPS)[number]['id'];
/** A rank group, or every group together. */
export type RankGroupFilter = RankGroupId | 'ALL';

export const isRankGroupFilter = (x: string): x is RankGroupFilter =>
  x === 'ALL' || RANK_GROUPS.some((g) => g.id === x);

/** Which group a ranked tier (e.g. "GOLD") belongs to. */
export function groupOfTier(tier: string | null | undefined): RankGroupId | null {
  const g = RANK_GROUPS.find((x) => (x.tiers as readonly string[]).includes((tier || '').toUpperCase()));
  return g ? g.id : null;
}

/** Below this many games we warn that the numbers are a small sample. */
export const MIN_STATS_GAMES = 50;
/** From this many games on the numbers are considered solid. */
export const SOLID_STATS_GAMES = 200;
