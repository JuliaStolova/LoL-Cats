/**
 * Talking to our own /api/riot proxy from the browser, plus small Riot helpers.
 */
import { REGIONS, type Platform } from '@/lib/riot/platforms';
import type { LeagueEntry, Match, Profile, RiotProxyError, Timeline } from '@/lib/riot/types';

export const QUEUES: Record<number, string> = {
  420: 'Ranked Solo/Duo',
  440: 'Ranked Flex',
  400: 'Normal Draft',
  430: 'Normal Blind',
  490: 'Quickplay',
  450: 'ARAM',
  1700: 'Arena',
  900: 'ARURF',
  1900: 'URF',
  700: 'Clash',
  0: 'Custom',
};
/** Summoner's Rift 5v5 queues (the only ones we analyse). */
export const SR_QUEUES = new Set([400, 420, 430, 440, 490, 700]);

export const TIERS = [
  'IRON',
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
  'MASTER',
  'GRANDMASTER',
  'CHALLENGER',
];
const APEX = ['MASTER', 'GRANDMASTER', 'CHALLENGER'];

/** "Gold II", "Master" … */
export const tierLabel = (r: Pick<LeagueEntry, 'tier' | 'rank'> | null | undefined) =>
  r ? r.tier[0] + r.tier.slice(1).toLowerCase() + (APEX.includes(r.tier) ? '' : ' ' + r.rank) : 'Unranked';

/** Links to the player on popular stat sites (they have no public API, so we link instead). */
export function playerLinks(name: string, tag: string, platform: Platform): [string, string][] {
  const reg = REGIONS.find((r) => r[0] === platform)?.[2] ?? 'euw';
  const n = encodeURIComponent(name);
  const t = encodeURIComponent(tag);
  return [
    ['DPM.lol', `https://dpm.lol/${n}-${t}`],
    ['op.gg', `https://op.gg/lol/summoners/${reg}/${n}-${t}`],
    ['u.gg', `https://u.gg/lol/profile/${platform}/${n}-${t}/overview`],
    ['League of Graphs', `https://www.leagueofgraphs.com/summoner/${reg}/${n}-${t}`],
    ['Porofessor (live game)', `https://porofessor.gg/live/${reg}/${n}-${t}`],
  ];
}

/** Error thrown by riotApi. `code` is the proxy's error code (or "no-function" when the API route is missing). */
export class RiotApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public retryAfter?: string | null,
  ) {
    super(message);
  }
}

type Params =
  | { op: 'profile'; platform: Platform; id: string; count: number }
  | { op: 'match'; platform: Platform; id: string }
  | { op: 'timeline'; platform: Platform; id: string };

export async function riotApi(p: { op: 'profile' } & Params): Promise<Profile>;
export async function riotApi(p: { op: 'match' } & Params): Promise<Match>;
export async function riotApi(p: { op: 'timeline' } & Params): Promise<Timeline>;
export async function riotApi(params: Params): Promise<unknown> {
  const r = await fetch('/api/riot?' + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])));
  let body: (RiotProxyError & Record<string, unknown>) | null = null;
  try {
    body = await r.json();
  } catch {
    /* not JSON */
  }
  if (!r.ok || !body) {
    const code = body?.error ?? (r.status === 404 || r.status === 405 ? 'no-function' : 'http-' + r.status);
    throw new RiotApiError(body?.message ?? 'Live lookup unavailable', code, r.status, body?.retryAfter);
  }
  return body;
}
