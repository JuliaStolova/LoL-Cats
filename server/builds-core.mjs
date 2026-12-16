// LoL Cats – build statistics from real ranked games.
//
// How it works
//  • crawlOnce() runs on a schedule (netlify/functions/crawl.mjs). Each run takes one rank group
//    (Iron–Silver, Gold–Platinum, Emerald–Diamond, Master+) and, in every region, a few of the BEST players of that
//    group (top division, winning record, highest LP). Those players are only the way in.
//  • It reads their last 20 ranked Solo/Duo games (finished games, like match history) and records ALL 10 players of
//    every game. Matchmaking puts players of similar rank together, so all 10 count for that rank group.
//    Every 3rd game it also reads the timeline (starting items + skill order). Games already counted are skipped.
//  • Nothing is stored per game: each champion+group+lane keeps running TOTALS per patch (games and wins for
//    every item, item order, boots, rune page, spells, skill order…), for all players and for the "best players" only.
//  • recommend() picks the option with the best win rate (smoothed, so a tiny sample can't win) and returns how many
//    games picked every option.
//
// Storage is a tiny key/value interface { get(key) → json|null, set(key, json) } (Netlify Blobs in production).

export const GROUPS = [
  { id: 'IRON_SILVER', label: 'Iron–Silver', tiers: ['SILVER', 'BRONZE', 'IRON'] },
  { id: 'GOLD_PLAT', label: 'Gold–Platinum', tiers: ['PLATINUM', 'GOLD'] },
  { id: 'EMERALD_DIAMOND', label: 'Emerald–Diamond', tiers: ['DIAMOND', 'EMERALD'] },
  { id: 'MASTER_PLUS', label: 'Master+', tiers: ['CHALLENGER', 'GRANDMASTER', 'MASTER'], apex: true },
];
export const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const PLATFORM_ROUTE = {
  br1: 'americas', la1: 'americas', la2: 'americas', na1: 'americas', eun1: 'europe', euw1: 'europe', tr1: 'europe', ru: 'europe', me1: 'europe',
  jp1: 'asia', kr: 'asia', oc1: 'sea', ph2: 'sea', sg2: 'sea', th2: 'sea', tw2: 'sea', vn2: 'sea',
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const patchCmp = (a, b) => (a || '').localeCompare(b || '', undefined, { numeric: true });
async function pool(items, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; }

// ---------------- Riot access with a simple per-region pacer ----------------
export function riotClient(key, { perSecond = 12 } = {}) {
  const last = {};
  return async function riot(host, path) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const now = Date.now();
      const wait = Math.max(0, (last[host] || 0) + 1000 / perSecond - now);
      last[host] = now + wait;
      if (wait) await sleep(wait);
      const r = await fetch(`https://${host}.api.riotgames.com${path}`, { headers: { 'X-Riot-Token': key } });
      if (r.status === 429 && attempt < 2) { await sleep(Math.min(10, Number(r.headers.get('retry-after')) || 3) * 1000); continue; }
      if (!r.ok) { const e = new Error('riot ' + r.status + ' ' + path.split('?')[0]); e.status = r.status; throw e; }
      return r.json();
    }
  };
}

// ---------------- item data (to tell boots / finished items apart) ----------------
let itemsP = null;
export function loadItems() {
  if (!itemsP) {
    itemsP = (async () => {
      const versions = await (await fetch('https://ddragon.leagueoflegends.com/api/versions.json')).json();
      const data = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/en_US/item.json`)).json();
      const boots = new Set(), finished = new Set();
      for (const [id, it] of Object.entries(data.data)) {
        if (!it.maps?.['11'] || it.gold?.purchasable === false) continue;
        if ((it.tags || []).includes('Boots') && (it.depth || 1) >= 2) boots.add(Number(id));
        else if (!it.into?.length && (it.gold?.total || 0) >= 2000 && !(it.tags || []).includes('Consumable') && !it.requiredChampion) finished.add(Number(id));
      }
      return { version: versions[0], boots, finished };
    })().catch((e) => { itemsP = null; throw e; });
  }
  return itemsP;
}

// ---------------- record extraction ----------------
const KEYS = 'QWER';
/** One compact record for one player's game. */
export function makeRecord(match, puuid, items, timeline) {
  const info = match.info;
  const p = info.participants.find((x) => x.puuid === puuid);
  if (!p || !ROLES.includes(p.teamPosition) || info.gameDuration < 600) return null;
  const finals = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].filter((id) => items.finished.has(id));
  const legend = (p.challenges?.legendaryItemUsed || []).filter((id) => items.finished.has(id));
  // build order: Riot's legendaryItemUsed list is in purchase order; finals fill in anything missing
  const order = [...legend, ...finals.filter((id) => !legend.includes(id))];
  const st = p.perks?.styles || [];
  const prim = st.find((s) => s.description === 'primaryStyle') || st[0], sub = st.find((s) => s.description === 'subStyle') || st[1];
  const sp = p.perks?.statPerks || {};
  const rec = {
    t: info.gameCreation, v: (info.gameVersion || '').split('.').slice(0, 2).join('.'), w: p.win ? 1 : 0, pid: hash(puuid),
    c: p.championId, r: p.teamPosition, it: order.slice(0, 6),
    // Season 2026 role quests move boots into a separate role-bound slot (match-v5 `roleBoundItem`)
    bo: [p.roleBoundItem, p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6].find((id) => items.boots.has(id)) || 0,
    ru: prim && sub ? [prim.style, ...prim.selections.map((s) => s.perk), sub.style, ...sub.selections.map((s) => s.perk), sp.offense, sp.flex, sp.defense] : null,
    sp: [p.summoner1Id, p.summoner2Id].sort((a, b) => a - b),
  };
  {
    const minutes = info.gameDuration / 60, team = info.participants.filter((x) => x.teamId === p.teamId), c = p.challenges || {};
    const tk = team.reduce((a, x) => a + x.kills, 0), td = team.reduce((a, x) => a + x.totalDamageDealtToChampions, 0);
    rec.x = {
      csm: (p.totalMinionsKilled + p.neutralMinionsKilled) / minutes,
      cs10: c.laneMinionsFirst10Minutes != null ? c.laneMinionsFirst10Minutes + (c.jungleCsBefore10Minutes || 0) : null,
      gpm: p.goldEarned / minutes, dmgm: p.totalDamageDealtToChampions / minutes,
      share: c.teamDamagePercentage ?? p.totalDamageDealtToChampions / Math.max(1, td),
      kp: c.killParticipation ?? (p.kills + p.assists) / Math.max(1, tk),
      kda: Math.min(20, (p.kills + p.assists) / Math.max(1, p.deaths)), deaths: p.deaths,
      vism: p.visionScore / minutes, cw: c.controlWardsPlaced ?? p.detectorWardsPlaced ?? 0,
    };
  }
  if (timeline) {
    const pid = timeline.info.participants.find((x) => x.puuid === puuid)?.participantId;
    const ev = timeline.info.frames.flatMap((f) => f.events || []).filter((e) => e.participantId === pid);
    const start = [];
    ev.filter((e) => e.timestamp < 90000).forEach((e) => {
      if (e.type === 'ITEM_PURCHASED') start.push(e.itemId);
      if (e.type === 'ITEM_UNDO') { const i = start.lastIndexOf(e.beforeId); if (i >= 0) start.splice(i, 1); }
      if (e.type === 'ITEM_SOLD') { const i = start.lastIndexOf(e.itemId); if (i >= 0) start.splice(i, 1); }
    });
    rec.st = start.filter((id) => id !== 3340 && id !== 3363 && id !== 3364).sort((a, b) => a - b);
    rec.sk = ev.filter((e) => e.type === 'SKILL_LEVEL_UP' && e.levelUpType !== 'EVOLVE').map((e) => KEYS[e.skillSlot - 1] || '').join('').slice(0, 18);
  }
  return rec;
}

// ---------------- running totals ----------------
const bump = (o, k, w) => { if (k == null || k === '') return; const e = o[k] || (o[k] = [0, 0]); e[0]++; e[1] += w; };
const emptyAgg = () => ({ g: 0, w: 0, tg: 0, it: {}, s1: {}, s2: {}, s3: {}, path: {}, bo: {}, ru: {}, ks: {}, sp: {}, st: {}, so: {}, sq: {}, f3: {} });
const KEYS3 = ['Q', 'W', 'E'];
export const maxOrder = (sk) => {
  const n = { Q: 0, W: 0, E: 0 }, done = [];
  for (const ch of sk) if (ch in n && ++n[ch] === 5) done.push(ch);
  KEYS3.forEach((k) => !done.includes(k) && done.push(k));
  return sk.length >= 11 ? done.join('>') : null;
};
export function addRecord(A, r) {
  A.g++; A.w += r.w;
  new Set(r.it).forEach((id) => bump(A.it, id, r.w));
  if (r.it[0]) bump(A.s1, r.it[0], r.w);
  if (r.it[1]) bump(A.s2, r.it[1], r.w);
  if (r.it[2]) bump(A.s3, r.it[2], r.w);
  if (r.it.length >= 3) bump(A.path, r.it.slice(0, 3).join('-'), r.w);
  bump(A.bo, r.bo, r.w);
  if (r.ru) { bump(A.ru, r.ru.join('.'), r.w); bump(A.ks, r.ru[1], r.w); }
  bump(A.sp, r.sp.join(','), r.w);
  if (r.sk != null) {
    A.tg++;
    if (r.st?.length) bump(A.st, r.st.join(','), r.w);
    const mo = maxOrder(r.sk);
    if (mo) { bump(A.so, mo, r.w); bump(A.sq, mo + '|' + r.sk.slice(0, 15), r.w); }
    if (r.sk.length >= 3) bump(A.f3, r.sk.slice(0, 3), r.w);
  }
}
const LIMITS = { s1: 40, s2: 40, s3: 40, path: 80, ru: 60, sp: 20, st: 30, sq: 40, f3: 12, it: 150 };
function prune(A) {
  for (const [k, max] of Object.entries(LIMITS)) {
    const e = Object.entries(A[k]);
    if (e.length > max * 1.5) A[k] = Object.fromEntries(e.sort((a, b) => b[1][0] - a[1][0]).slice(0, max));
  }
}
export function mergeAgg(list) {
  const A = emptyAgg();
  for (const x of list) {
    if (!x) continue;
    A.g += x.g; A.w += x.w; A.tg += x.tg;
    for (const k of Object.keys(A)) if (typeof A[k] === 'object') for (const [o, [g, w]] of Object.entries(x[k] || {})) { const e = A[k][o] || (A[k][o] = [0, 0]); e[0] += g; e[1] += w; }
  }
  return A;
}

// ---------------- crawling ----------------
async function seedsFor(riot, platform, group, page) {
  let entries;
  if (group.apex) {
    const lists = await Promise.all(['challengerleagues', 'grandmasterleagues', 'masterleagues'].map((l) =>
      riot(platform, `/lol/league/v4/${l}/by-queue/RANKED_SOLO_5x5`).then((x) => x.entries || []).catch(() => [])));
    entries = lists.flat();
  } else {
    const tier = group.tiers[page % group.tiers.length];
    entries = await riot(platform, `/lol/league/v4/entries/RANKED_SOLO_5x5/${tier}/I?page=${1 + (Math.floor(page / group.tiers.length) % 8)}`);
  }
  const minGames = group.apex ? 60 : 40;
  return entries.filter((e) => e.puuid && e.wins + e.losses >= minGames && e.wins / (e.wins + e.losses) >= 0.52)
    .sort((a, b) => (b.leaguePoints - a.leaguePoints) || (b.wins / (b.wins + b.losses) - a.wins / (a.wins + a.losses)))
    .map((e) => e.puuid);
}

/** One seed player → records for all 10 players of each of their new games. */
async function crawlSeed(riot, route, seed, items, bud, seen, opt, stats) {
  const ids = await riot(route, `/lol/match/v5/matches/by-puuid/${seed}/ids?queue=420&type=ranked&start=0&count=20&startTime=${Math.floor((Date.now() - opt.maxAgeDays * 86400000) / 1000)}`);
  bud.used++;
  const fresh = ids.filter((id) => !seen.has(hash(id)));
  stats.skipped += ids.length - fresh.length;
  const room = Math.max(0, bud.max - bud.used);
  const todo = fresh.slice(0, room);
  bud.used += todo.length;
  const matches = (await pool(todo, 4, (id) => riot(route, `/lol/match/v5/matches/${id}`).catch((e) => { if (e.status === 401 || e.status === 403) throw e; return null; }))).filter(Boolean);
  const recent = matches.filter((m) => Date.now() - m.info.gameCreation < opt.maxAgeDays * 86400000 && m.info.gameDuration >= 600);
  stats.old += matches.length - recent.length;
  // every Nth game: timeline for starting items + skill order of all 10 players
  const tlFor = recent.filter((_, i) => i % opt.timelineEvery === 0).slice(0, Math.max(0, bud.max - bud.used));
  bud.used += tlFor.length;
  const tls = await pool(tlFor, 4, (m) => riot(route, `/lol/match/v5/matches/${m.metadata.matchId}/timeline`).catch(() => null));
  const tlById = new Map(tlFor.map((m, i) => [m.metadata.matchId, tls[i]]));
  const recs = [];
  for (const m of matches) seen.add(hash(m.metadata.matchId));
  for (const m of recent) {
    const tl = tlById.get(m.metadata.matchId) || null;
    for (const p of m.info.participants) {
      const r = makeRecord(m, p.puuid, items, tl);
      if (r) { r.best = p.puuid === seed ? 1 : 0; recs.push(r); }
    }
  }
  stats.matches += recent.length;
  return recs;
}

/** One scheduled run. */
export async function crawlOnce({ key, store, platforms = ['euw1'], seedsPerRun = 2, budget = 60, maxAgeDays = 30, timelineEvery = 3, riot = riotClient(key), log = () => {} }) {
  const t0 = Date.now();
  const items = await loadItems();
  let state = await store.get('state2');
  if (!state) state = { cursor: 0, regions: {}, totals: { games: 0, records: 0, seeds: 0 }, perGroup: {} };
  const G = GROUPS[state.cursor % GROUPS.length];
  state.cursor = (state.cursor + 1) % GROUPS.length;
  const records = [], errors = [], stats = { matches: 0, skipped: 0, old: 0, seeds: 0 };
  await Promise.all(platforms.map(async (platform) => {
    const route = PLATFORM_ROUTE[platform];
    if (!route) return;
    const rs = (state.regions[platform] ||= { groups: {}, seen: [] });
    const gs = (rs.groups[G.id] ||= { queue: [], page: 0 });
    const seen = new Set(rs.seen);
    const bud = { used: 0, max: budget };
    try {
      if (gs.queue.length < seedsPerRun) {
        const got = await seedsFor(riot, platform, G, gs.page);
        bud.used += G.apex ? 3 : 1;
        gs.page++;
        gs.queue.push(...got.slice(0, 40));
      }
      for (let i = 0; i < seedsPerRun && gs.queue.length && bud.used < bud.max - 4; i++) {
        const seed = gs.queue.shift();
        stats.seeds++;
        records.push(...await crawlSeed(riot, route, seed, items, bud, seen, { maxAgeDays, timelineEvery }, stats));
      }
    } catch (e) { errors.push(`${platform}: ${e.message}`); log(platform, e.message); }
    rs.seen = [...seen].slice(-15000);
  }));

  // fold the records into running totals: one blob per champion + rank group
  const byChamp = {};
  records.forEach((r) => (byChamp[r.c] ||= []).push(r));
  await pool(Object.keys(byChamp), 12, async (c) => {
    const k = `t2/${c}/${G.id}`;
    const doc = (await store.get(k)) || { patch: null, cur: {}, prev: null };
    for (const r of byChamp[c]) {
      let bucket;
      if (!doc.patch || patchCmp(r.v, doc.patch) > 0) { if (doc.patch) doc.prev = { patch: doc.patch, data: doc.cur }; doc.patch = r.v; doc.cur = {}; }
      if (r.v === doc.patch) bucket = doc.cur;
      else if (doc.prev && r.v === doc.prev.patch) bucket = doc.prev.data;
      else continue; // older than the previous patch: ignore
      const role = (bucket[r.r] ||= { all: emptyAgg(), best: emptyAgg() });
      addRecord(role.all, r);
      if (r.best) addRecord(role.best, r);
    }
    for (const b of [doc.cur, doc.prev?.data]) if (b) Object.values(b).forEach((x) => { prune(x.all); prune(x.best); });
    doc.updated = Date.now();
    await store.set(k, doc);
  });
  // rank averages per role (all players of every game), running totals per patch
  if (records.length) {
    const bk = `bench/${G.id}`;
    const doc = (await store.get(bk)) || { patch: null, cur: {}, prev: null };
    for (const r of records) {
      if (!r.x) continue;
      if (!doc.patch || patchCmp(r.v, doc.patch) > 0) { if (doc.patch) doc.prev = { patch: doc.patch, data: doc.cur }; doc.patch = r.v; doc.cur = {}; }
      const b = r.v === doc.patch ? doc.cur : doc.prev && r.v === doc.prev.patch ? doc.prev.data : null;
      if (!b) continue;
      const S = (b[r.r] ||= { n: 0, cs10n: 0 });
      S.n++;
      for (const [k, v] of Object.entries(r.x)) if (v != null && Number.isFinite(v)) { S[k] = (S[k] || 0) + v; if (k === 'cs10') S.cs10n++; }
    }
    doc.updated = Date.now();
    await store.set(bk, doc);
  }
  state.totals.games += stats.matches;
  state.totals.records += records.length;
  state.totals.seeds += stats.seeds;
  state.perGroup[G.id] = (state.perGroup[G.id] || 0) + stats.matches;
  state.lastRun = Date.now();
  state.lastErrors = errors;
  await store.set('state2', state);
  return { group: G.id, ...stats, records: records.length, champions: Object.keys(byChamp).length, ms: Date.now() - t0, errors };
}

// ---------------- recommendations ----------------
const PRIOR = 10; // smoothing: every option starts as if it had 10 games at a 50% win rate
const swr = (w, g) => (w + PRIOR / 2) / (g + PRIOR);
/** Options sorted by smoothed win rate, among options picked often enough. */
function rank(obj, total, { min = 5, share = 0.03, top = 4, skip } = {}) {
  const need = Math.max(min, Math.ceil(total * share));
  const all = Object.entries(obj || {}).filter(([k]) => !skip || !skip(k)).map(([k, [g, w]]) => ({ k, g, w, wr: w / g, pick: g / Math.max(1, total), s: swr(w, g) }));
  let ok = all.filter((e) => e.g >= need);
  if (!ok.length) ok = all.filter((e) => e.g >= Math.min(need, 3));
  return {
    best: ok.sort((a, b) => b.s - a.s || b.g - a.g).slice(0, top),
    popular: all.sort((a, b) => b.g - a.g)[0] || null,
  };
}
const slim = (e, f = (k) => Number(k)) => e && { id: f(e.k), g: e.g, wr: e.wr, pick: e.pick };

export function recommend(A, meta = {}) {
  if (!A || !A.g) return null;
  const total = A.g;
  const p = rank(A.path, total, { min: 5, share: 0.02, top: 3 });
  let core = [];
  if (p.best.length) {
    const ids = p.best[0].k.split('-').map(Number);
    core = ids.map((id, i) => {
      const slot = A['s' + (i + 1)];
      const sg = slot?.[id] || [0, 0];
      const alts = rank(slot, total, { top: 4, skip: (k) => Number(k) === id }).best.slice(0, 2);
      return { id, g: sg[0], wr: sg[0] ? sg[1] / sg[0] : null, pick: sg[0] / total, alts: alts.map((e) => slim(e)) };
    });
  } else {
    core = ['s1', 's2', 's3'].map((s) => rank(A[s], total, { top: 3 })).filter((r) => r.best.length)
      .map((r) => ({ ...slim(r.best[0]), alts: r.best.slice(1, 3).map((e) => slim(e)) }));
  }
  const coreIds = new Set(core.map((c) => c.id));
  const late = rank(A.it, total, { top: 6, share: 0.04, skip: (k) => coreIds.has(Number(k)) }).best.map((e) => slim(e));
  const pack = (r, f) => ({ best: r.best.map((e) => slim(e, f)), popular: slim(r.popular, f) });
  const split = (sep) => (k) => k.split(sep).map(Number);
  const tg = A.tg;
  const so = rank(A.so, tg, { min: 3, top: 2 });
  let skills = null;
  if (so.best.length) {
    const order = so.best[0].k;
    const seqs = Object.entries(A.sq).filter(([k]) => k.startsWith(order + '|')).sort((a, b) => b[1][0] - a[1][0]);
    const f3 = rank(A.f3, tg, { min: 2, top: 1 });
    skills = { order, g: so.best[0].g, wr: so.best[0].wr, pick: so.best[0].pick, seq: seqs[0]?.[0].split('|')[1] || null, first: f3.best[0]?.k || null,
      alt: so.best[1] ? { order: so.best[1].k, g: so.best[1].g, wr: so.best[1].wr } : null, popular: so.popular && so.popular.k !== order ? { order: so.popular.k, g: so.popular.g, wr: so.popular.wr } : null };
  }
  return {
    ...meta, games: total, wr: A.w / total, timelineGames: tg,
    core, popularPath: p.popular ? { ids: p.popular.k.split('-').map(Number), g: p.popular.g, wr: p.popular.wr, pick: p.popular.pick } : null,
    late,
    boots: pack(rank(A.bo, total, { top: 3 })),
    start: pack(rank(A.st, tg, { min: 3, top: 2 }), split(',')),
    runes: pack(rank(A.ru, total, { min: 5, share: 0.02, top: 3 }), split('.')),
    spells: pack(rank(A.sp, total, { top: 2 }), split(',')),
    skills,
  };
}

// ---------------- HTTP handler for /api/builds ----------------
const json = (body, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': '*' },
});
export const MIN_GAMES = 50;

export async function handleBuilds(request, store) {
  const url = new URL(request.url);
  const op = url.searchParams.get('op') || 'champ';
  if (op === 'status') {
    const [s, beat] = await Promise.all([store.get('state2').then((x) => x || {}), store.get('heartbeat').catch(() => null)]);
    return json({ lastRun: s.lastRun || null, totals: s.totals || {}, perGroup: s.perGroup || {}, regions: Object.keys(s.regions || {}), lastErrors: s.lastErrors || [], heartbeat: beat }, 200, 'public, max-age=30');
  }
  if (op === 'champ') {
    const id = url.searchParams.get('id') || '';
    const group = url.searchParams.get('group') || 'ALL';
    const role = url.searchParams.get('role') || '';
    const who = url.searchParams.get('who') === 'best' ? 'best' : 'all';
    if (!/^\d{1,4}$/.test(id) || !(group === 'ALL' || GROUPS.some((g) => g.id === group)) || !ROLES.includes(role)) return json({ error: 'bad-request' }, 400);
    const docs = await Promise.all(GROUPS.map((g) => store.get(`t2/${id}/${g.id}`).then((d) => [g.id, d])));
    // coverage: games per group & lane on the current patch (all players)
    const coverage = {};
    let patch = null;
    docs.forEach(([, d]) => { if (d?.patch && patchCmp(d.patch, patch) > 0) patch = d.patch; });
    docs.forEach(([gid, d]) => { if (!d) return; const b = d.patch === patch ? d.cur : d.prev?.patch === patch ? d.prev.data : null; if (b) for (const [r, x] of Object.entries(b)) (coverage[gid] ||= {})[r] = { all: x.all.g, best: x.best.g }; });
    const pick = (usePrev) => mergeAgg(docs.filter(([gid]) => group === 'ALL' || gid === group).map(([, d]) => {
      if (!d) return null;
      const b = usePrev ? (d.prev?.patch && patchCmp(d.prev.patch, patch) < 0 ? d.prev.data : d.patch !== patch ? d.cur : null) : (d.patch === patch ? d.cur : d.prev?.patch === patch ? d.prev.data : null);
      return b?.[role]?.[who];
    }));
    let A = pick(false), used = patch, previous = false;
    if (A.g < MIN_GAMES) { const B = pick(true); if (B.g > A.g) { A = B; previous = true; used = null; } }
    return json({ id: Number(id), patch, previous, coverage, rec: recommend(A, { group, role, who, patch: previous ? 'previous' : used }) }, 200, 'public, max-age=600');
  }
  if (op === 'bench') {
    // average player per role in one rank group (or all), measured from collected ranked games
    const group = url.searchParams.get('group') || 'ALL';
    if (!(group === 'ALL' || GROUPS.some((g) => g.id === group))) return json({ error: 'bad-request' }, 400);
    const docs = (await Promise.all(GROUPS.filter((g) => group === 'ALL' || g.id === group).map((g) => store.get(`bench/${g.id}`)))).filter(Boolean);
    const roles = {};
    for (const d of docs) for (const src of [d.cur, d.prev?.data]) for (const [role, S] of Object.entries(src || {})) {
      const T = (roles[role] ||= { n: 0, cs10n: 0 });
      for (const [k, v] of Object.entries(S)) T[k] = (T[k] || 0) + v;
    }
    const out = {};
    for (const [role, T] of Object.entries(roles)) {
      out[role] = { games: T.n };
      for (const k of ['csm', 'gpm', 'dmgm', 'share', 'kp', 'kda', 'deaths', 'vism', 'cw']) out[role][k] = T[k] / T.n;
      out[role].cs10 = T.cs10n ? T.cs10 / T.cs10n : null;
    }
    return json({ group, patches: docs.map((d) => d.patch), roles: out }, 200, 'public, max-age=600');
  }
  return json({ error: 'bad-op' }, 400);
}
