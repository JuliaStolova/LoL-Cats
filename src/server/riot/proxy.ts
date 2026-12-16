/**
 * /api/riot — a tiny, safe proxy to the Riot API for the match history page.
 *
 *   GET /api/riot?op=profile&platform=euw1&id=Name%23TAG&count=10
 *   GET /api/riot?op=match&platform=euw1&id=EUW1_1234567890
 *   GET /api/riot?op=timeline&platform=euw1&id=EUW1_1234567890
 *
 * Only these three read-only operations are allowed, every input is validated, and the key
 * stays on the server.
 */
import { isPlatform, PLATFORM_ROUTE } from '@/lib/riot/platforms';
import type { LeagueEntry, Match, Profile, RiotAccount, RiotProxyError, Summoner, Timeline } from '@/lib/riot/types';
import { json } from '../http';
import { RiotError, riotClient, riotKey } from './client';

const RIOT_ID = /^(.{3,16})#([^#]{2,5})$/u;
const MATCH_ID = /^[A-Z0-9]{2,5}_\d{5,15}$/;

/** Timeline events the site uses. Everything else is dropped to keep responses small. */
const KEEP_EVENTS = new Set([
  'CHAMPION_KILL',
  'ELITE_MONSTER_KILL',
  'BUILDING_KILL',
  'ITEM_PURCHASED',
  'ITEM_UNDO',
  'ITEM_SOLD',
  'SKILL_LEVEL_UP',
]);

const fail = (body: RiotProxyError, status: number) => json(body, status);

export async function handleRiotProxy(request: Request): Promise<Response> {
  const key = riotKey();
  if (!key) return fail({ error: 'no-key', message: 'RIOT_API_KEY is not set on the server.' }, 501);

  const url = new URL(request.url);
  const op = url.searchParams.get('op');
  const platform = (url.searchParams.get('platform') || '').toLowerCase();
  if (!isPlatform(platform)) return fail({ error: 'bad-platform' }, 400);
  const route = PLATFORM_ROUTE[platform];
  // Account lookups have no "sea" route; Asia serves them.
  const accountRoute = route === 'sea' ? 'asia' : route;
  const riot = riotClient(key, { retries: 0, perSecond: 50 });

  try {
    if (op === 'profile') {
      const m = (url.searchParams.get('id') || '').match(RIOT_ID);
      if (!m) return fail({ error: 'bad-riot-id', message: 'Use the format Name#TAG' }, 400);
      const count = Math.min(Math.max(parseInt(url.searchParams.get('count') || '10', 10) || 10, 1), 30);
      const queue = url.searchParams.get('queue');
      const account = await riot<RiotAccount>(
        accountRoute,
        `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(m[1].trim())}/${encodeURIComponent(m[2].trim())}`,
      );
      const [summoner, ranks, matchIds] = await Promise.all([
        riot<Summoner>(platform, `/lol/summoner/v4/summoners/by-puuid/${account.puuid}`).catch(() => null),
        riot<LeagueEntry[]>(platform, `/lol/league/v4/entries/by-puuid/${account.puuid}`).catch(() => []),
        riot<string[]>(
          route,
          `/lol/match/v5/matches/by-puuid/${account.puuid}/ids?start=0&count=${count}${queue && /^\d+$/.test(queue) ? '&queue=' + queue : ''}`,
        ),
      ]);
      const profile: Profile = { account, summoner, ranks, matchIds };
      return json(profile, 200, 'public, max-age=60');
    }

    if (op === 'match' || op === 'timeline') {
      const id = url.searchParams.get('id') || '';
      if (!MATCH_ID.test(id)) return fail({ error: 'bad-match-id' }, 400);
      if (op === 'match')
        return json(await riot<Match>(route, `/lol/match/v5/matches/${id}`), 200, 'public, max-age=86400');
      const tl = await riot<Timeline>(route, `/lol/match/v5/matches/${id}/timeline`);
      return json(slimTimeline(tl), 200, 'public, max-age=86400');
    }

    return fail({ error: 'bad-op' }, 400);
  } catch (e) {
    const status = e instanceof RiotError ? e.status : 500;
    const message =
      status === 404
        ? 'Player or match not found.'
        : status === 429
          ? 'Riot rate limit hit, try again in a minute.'
          : status === 401 || status === 403
            ? 'The Riot API key is invalid or expired.'
            : 'Riot API error.';
    const retryAfter = e instanceof RiotError ? e.retryAfter : null;
    return fail({ error: 'riot', status, message, retryAfter }, status === 404 ? 404 : status === 429 ? 429 : 502);
  }
}

/** Keeps only the per-minute frames and events the match page needs (a full timeline is ~1 MB). */
export function slimTimeline(tl: Timeline): Timeline {
  return {
    metadata: tl.metadata,
    info: {
      frameInterval: tl.info.frameInterval,
      participants: tl.info.participants,
      frames: tl.info.frames.map((f) => ({
        timestamp: f.timestamp,
        participantFrames: Object.fromEntries(
          Object.entries(f.participantFrames).map(([pid, p]) => [
            pid,
            {
              totalGold: p.totalGold,
              currentGold: p.currentGold,
              xp: p.xp,
              level: p.level,
              minionsKilled: p.minionsKilled,
              jungleMinionsKilled: p.jungleMinionsKilled,
              position: p.position,
            },
          ]),
        ),
        events: (f.events || [])
          .filter((e) => KEEP_EVENTS.has(e.type))
          .map((e) => ({
            type: e.type,
            timestamp: e.timestamp,
            killerId: e.killerId,
            victimId: e.victimId,
            teamId: e.teamId,
            killerTeamId: e.killerTeamId,
            monsterType: e.monsterType,
            monsterSubType: e.monsterSubType,
            buildingType: e.buildingType,
            assistingParticipantIds: e.assistingParticipantIds,
            position: e.position,
            bounty: e.bounty,
            shutdownBounty: e.shutdownBounty,
            participantId: e.participantId,
            itemId: e.itemId,
            beforeId: e.beforeId,
            afterId: e.afterId,
            skillSlot: e.skillSlot,
            levelUpType: e.levelUpType,
          })),
      })),
    },
  };
}
