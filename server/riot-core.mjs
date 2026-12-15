// LoL Cats – tiny Riot API proxy (shared by the Netlify and Vercel functions).
// The Riot API key must stay secret, so the browser calls this function instead of Riot directly.
// Set the environment variable RIOT_API_KEY on Netlify/Vercel (get one at https://developer.riotgames.com).

const PLATFORM_ROUTE = {
  br1: 'americas', la1: 'americas', la2: 'americas', na1: 'americas',
  eun1: 'europe', euw1: 'europe', tr1: 'europe', ru: 'europe', me1: 'europe',
  jp1: 'asia', kr: 'asia',
  oc1: 'sea', ph2: 'sea', sg2: 'sea', th2: 'sea', tw2: 'sea', vn2: 'sea',
};

const json = (body, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': '*' },
  });

export async function handle(request) {
  const key = process.env.RIOT_API_KEY;
  if (!key) return json({ error: 'no-key', message: 'RIOT_API_KEY is not set on the server.' }, 501);

  const url = new URL(request.url);
  const op = url.searchParams.get('op');
  const platform = (url.searchParams.get('platform') || '').toLowerCase();
  const route = PLATFORM_ROUTE[platform];
  if (!route) return json({ error: 'bad-platform' }, 400);
  const accountRoute = route === 'sea' ? 'asia' : route;

  const riot = async (host, path) => {
    const r = await fetch(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': key } });
    if (!r.ok) {
      const err = new Error('riot ' + r.status);
      err.status = r.status;
      err.retryAfter = r.headers.get('retry-after');
      throw err;
    }
    return r.json();
  };

  try {
    if (op === 'profile') {
      const id = url.searchParams.get('id') || '';
      const m = id.match(/^(.{3,16})#([^#]{2,5})$/u);
      if (!m) return json({ error: 'bad-riot-id', message: 'Use the format Name#TAG' }, 400);
      const count = Math.min(Math.max(parseInt(url.searchParams.get('count') || '10', 10) || 10, 1), 30);
      const queue = url.searchParams.get('queue');
      const account = await riot(accountRoute, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(m[1].trim())}/${encodeURIComponent(m[2].trim())}`);
      const [summoner, ranks, matchIds] = await Promise.all([
        riot(platform, `/lol/summoner/v4/summoners/by-puuid/${account.puuid}`).catch(() => null),
        riot(platform, `/lol/league/v4/entries/by-puuid/${account.puuid}`).catch(() => []),
        riot(route, `/lol/match/v5/matches/by-puuid/${account.puuid}/ids?start=0&count=${count}${queue && /^\d+$/.test(queue) ? '&queue=' + queue : ''}`),
      ]);
      return json({ account, summoner, ranks, matchIds }, 200, 'public, max-age=60');
    }
    if (op === 'match' || op === 'timeline') {
      const id = url.searchParams.get('id') || '';
      if (!/^[A-Z0-9]{2,5}_\d{5,15}$/.test(id)) return json({ error: 'bad-match-id' }, 400);
      if (op === 'match') return json(await riot(route, `/lol/match/v5/matches/${id}`), 200, 'public, max-age=86400');
      const tl = await riot(route, `/lol/match/v5/matches/${id}/timeline`);
      // slim the timeline down to what the site needs (gold per player per minute + key events)
      const keep = new Set(['CHAMPION_KILL', 'ELITE_MONSTER_KILL', 'BUILDING_KILL', 'ITEM_PURCHASED', 'ITEM_UNDO', 'ITEM_SOLD', 'SKILL_LEVEL_UP']);
      const slim = {
        metadata: tl.metadata,
        info: {
          frameInterval: tl.info.frameInterval,
          participants: tl.info.participants,
          frames: tl.info.frames.map((f) => ({
            timestamp: f.timestamp,
            participantFrames: Object.fromEntries(Object.entries(f.participantFrames).map(([pid, p]) => [pid,
              { totalGold: p.totalGold, currentGold: p.currentGold, xp: p.xp, level: p.level, minionsKilled: p.minionsKilled, jungleMinionsKilled: p.jungleMinionsKilled, position: p.position }])),
            events: (f.events || []).filter((e) => keep.has(e.type)).map((e) => ({
              type: e.type, timestamp: e.timestamp, killerId: e.killerId, victimId: e.victimId, teamId: e.teamId, killerTeamId: e.killerTeamId,
              monsterType: e.monsterType, monsterSubType: e.monsterSubType, buildingType: e.buildingType, assistingParticipantIds: e.assistingParticipantIds,
              position: e.position, bounty: e.bounty, shutdownBounty: e.shutdownBounty, participantId: e.participantId, itemId: e.itemId, beforeId: e.beforeId, afterId: e.afterId, skillSlot: e.skillSlot, levelUpType: e.levelUpType,
            })),
          })),
        },
      };
      return json(slim, 200, 'public, max-age=86400');
    }
    return json({ error: 'bad-op' }, 400);
  } catch (e) {
    const status = e.status || 500;
    const msg = status === 404 ? 'Player or match not found.' : status === 429 ? 'Riot rate limit hit, try again in a minute.'
      : status === 401 || status === 403 ? 'The Riot API key is invalid or expired.' : 'Riot API error.';
    return json({ error: 'riot', status, message: msg, retryAfter: e.retryAfter || null }, status === 404 ? 404 : status === 429 ? 429 : 502);
  }
}
