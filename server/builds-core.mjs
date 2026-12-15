// LoL Cats – build statistics from real ranked games.
//
// How it works
//  • crawlOnce() runs on a schedule (netlify/functions/crawl.mjs). For every region it picks the next rank
//    bracket and takes a few of the BEST players of that rank (top division, good win rate, enough games).
//  • It reads their last 20 ranked Solo/Duo games. A champion that makes up a good share of those games counts
//    as one of the player's mains. For main-champion games it also reads the timeline (starting items, skill order).
//  • Only the seed player's own data is kept, as small records, per champion → rank bracket → role.
//  • recommend() turns those records into a build: every choice is picked by win rate (smoothed so a 1-game
//    100% win rate can't win), preferring games from players who main the champion.
//
// Storage is a tiny key/value interface { get(key) → json|null, set(key, json) } (Netlify Blobs in production).

export const BRACKETS = [
  { id: 'IRON_BRONZE', label: 'Iron–Bronze', tiers: ['BRONZE', 'IRON'] },
  { id: 'SILVER', label: 'Silver', tiers: ['SILVER'] },
  { id: 'GOLD', label: 'Gold', tiers: ['GOLD'] },
  { id: 'PLATINUM', label: 'Platinum', tiers: ['PLATINUM'] },
  { id: 'EMERALD', label: 'Emerald', tiers: ['EMERALD'] },
  { id: 'DIAMOND', label: 'Diamond', tiers: ['DIAMOND'] },
  { id: 'MASTER_PLUS', label: 'Master+', tiers: ['CHALLENGER', 'GRANDMASTER', 'MASTER'], apex: true },
];
export const ROLES = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const PLATFORM_ROUTE = {
  br1: 'americas', la1: 'americas', la2: 'americas', na1: 'americas', eun1: 'europe', euw1: 'europe', tr1: 'europe', ru: 'europe', me1: 'europe',
  jp1: 'asia', kr: 'asia', oc1: 'sea', ph2: 'sea', sg2: 'sea', th2: 'sea', tw2: 'sea', vn2: 'sea',
};
const CAP = 300; // records kept per champion+bracket+role (newest win)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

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
    bo: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6].find((id) => items.boots.has(id)) || 0,
    ru: prim && sub ? [prim.style, ...prim.selections.map((s) => s.perk), sub.style, ...sub.selections.map((s) => s.perk), sp.offense, sp.flex, sp.defense] : null,
    sp: [p.summoner1Id, p.summoner2Id].sort((a, b) => a - b),
  };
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

// ---------------- crawling ----------------
async function seedsFor(riot, platform, bracket, page) {
  let entries;
  if (bracket.apex) {
    const lists = await Promise.all(['challengerleagues', 'grandmasterleagues', 'masterleagues'].map((l) =>
      riot(platform, `/lol/league/v4/${l}/by-queue/RANKED_SOLO_5x5`).then((x) => (x.entries || []).map((e) => ({ ...e, tier: x.tier }))).catch(() => [])));
    entries = lists.flat();
  } else {
    const tier = bracket.tiers[page % bracket.tiers.length];
    entries = await riot(platform, `/lol/league/v4/entries/RANKED_SOLO_5x5/${tier}/I?page=${1 + Math.floor(page / bracket.tiers.length) % 6}`);
  }
  // "best players of this rank": enough games, winning record, highest LP first
  const minGames = bracket.apex ? 60 : 40;
  return entries.filter((e) => e.puuid && e.wins + e.losses >= minGames && e.wins / (e.wins + e.losses) >= 0.52)
    .sort((a, b) => (b.leaguePoints - a.leaguePoints) || (b.wins / (b.wins + b.losses) - a.wins / (a.wins + a.losses)))
    .map((e) => e.puuid);
}

/** Process one seed player: returns records. */
async function crawlSeed(riot, route, puuid, items, budget, maxAgeDays) {
  const ids = await riot(route, `/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&type=ranked&start=0&count=20`);
  budget.used += 1;
  const matches = [];
  for (const id of ids) {
    if (budget.used >= budget.max) break;
    budget.used += 1;
    try { matches.push(await riot(route, `/lol/match/v5/matches/${id}`)); } catch (e) { if (e.status === 401 || e.status === 403) throw e; }
  }
  const fresh = matches.filter((m) => Date.now() - m.info.gameCreation < maxAgeDays * 86400000);
  const champ = (m) => m.info.participants.find((x) => x.puuid === puuid)?.championId;
  const counts = {};
  fresh.forEach((m) => (counts[champ(m)] = (counts[champ(m)] || 0) + 1));
  const mains = new Set(Object.entries(counts).filter(([, n]) => n >= 3 && n / Math.max(1, fresh.length) >= 0.2).map(([c]) => Number(c)));
  const recs = [];
  let timelines = 0;
  for (const m of fresh) {
    const isMain = mains.has(champ(m));
    let tl = null;
    if (isMain && timelines < 8 && budget.used < budget.max) {
      budget.used += 1; timelines++;
      tl = await riot(route, `/lol/match/v5/matches/${m.metadata.matchId}/timeline`).catch(() => null);
    }
    const r = makeRecord(m, puuid, items, tl);
    if (r) { r.m = isMain ? 1 : 0; recs.push(r); }
  }
  return recs;
}

/** One scheduled run. Returns a small summary. */
export async function crawlOnce({ key, store, platforms = ['euw1'], seedsPerRun = 2, budget = 60, maxAgeDays = 30, riot = riotClient(key), log = () => {} }) {
  const items = await loadItems();
  const state = (await store.get('state')) || { regions: {}, totals: { records: 0, seeds: 0 }, perBracket: {} };
  const out = [];
  const errors = [];
  await Promise.all(platforms.map(async (platform) => {
    const route = PLATFORM_ROUTE[platform];
    if (!route) return;
    const rs = (state.regions[platform] ||= { cursor: 0, brackets: {}, seen: [] });
    const B = BRACKETS[rs.cursor % BRACKETS.length];
    rs.cursor = (rs.cursor + 1) % BRACKETS.length;
    const bs = (rs.brackets[B.id] ||= { queue: [], page: 0 });
    const bud = { used: 0, max: budget };
    try {
      if (bs.queue.length < seedsPerRun) {
        const seen = new Set(rs.seen);
        const fresh = (await seedsFor(riot, platform, B, bs.page)).filter((p) => !seen.has(hash(p)));
        bud.used += B.apex ? 3 : 1;
        bs.page++;
        bs.queue.push(...fresh.slice(0, 40));
      }
      for (let i = 0; i < seedsPerRun && bs.queue.length && bud.used < bud.max - 5; i++) {
        const puuid = bs.queue.shift();
        rs.seen.push(hash(puuid));
        if (rs.seen.length > 4000) rs.seen.splice(0, rs.seen.length - 4000);
        const recs = await crawlSeed(riot, route, puuid, items, bud, maxAgeDays);
        recs.forEach((r) => { r.b = B.id; r.g = platform; });
        out.push(...recs);
        state.totals.seeds++;
      }
    } catch (e) {
      errors.push(`${platform}: ${e.message}`);
      log(platform, e.message);
    }
  }));

  // merge into per-champion blobs (one read+write per champion)
  const byChamp = {};
  out.forEach((r) => (byChamp[r.c] ||= []).push(r));
  const champs = Object.keys(byChamp);
  for (let i = 0; i < champs.length; i += 8) {
    await Promise.all(champs.slice(i, i + 8).map(async (c) => {
      const doc = (await store.get('c/' + c)) || { recs: {} };
      byChamp[c].forEach((r) => {
        const arr = ((doc.recs[r.b] ||= {})[r.r] ||= []);
        const { c: _c, b: _b, r: _r, ...slim } = r;
        arr.push(slim);
        if (arr.length > CAP) arr.splice(0, arr.length - CAP);
      });
      doc.updated = Date.now();
      await store.set('c/' + c, doc);
    }));
  }
  out.forEach((r) => (state.perBracket[r.b] = (state.perBracket[r.b] || 0) + 1));
  state.totals.records += out.length;
  state.lastRun = Date.now();
  state.lastErrors = errors;
  if (out.length) state.lastData = Date.now();
  await store.set('state', state);
  return { records: out.length, champions: champs.length, errors };
}

// ---------------- recommendations ----------------
const PRIOR = 10; // smoothing: every option starts as if it had 10 games at 50%
const swr = (w, g) => (w + PRIOR / 2) / (g + PRIOR);

function tally(recs, keyFn) {
  const m = new Map();
  recs.forEach((r) => {
    const k = keyFn(r);
    if (k == null || k === '') return;
    const e = m.get(k) || { k, g: 0, w: 0 };
    e.g++; e.w += r.w;
    m.set(k, e);
  });
  return [...m.values()];
}
/** Best options by smoothed win rate among options with enough games. */
function best(recs, keyFn, { min = 3, share = 0.06, top = 3 } = {}) {
  const t = tally(recs, keyFn);
  const total = recs.length;
  const need = Math.max(min, Math.ceil(total * share));
  let ok = t.filter((e) => e.g >= need);
  if (!ok.length) ok = t.filter((e) => e.g >= Math.min(need, 2));
  if (!ok.length) ok = t;
  return ok.map((e) => ({ ...e, wr: e.w / e.g, s: swr(e.w, e.g), pick: e.g / Math.max(1, total) }))
    .sort((a, b) => b.s - a.s || b.g - a.g).slice(0, top);
}
const maxOrder = (sk) => {
  const n = { Q: 0, W: 0, E: 0 }, done = [];
  for (const ch of sk) if (ch in n && ++n[ch] === 5) done.push(ch);
  ['Q', 'W', 'E'].forEach((k) => !done.includes(k) && done.push(k));
  return sk.length >= 11 ? done.join('>') : null;
};

export function recommend(doc, bracket, role) {
  const brackets = bracket === 'ALL' ? BRACKETS.map((b) => b.id) : [bracket];
  let recs = brackets.flatMap((b) => doc?.recs?.[b]?.[role] || []);
  if (!recs.length) return null;
  // newest patch first; fall back to older data only when the new patch has too few games
  const patches = [...new Set(recs.map((r) => r.v))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  let patch = 'mixed';
  if (recs.filter((r) => r.v === patches[0]).length >= 25) { recs = recs.filter((r) => r.v === patches[0]); patch = patches[0]; }
  // focus on the players who main this champion when there are enough of their games
  const mains = recs.filter((r) => r.m);
  const focus = mains.length >= 20 ? 'mains' : 'all';
  if (focus === 'mains') recs = mains;
  const games = recs.length, wins = recs.reduce((a, r) => a + r.w, 0);

  // core build: greedy path, each next item chosen by win rate among games that built the previous ones
  const core = [];
  let pool = recs.filter((r) => r.it?.length);
  for (let i = 0; i < 3 && pool.length >= 3; i++) {
    const opts = best(pool, (r) => r.it[i], { min: 2, share: 0.08, top: 3 });
    if (!opts.length) break;
    core.push({ id: Number(opts[0].k), g: opts[0].g, wr: opts[0].wr, alts: opts.slice(1).map((o) => ({ id: Number(o.k), g: o.g, wr: o.wr })) });
    pool = pool.filter((r) => r.it[i] === Number(opts[0].k));
  }
  const coreIds = new Set(core.map((c) => c.id));
  const late = [];
  const lateMap = new Map();
  recs.forEach((r) => (r.it || []).slice(3).forEach((id) => { if (coreIds.has(id)) return; const e = lateMap.get(id) || { id, g: 0, w: 0 }; e.g++; e.w += r.w; lateMap.set(id, e); }));
  [...lateMap.values()].filter((e) => e.g >= 2).map((e) => ({ ...e, wr: e.w / e.g, s: swr(e.w, e.g) })).sort((a, b) => b.s - a.s).slice(0, 6).forEach((e) => late.push(e));

  const withTl = recs.filter((r) => r.sk || r.st);
  const runes = best(recs.filter((r) => r.ru), (r) => r.ru.join('.'), { top: 3 }).map((e) => ({ ids: e.k.split('.').map(Number), g: e.g, wr: e.wr }));
  const keystones = best(recs.filter((r) => r.ru), (r) => r.ru[1], { top: 3 }).map((e) => ({ id: Number(e.k), g: e.g, wr: e.wr }));
  return {
    bracket, role, patch, focus, games, wr: wins / games, players: new Set(recs.map((r) => r.pid)).size, timelineGames: withTl.length,
    core, late,
    boots: best(recs, (r) => r.bo, { top: 3 }).map((e) => ({ id: Number(e.k), g: e.g, wr: e.wr })),
    start: best(withTl.filter((r) => r.st?.length), (r) => r.st.join(','), { min: 2, top: 2 }).map((e) => ({ ids: e.k.split(',').map(Number), g: e.g, wr: e.wr })),
    runes, keystones,
    spells: best(recs, (r) => r.sp.join(','), { top: 2 }).map((e) => ({ ids: e.k.split(',').map(Number), g: e.g, wr: e.wr })),
    skills: (() => {
      const sk = withTl.filter((r) => r.sk && r.sk.length >= 11);
      const ord = best(sk, (r) => maxOrder(r.sk), { min: 2, top: 2 });
      if (!ord.length) return null;
      const top = sk.filter((r) => maxOrder(r.sk) === ord[0].k);
      const first = best(top, (r) => r.sk.slice(0, 3), { min: 1, top: 1 })[0];
      const seq = best(top, (r) => r.sk.slice(0, 15), { min: 1, top: 1 })[0];
      return { order: ord[0].k, g: ord[0].g, wr: ord[0].wr, first: first?.k, seq: seq?.k, alt: ord[1] ? { order: ord[1].k, g: ord[1].g, wr: ord[1].wr } : null };
    })(),
  };
}

/** Counts per bracket & role (to show where data exists). */
export function coverage(doc) {
  const out = {};
  for (const b of BRACKETS) for (const r of ROLES) { const n = doc?.recs?.[b.id]?.[r]?.length || 0; if (n) (out[b.id] ||= {})[r] = n; }
  return out;
}

// ---------------- HTTP handler for /api/builds ----------------
const json = (body, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cache, 'access-control-allow-origin': '*' },
});

export async function handleBuilds(request, store) {
  const url = new URL(request.url);
  const op = url.searchParams.get('op') || 'champ';
  if (op === 'status') {
    const [s, beat] = await Promise.all([store.get('state').then((x) => x || {}), store.get('heartbeat').catch(() => null)]);
    return json({ lastRun: s.lastRun || null, lastData: s.lastData || null, totals: s.totals || { records: 0, seeds: 0 }, perBracket: s.perBracket || {},
      regions: Object.keys(s.regions || {}), lastErrors: s.lastErrors || [], heartbeat: beat }, 200, 'public, max-age=30');
  }
  if (op === 'champ') {
    const id = url.searchParams.get('id') || '';
    const bracket = url.searchParams.get('bracket') || 'ALL';
    const role = url.searchParams.get('role') || '';
    if (!/^\d{1,4}$/.test(id) || !(bracket === 'ALL' || BRACKETS.some((b) => b.id === bracket)) || !ROLES.includes(role)) return json({ error: 'bad-request' }, 400);
    const doc = await store.get('c/' + id);
    return json({ id: Number(id), updated: doc?.updated || null, coverage: coverage(doc), rec: doc ? recommend(doc, bracket, role) : null }, 200, 'public, max-age=600');
  }
  return json({ error: 'bad-op' }, 400);
}
