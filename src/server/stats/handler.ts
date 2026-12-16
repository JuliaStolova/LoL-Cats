/**
 * /api/builds — reads the crawler's totals.
 *
 *   GET /api/builds?op=status
 *   GET /api/builds?op=champ&id=103&group=GOLD_PLAT&role=MIDDLE&who=all
 *   GET /api/builds?op=bench&group=GOLD_PLAT
 */
import { isRiotPosition, RIOT_POSITIONS } from '@/lib/game-data/roles';
import type { RiotPosition } from '@/lib/game-data/types';
import { MIN_STATS_GAMES, RANK_GROUPS, isRankGroupFilter, type RankGroupId } from '@/lib/stats/rank-groups';
import type { BenchResponse, ChampionStatsResponse, CrawlerStatus, RoleBenchmark } from '@/lib/stats/types';
import { json } from '../http';
import { mergeTotals } from './aggregate';
import type { BenchDoc, BenchSums, ChampionDoc } from './crawler';
import { recommend } from './recommend';
import type { StatsStore } from './store';
import { patchCmp } from './util';

export async function handleBuilds(request: Request, store: StatsStore): Promise<Response> {
  const url = new URL(request.url);
  const op = url.searchParams.get('op') || 'champ';
  if (op === 'status') return json(await status(store), 200, 'public, max-age=30');
  if (op === 'champ') {
    const id = url.searchParams.get('id') || '';
    const group = url.searchParams.get('group') || 'ALL';
    const role = url.searchParams.get('role') || '';
    const who = url.searchParams.get('who') === 'best' ? 'best' : 'all';
    if (!/^\d{1,4}$/.test(id) || !isRankGroupFilter(group) || !isRiotPosition(role))
      return json({ error: 'bad-request' }, 400);
    return json(await championStats(store, Number(id), group, role, who), 200, 'public, max-age=600');
  }
  if (op === 'probe') {
    // TEMPORARY: timing probe for a production-only hang. Remove after use.
    const t0 = Date.now();
    const out: Record<string, unknown> = {};
    const withTimeout = <T,>(p: Promise<T>) => Promise.race([p, new Promise((r) => setTimeout(() => r('TIMEOUT'), 4000))]);
    for (const g of RANK_GROUPS) {
      const t = Date.now();
      const d = await withTimeout(store.get<ChampionDoc>(`t2/${url.searchParams.get('id') || 1}/${g.id}`));
      out[g.id] = { ms: Date.now() - t, type: d === 'TIMEOUT' ? 'TIMEOUT' : d == null ? 'null' : typeof d, size: d && d !== 'TIMEOUT' ? JSON.stringify(d).length : 0 };
    }
    const t = Date.now();
    const stats = await withTimeout(championStats(store, Number(url.searchParams.get('id') || 1), 'ALL', 'TOP', 'all'));
    out.stats = { ms: Date.now() - t, timeout: stats === 'TIMEOUT' };
    const { getStore } = await import('@netlify/blobs');
    const id = url.searchParams.get('id') || 1;
    for (const consistency of ['strong', 'eventual'] as const) {
      const bs = getStore({ name: 'lolcats-builds', consistency });
      let t1 = Date.now();
      const g = await withTimeout(bs.get(`t2/${id}/MASTER_PLUS`, { type: 'json' }));
      out['get_' + consistency] = { ms: Date.now() - t1, v: g === 'TIMEOUT' ? 'TIMEOUT' : g == null ? 'null' : 'object' };
      t1 = Date.now();
      const l = (await withTimeout(bs.list({ prefix: `t2/${id}/` }))) as { blobs?: { key: string }[] } | string;
      out['list_' + consistency] = { ms: Date.now() - t1, v: typeof l === 'string' ? l : l.blobs?.map((b) => b.key) };
      t1 = Date.now();
      const m = await withTimeout(bs.getMetadata(`t2/${id}/MASTER_PLUS`));
      out['meta_' + consistency] = { ms: Date.now() - t1, v: m === 'TIMEOUT' ? 'TIMEOUT' : m == null ? 'null' : 'object' };
    }
    out.total = Date.now() - t0;
    return json(out);
  }
  if (op === 'bench') {
    const group = url.searchParams.get('group') || 'ALL';
    if (!isRankGroupFilter(group)) return json({ error: 'bad-request' }, 400);
    return json(await benchmarks(store, group), 200, 'public, max-age=600');
  }
  return json({ error: 'bad-op' }, 400);
}

async function status(store: StatsStore): Promise<CrawlerStatus & { store: string }> {
  const [s, beat] = await Promise.all([
    store.get<{
      lastRun?: number;
      totals?: CrawlerStatus['totals'];
      perGroup?: CrawlerStatus['perGroup'];
      regions?: object;
      lastErrors?: string[];
    }>('state2'),
    store.get('heartbeat').catch(() => null),
  ]);
  return {
    store: store.kind,
    lastRun: s?.lastRun ?? null,
    totals: s?.totals ?? {},
    perGroup: s?.perGroup ?? {},
    regions: Object.keys(s?.regions ?? {}),
    lastErrors: s?.lastErrors ?? [],
    heartbeat: beat,
  };
}

export async function championStats(
  store: StatsStore,
  id: number,
  group: RankGroupId | 'ALL',
  role: RiotPosition,
  who: 'all' | 'best',
): Promise<ChampionStatsResponse> {
  const docs = await Promise.all(
    RANK_GROUPS.map(async (g) => [g.id, await store.get<ChampionDoc>(`t2/${id}/${g.id}`)] as const),
  );

  // The newest patch seen in any group.
  let patch: string | null = null;
  for (const [, d] of docs) if (d?.patch && patchCmp(d.patch, patch) > 0) patch = d.patch;

  const bucketFor = (d: ChampionDoc, wantPrevious: boolean) => {
    if (!wantPrevious) return d.patch === patch ? d.cur : d.prev?.patch === patch ? d.prev.data : null;
    // previous patch: whatever is older than the newest patch
    if (d.prev?.patch && patchCmp(d.prev.patch, patch) < 0) return d.prev.data;
    return d.patch !== patch ? d.cur : null;
  };

  const coverage: ChampionStatsResponse['coverage'] = {};
  for (const [gid, d] of docs) {
    const b = d && bucketFor(d, false);
    if (b)
      for (const [r, x] of Object.entries(b))
        (coverage[gid] ??= {})[r as RiotPosition] = { all: x.all.g, best: x.best.g };
  }

  const totals = (previous: boolean) =>
    mergeTotals(
      docs
        .filter(([gid]) => group === 'ALL' || gid === group)
        .map(([, d]) => (d ? bucketFor(d, previous)?.[role]?.[who] : null)),
    );

  let A = totals(false);
  let previous = false;
  // Early in a new patch there are few games: show the previous patch if it has more.
  if (A.g < MIN_STATS_GAMES) {
    const B = totals(true);
    if (B.g > A.g) {
      A = B;
      previous = true;
    }
  }
  return {
    id,
    patch,
    previous,
    coverage,
    rec: recommend(A, { group, role, who, patch: previous ? 'previous' : patch }),
  };
}

const BENCH_FIELDS = ['csm', 'gpm', 'dmgm', 'share', 'kp', 'kda', 'deaths', 'vism', 'cw'] as const;

/** Turns summed stats into averages per role. Uses the current and previous patch together. */
export async function benchmarks(store: StatsStore, group: RankGroupId | 'ALL'): Promise<BenchResponse> {
  const docs = (
    await Promise.all(
      RANK_GROUPS.filter((g) => group === 'ALL' || g.id === group).map((g) => store.get<BenchDoc>(`bench/${g.id}`)),
    )
  ).filter((d): d is BenchDoc => d != null);
  const sums: Partial<Record<RiotPosition, BenchSums>> = {};
  for (const d of docs)
    for (const src of [d.cur, d.prev?.data])
      for (const [role, S] of Object.entries(src ?? {}) as [RiotPosition, BenchSums][]) {
        const T = (sums[role] ??= { n: 0, cs10n: 0 });
        for (const [k, v] of Object.entries(S) as [keyof BenchSums, number][]) T[k] = (T[k] ?? 0) + v;
      }
  const roles: BenchResponse['roles'] = {};
  for (const role of RIOT_POSITIONS) {
    const T = sums[role];
    if (!T?.n) continue;
    const avg = Object.fromEntries(BENCH_FIELDS.map((k) => [k, (T[k] ?? 0) / T.n])) as Omit<
      RoleBenchmark,
      'games' | 'cs10'
    >;
    roles[role] = { games: T.n, ...avg, cs10: T.cs10n ? (T.cs10 ?? 0) / T.cs10n : null };
  }
  return { group, patches: docs.map((d) => d.patch), roles };
}
