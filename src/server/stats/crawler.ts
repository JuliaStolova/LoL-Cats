/**
 * The build-stats crawler. Runs every few minutes (netlify/functions/crawl.mts).
 *
 * One run:
 *  1. Picks the next rank group (Iron–Silver → Gold–Plat → Emerald–Diamond → Master+ → …).
 *  2. In every region, takes a couple of the BEST players of that group ("seeds": top division,
 *     winning record, most LP). Seeds are only the way in.
 *  3. Reads each seed's recent ranked Solo/Duo games and records ALL 10 players of every game
 *     (matchmaking puts similar ranks together, so all 10 count for that group). Every 3rd game
 *     also reads the timeline for starting items and skill order. Already-counted games are skipped.
 *  4. Adds the records to running totals per champion + group + role, per patch, and to the
 *     per-role rank averages (`bench/…`).
 *
 * Storage keys (see docs/crawler.md):
 *   state2              crawler progress (seed queues, seen games, counters)
 *   t2/{champ}/{group}  build totals per champion and rank group
 *   bench/{group}       per-role sums for the rank averages
 *   heartbeat           result of the last run
 */
// Relative imports (not '@/…'): this file is also bundled by Netlify for the scheduled function.
import { RANK_GROUPS, type RankGroupId } from '../../lib/stats/rank-groups';
import { PLATFORM_ROUTE, isPlatform } from '../../lib/riot/platforms';
import type { RiotPosition } from '../../lib/game-data/types';
import type { LeagueEntry, Match, Timeline } from '../../lib/riot/types';
import { riotClient, type RiotFetch } from '../riot/client';
import { addRecord, emptyTotals, prune, type Totals } from './aggregate';
import { loadItemFacts, type ItemFacts } from './items';
import { makeRecord, type GameRecord, type RecordStats } from './record';
import type { StatsStore } from './store';
import { hash36, patchCmp, pool } from './util';

/** Totals for the current patch and the one before it. Older patches are dropped. */
export interface PatchDoc<T> {
  patch: string | null;
  cur: T;
  prev: { patch: string; data: T } | null;
  updated?: number;
}

export type ChampionDoc = PatchDoc<Partial<Record<RiotPosition, { all: Totals; best: Totals }>>>;

/** Sum of every RecordStats field per role, plus counts. */
export type BenchSums = { n: number; cs10n: number } & Partial<Record<keyof RecordStats, number>>;
export type BenchDoc = PatchDoc<Partial<Record<RiotPosition, BenchSums>>>;

interface CrawlState {
  cursor: number;
  regions: Record<string, { groups: Record<string, { queue: string[]; page: number }>; seen: string[] }>;
  totals: { games: number; records: number; seeds: number };
  perGroup: Partial<Record<RankGroupId, number>>;
  lastRun?: number;
  lastErrors?: string[];
}

export interface CrawlOptions {
  key: string;
  store: StatsStore;
  /** Regions to read, e.g. ["euw1", "kr", "na1"]. */
  platforms?: string[];
  /** Seed players per region per run. */
  seedsPerRun?: number;
  /** Max Riot requests per region per run. */
  budget?: number;
  /** Ignore games older than this. */
  maxAgeDays?: number;
  /** Read the timeline for every Nth game. */
  timelineEvery?: number;
  riot?: RiotFetch;
  log?: (...a: unknown[]) => void;
}

/**
 * Puts a record into the right patch bucket of a doc. A newer patch moves the current totals to
 * "prev"; records older than "prev" are ignored. Returns the bucket or null.
 */
export function patchBucket<T extends object>(doc: PatchDoc<T>, patch: string): T | null {
  if (!doc.patch || patchCmp(patch, doc.patch) > 0) {
    if (doc.patch) doc.prev = { patch: doc.patch, data: doc.cur };
    doc.patch = patch;
    doc.cur = {} as T;
  }
  if (patch === doc.patch) return doc.cur;
  if (doc.prev && patch === doc.prev.patch) return doc.prev.data;
  return null;
}

async function seedsFor(
  riot: RiotFetch,
  platform: string,
  group: (typeof RANK_GROUPS)[number],
  page: number,
): Promise<string[]> {
  let entries: LeagueEntry[];
  if (group.apex) {
    const lists = await Promise.all(
      ['challengerleagues', 'grandmasterleagues', 'masterleagues'].map((l) =>
        riot<{ entries?: LeagueEntry[] }>(platform, `/lol/league/v4/${l}/by-queue/RANKED_SOLO_5x5`)
          .then((x) => x.entries ?? [])
          .catch(() => []),
      ),
    );
    entries = lists.flat();
  } else {
    const tier = group.tiers[page % group.tiers.length];
    const pageNo = 1 + (Math.floor(page / group.tiers.length) % 8);
    entries = await riot<LeagueEntry[]>(platform, `/lol/league/v4/entries/RANKED_SOLO_5x5/${tier}/I?page=${pageNo}`);
  }
  const minGames = group.apex ? 60 : 40;
  const wr = (e: LeagueEntry) => e.wins / (e.wins + e.losses);
  return entries
    .filter((e) => e.puuid && e.wins + e.losses >= minGames && wr(e) >= 0.52)
    .sort((a, b) => b.leaguePoints - a.leaguePoints || wr(b) - wr(a))
    .map((e) => e.puuid!);
}

interface Budget {
  used: number;
  max: number;
}
interface RunStats {
  matches: number;
  skipped: number;
  old: number;
  seeds: number;
}

/** One seed player → records for all 10 players of each of their new games. */
async function crawlSeed(
  riot: RiotFetch,
  route: string,
  seed: string,
  items: ItemFacts,
  bud: Budget,
  seen: Set<string>,
  opt: { maxAgeDays: number; timelineEvery: number },
  stats: RunStats,
): Promise<GameRecord[]> {
  const since = Math.floor((Date.now() - opt.maxAgeDays * 86_400_000) / 1000);
  const ids = await riot<string[]>(
    route,
    `/lol/match/v5/matches/by-puuid/${seed}/ids?queue=420&type=ranked&start=0&count=20&startTime=${since}`,
  );
  bud.used++;
  const fresh = ids.filter((id) => !seen.has(hash36(id)));
  stats.skipped += ids.length - fresh.length;
  const todo = fresh.slice(0, Math.max(0, bud.max - bud.used));
  bud.used += todo.length;

  const matches = (
    await pool(todo, 4, (id) =>
      riot<Match>(route, `/lol/match/v5/matches/${id}`).catch((e: { status?: number }) => {
        if (e.status === 401 || e.status === 403) throw e; // bad key: stop the run
        return null;
      }),
    )
  ).filter((m): m is Match => m != null);
  const recent = matches.filter(
    (m) => Date.now() - m.info.gameCreation < opt.maxAgeDays * 86_400_000 && m.info.gameDuration >= 600,
  );
  stats.old += matches.length - recent.length;

  const tlFor = recent.filter((_, i) => i % opt.timelineEvery === 0).slice(0, Math.max(0, bud.max - bud.used));
  bud.used += tlFor.length;
  const tls = await pool(tlFor, 4, (m) =>
    riot<Timeline>(route, `/lol/match/v5/matches/${m.metadata.matchId}/timeline`).catch(() => null),
  );
  const tlById = new Map(tlFor.map((m, i) => [m.metadata.matchId, tls[i]]));

  for (const m of matches) seen.add(hash36(m.metadata.matchId));
  const recs: GameRecord[] = [];
  for (const m of recent) {
    const tl = tlById.get(m.metadata.matchId) ?? null;
    for (const p of m.info.participants) {
      const r = makeRecord(m, p.puuid, items, tl);
      if (r) {
        r.best = p.puuid === seed ? 1 : 0;
        recs.push(r);
      }
    }
  }
  stats.matches += recent.length;
  return recs;
}

/** Adds records to the per-role rank-average sums. Exported for tests. */
export function addToBench(doc: BenchDoc, records: GameRecord[]) {
  for (const r of records) {
    const bucket = patchBucket(doc, r.v);
    if (!bucket) continue;
    const S = (bucket[r.r] ??= { n: 0, cs10n: 0 });
    S.n++;
    for (const [k, v] of Object.entries(r.x) as [keyof RecordStats, number | null][]) {
      if (v == null || !Number.isFinite(v)) continue;
      S[k] = (S[k] ?? 0) + v;
      if (k === 'cs10') S.cs10n++;
    }
  }
}

/** One scheduled run. Returns a short summary (also saved as the heartbeat). */
export async function crawlOnce({
  key,
  store,
  platforms = ['euw1'],
  seedsPerRun = 2,
  budget = 60,
  maxAgeDays = 30,
  timelineEvery = 3,
  riot = riotClient(key),
  log = () => {},
}: CrawlOptions) {
  const t0 = Date.now();
  const items = await loadItemFacts();
  const state: CrawlState = (await store.get<CrawlState>('state2')) ?? {
    cursor: 0,
    regions: {},
    totals: { games: 0, records: 0, seeds: 0 },
    perGroup: {},
  };
  const G = RANK_GROUPS[state.cursor % RANK_GROUPS.length];
  state.cursor = (state.cursor + 1) % RANK_GROUPS.length;

  const records: GameRecord[] = [];
  const errors: string[] = [];
  const stats: RunStats = { matches: 0, skipped: 0, old: 0, seeds: 0 };

  await Promise.all(
    platforms.filter(isPlatform).map(async (platform) => {
      const route = PLATFORM_ROUTE[platform];
      const rs = (state.regions[platform] ??= { groups: {}, seen: [] });
      const gs = (rs.groups[G.id] ??= { queue: [], page: 0 });
      const seen = new Set(rs.seen);
      const bud: Budget = { used: 0, max: budget };
      try {
        if (gs.queue.length < seedsPerRun) {
          const got = await seedsFor(riot, platform, G, gs.page);
          bud.used += G.apex ? 3 : 1;
          gs.page++;
          gs.queue.push(...got.slice(0, 40));
        }
        for (let i = 0; i < seedsPerRun && gs.queue.length && bud.used < bud.max - 4; i++) {
          const seed = gs.queue.shift()!;
          stats.seeds++;
          records.push(...(await crawlSeed(riot, route, seed, items, bud, seen, { maxAgeDays, timelineEvery }, stats)));
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        errors.push(`${platform}: ${msg}`);
        log(platform, msg);
      }
      rs.seen = [...seen].slice(-15000);
    }),
  );

  // Fold the records into the build totals: one blob per champion + rank group.
  const byChamp: Record<string, GameRecord[]> = {};
  for (const r of records) (byChamp[r.c] ??= []).push(r);
  await pool(Object.keys(byChamp), 12, async (c) => {
    const k = `t2/${c}/${G.id}`;
    const doc = (await store.get<ChampionDoc>(k)) ?? { patch: null, cur: {}, prev: null };
    for (const r of byChamp[c]) {
      const bucket = patchBucket(doc, r.v);
      if (!bucket) continue;
      const role = (bucket[r.r] ??= { all: emptyTotals(), best: emptyTotals() });
      addRecord(role.all, r);
      if (r.best) addRecord(role.best, r);
    }
    for (const b of [doc.cur, doc.prev?.data])
      for (const x of Object.values(b ?? {})) {
        prune(x.all);
        prune(x.best);
      }
    doc.updated = Date.now();
    await store.set(k, doc);
  });

  // Rank averages per role.
  if (records.length) {
    const bk = `bench/${G.id}`;
    const doc = (await store.get<BenchDoc>(bk)) ?? { patch: null, cur: {}, prev: null };
    addToBench(doc, records);
    doc.updated = Date.now();
    await store.set(bk, doc);
  }

  state.totals.games += stats.matches;
  state.totals.records += records.length;
  state.totals.seeds += stats.seeds;
  state.perGroup[G.id] = (state.perGroup[G.id] ?? 0) + stats.matches;
  state.lastRun = Date.now();
  state.lastErrors = errors;
  await store.set('state2', state);
  return {
    group: G.id,
    ...stats,
    records: records.length,
    champions: Object.keys(byChamp).length,
    ms: Date.now() - t0,
    errors,
  };
}
