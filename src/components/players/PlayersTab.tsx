'use client';

import { useCallback, useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { useMainChamp } from '@/components/providers/MainChampProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { profileIconImg } from '@/lib/game-data/ddragon';
import { useLocalState, writeLocal } from '@/lib/hooks/useLocalState';
import { resolveBenchmarks, type Benchmarks } from '@/lib/match-analysis/benchmarks';
import { demoProfile } from '@/lib/match-analysis/demo';
import { playerLinks, riotApi, RiotApiError, tierLabel } from '@/lib/match-analysis/riot-api';
import { summarizeMatch, type MatchSummary } from '@/lib/match-analysis/summarize';
import { REGIONS, type Platform } from '@/lib/riot/platforms';
import type { LeagueEntry, Match, Profile } from '@/lib/riot/types';
import { loadBenchmarks } from '@/lib/stats/client';
import { groupOfTier, type RankGroupFilter } from '@/lib/stats/rank-groups';
import { cx } from '@/lib/utils';
import { TIER_TONE } from './format';
import type { LoadTimeline } from './MatchDetail';
import { MatchRow } from './MatchRow';
import { RoleCompare, TagsCard } from './Overview';

const COUNTS = [10, 20, 30] as const;
type Count = (typeof COUNTS)[number];

interface Done {
  status: 'done';
  profile: Profile;
  sums: MatchSummary[];
  benches: Benchmarks;
  group: RankGroupFilter;
  rankText: string;
  mostPlayed: { id: string; n: number } | null;
  loadTimeline: LoadTimeline;
  demo?: boolean;
}
type State =
  | { status: 'idle' }
  | { status: 'loading'; progress?: string }
  | { status: 'error'; msg: string }
  | { status: 'nolive'; code: string }
  | Done;

const parseRiotId = (q: string) => {
  const m = q.trim().match(/^(.+?)\s*#\s*(.+)$/);
  return m ? { name: m[1].trim(), tag: m[2].trim() } : null;
};

/** Measured rank averages for the player's group, falling back to all ranks. Never throws. */
async function benchmarksFor(group: RankGroupFilter): Promise<Benchmarks> {
  const [own, all] = await Promise.all([
    loadBenchmarks(group).catch(() => null),
    group === 'ALL' ? null : loadBenchmarks('ALL').catch(() => null),
  ]);
  return resolveBenchmarks(group, own, all ?? own);
}

function RankBadge({ r, label }: { r?: LeagueEntry; label: string }) {
  if (!r) return null;
  return (
    <div className="rounded-2xl bg-violet-50 px-3 py-2 dark:bg-white/5">
      <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">{label}</div>
      <div className="font-display text-lg font-bold" style={{ color: TIER_TONE[r.tier] }}>
        {tierLabel(r)} · {r.leaguePoints} LP
      </div>
      <div className="text-xs opacity-70">
        {r.wins}W {r.losses}L · {Math.round((r.wins / Math.max(1, r.wins + r.losses)) * 100)}%
      </div>
    </div>
  );
}

export function PlayersTab() {
  const data = useGameData();
  const { byId, version } = data;
  const { main, setMain } = useMainChamp();
  const [q, setQ] = useLocalState('playerQ', '');
  const [platform, setPlatform] = useLocalState<Platform>('playerRegion', 'euw1');
  const [count, setCount] = useLocalState<Count>('playerCount', 10);
  const [state, setState] = useState<State>({ status: 'idle' });
  const [links, setLinks] = useState<[string, string][] | null>(null);
  const [prevMain, setPrevMain] = useState<string | null>(null);

  /** Turns a profile + raw matches into the summaries the page shows. */
  const finish = async (profile: Profile, matches: Match[], loadTimeline: LoadTimeline, demo = false) => {
    const solo =
      profile.ranks.find((r) => r.queueType === 'RANKED_SOLO_5x5') ??
      profile.ranks.find((r) => r.queueType === 'RANKED_FLEX_SR');
    const group: RankGroupFilter = groupOfTier(solo?.tier) ?? 'ALL';
    if (solo && !demo) writeLocal('myBracket', group); // the wiki's rank filter starts at the player's rank
    const benches = await benchmarksFor(group);
    const sums = matches.map((m) => summarizeMatch(data, m, profile.account.puuid, benches)).filter((s) => s.champ);

    const counts: Record<string, number> = {};
    sums.forEach((s) => s.champ && (counts[s.champ.id] = (counts[s.champ.id] ?? 0) + 1));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    if (top) {
      setPrevMain(main);
      setMain(top[0]);
    }
    setState({
      status: 'done',
      profile,
      sums,
      benches,
      group,
      rankText: solo ? tierLabel(solo) : 'Unranked',
      mostPlayed: top ? { id: top[0], n: top[1] } : null,
      loadTimeline,
      demo,
    });
  };

  const runDemo = (n: Count = count) => {
    const p = parseRiotId(q) ?? { name: 'Kitty', tag: 'MEOW' };
    const demo = demoProfile(data, p.name, p.tag, n);
    void finish(demo, demo.matches, async (id) => demo.timelines[id] ?? null, true);
  };

  /** Calls the Riot proxy; on a rate limit (429) waits as Riot asks and retries, up to twice. */
  const callRiot = useCallback(async function call<T>(fn: () => Promise<T>, tries = 2): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (!(e instanceof RiotApiError) || e.status !== 429 || !tries) throw e;
      const wait = Math.min(30, Number(e.retryAfter) || 10);
      setState((s) =>
        s.status === 'loading'
          ? { ...s, progress: (s.progress ? s.progress + ' · ' : '') + `Riot says slow down, waiting ${wait}s…` }
          : s,
      );
      await new Promise((r) => setTimeout(r, wait * 1000));
      return call(fn, tries - 1);
    }
  }, []);

  const search = async (n: Count = count) => {
    const p = parseRiotId(q);
    if (!p) return setState({ status: 'error', msg: 'Write the Riot ID as Name#TAG (for example Faker#KR1).' });
    setLinks(playerLinks(p.name, p.tag, platform));
    setState({ status: 'loading' });
    try {
      const prof = await callRiot(() => riotApi({ op: 'profile', platform, id: `${p.name}#${p.tag}`, count: n }));
      const matches: Match[] = [];
      // 3 at a time keeps us well under Riot's rate limit
      for (let i = 0; i < prof.matchIds.length; i += 3) {
        const batch = await Promise.all(
          prof.matchIds
            .slice(i, i + 3)
            .map((id) => callRiot(() => riotApi({ op: 'match', platform, id })).catch(() => null)),
        );
        matches.push(...batch.filter((m): m is Match => !!m));
        setState({ status: 'loading', progress: `${matches.length}/${prof.matchIds.length}…` });
      }
      await finish(prof, matches, (id) => riotApi({ op: 'timeline', platform, id }));
    } catch (e) {
      if (e instanceof RiotApiError && (e.code === 'no-function' || e.code === 'no-key'))
        setState({ status: 'nolive', code: e.code });
      else setState({ status: 'error', msg: e instanceof Error ? e.message : 'Something went wrong.' });
    }
  };

  const st = state;
  const done = st.status === 'done' ? st : null;
  const avg = (f: (s: MatchSummary) => number) =>
    done?.sums.length ? done.sums.reduce((a, s) => a + f(s), 0) / done.sums.length : 0;
  const solo = done?.profile.ranks.find((r) => r.queueType === 'RANKED_SOLO_5x5');
  const flex = done?.profile.ranks.find((r) => r.queueType === 'RANKED_FLEX_SR');

  return (
    <div className="space-y-4">
      <Card className="anim-rise">
        <SectionTitle
          icon="search"
          sub="Look up any player by Riot ID. You'll get their match history scored by the kitties, plus quick links to DPM.lol, op.gg and more."
        >
          Find a summoner
        </SectionTitle>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Name#TAG"
            aria-label="Riot ID"
            className="min-w-0 flex-1 rounded-2xl border border-violet-200 bg-white px-4 py-3 text-base outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"
          />
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as Platform)}
            aria-label="Region"
            className="rounded-2xl border border-violet-200 bg-white px-3 py-3 font-bold dark:border-violet-400/20 dark:bg-[#2a1736]"
          >
            {REGIONS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <Button type="submit" variant="primary" className="!px-6 !py-3 !text-base" disabled={st.status === 'loading'}>
            {st.status === 'loading' ? (
              'Searching…'
            ) : (
              <>
                <Icon name="search" className="h-4 w-4" />
                Search
              </>
            )}
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold opacity-60">Games:</span>
          <div
            className="inline-flex rounded-xl bg-violet-100 p-0.5 dark:bg-white/5"
            role="radiogroup"
            aria-label="Number of games"
          >
            {COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={count === n}
                disabled={st.status === 'loading'}
                onClick={() => {
                  if (n === count) return;
                  setCount(n);
                  if (done) void (done.demo ? runDemo(n) : search(n));
                }}
                className={cx(
                  'rounded-lg px-3 py-1 text-sm font-bold transition disabled:opacity-50',
                  count === n
                    ? 'bg-white text-violet-800 shadow dark:bg-violet-600 dark:text-white'
                    : 'text-violet-700 hover:text-violet-900 dark:text-violet-200',
                )}
              >
                {n}
              </button>
            ))}
          </div>
          {count > 10 && <span className="text-[11px] opacity-50">More games take a little longer to load.</span>}
        </div>
        {links && (
          <div className="anim-rise mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold opacity-60">Open on:</span>
            {links.map(([n, u]) => (
              <a
                key={n}
                href={u}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-wine-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:brightness-110"
              >
                {n}
                <Icon name="external" className="h-3 w-3" />
              </a>
            ))}
          </div>
        )}
        {st.status === 'loading' && st.progress && (
          <p className="mt-2 text-sm opacity-70">
            {/^\d/.test(st.progress) ? 'Loading matches ' : ''}
            {st.progress}
          </p>
        )}
        {st.status === 'error' && (
          <p className="mt-3 rounded-2xl bg-rose-100 p-3 text-sm font-semibold text-rose-800 dark:bg-rose-500/15 dark:text-rose-200">
            <Icon name="catSad" className="mr-1 h-5 w-5 align-[-4px]" />
            {st.msg}
          </p>
        )}
      </Card>

      {st.status === 'nolive' && (
        <Card className="anim-rise">
          <SectionTitle icon="key">Live match history isn&apos;t switched on here yet</SectionTitle>
          <div className="space-y-2 text-sm leading-relaxed opacity-90">
            <p>
              DPM.lol, op.gg and u.gg don&apos;t let other websites read their data, so use the links above to open the
              player there. To see match history <b>right here</b>, LoL Cats talks to Riot&apos;s official API through
              its own server route (<code>/api/riot</code>). That needs a Riot API key on the server:
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>
                Log in at{' '}
                <a
                  className="font-bold underline"
                  href="https://developer.riotgames.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  developer.riotgames.com
                </a>{' '}
                and copy your API key.
              </li>
              <li>
                Locally: put it in <code className="rounded bg-violet-100 px-1 dark:bg-white/10">.env.local</code> as{' '}
                <code>RIOT_API_KEY=…</code>. On Netlify: Site configuration → Environment variables.
              </li>
              <li>Restart / redeploy, then search again.</li>
            </ol>
            <p className="opacity-70">
              {st.code === 'no-key'
                ? 'The server is running, but RIOT_API_KEY is missing.'
                : 'The /api/riot route could not be reached.'}
            </p>
          </div>
          <Button className="mt-3" onClick={() => runDemo()}>
            <Icon name="paw" className="h-4 w-4" />
            Show a demo with made-up games
          </Button>
        </Card>
      )}

      {done && (
        <div className="space-y-4">
          {done.demo && (
            <p className="rounded-2xl bg-amber-100 p-3 text-center text-sm font-bold text-amber-900">
              Demo mode: these games are made up so you can see how it works.
            </p>
          )}
          <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
            <Card className="anim-rise">
              <div className="flex items-center gap-4">
                <Img
                  src={
                    done.profile.summoner && version
                      ? profileIconImg(version, done.profile.summoner.profileIconId)
                      : null
                  }
                  alt=""
                  className="h-16 w-16 rounded-2xl border-2 border-violet-300"
                />
                <div className="min-w-0">
                  <div className="truncate font-display text-2xl font-bold">
                    {done.profile.account.gameName}
                    <span className="opacity-50">#{done.profile.account.tagLine}</span>
                  </div>
                  <div className="text-sm opacity-70">Level {done.profile.summoner?.summonerLevel ?? '?'}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <RankBadge r={solo} label="Solo/Duo" />
                <RankBadge r={flex} label="Flex" />
                {!solo && !flex && (
                  <div className="col-span-2 rounded-2xl bg-violet-50 p-3 text-sm opacity-70 dark:bg-white/5">
                    Unranked this season, so we compare with all ranks.
                  </div>
                )}
              </div>
              {done.mostPlayed && byId[done.mostPlayed.id] && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-100 to-wine-100 p-3 dark:from-violet-500/15 dark:to-wine-500/15">
                  <CatAvatar champ={byId[done.mostPlayed.id]} size={84} animated />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider opacity-60">
                      Most played · {done.mostPlayed.n} of {done.sums.length} games
                    </div>
                    <div className="font-display text-xl font-bold">{byId[done.mostPlayed.id].name}</div>
                    <div className="text-xs opacity-70">
                      This kitty is now your site mascot.{' '}
                      {prevMain !== null && prevMain !== done.mostPlayed.id && (
                        <button
                          className="font-bold underline"
                          onClick={() => {
                            setMain(prevMain);
                            setPrevMain(null);
                          }}
                        >
                          undo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </Card>
            <Card className="anim-rise">
              <SectionTitle
                icon="chart"
                sub={`Last ${done.sums.length} games · ${Math.round(avg((s) => (s.win ? 1 : 0)) * 100)}% wins · average kitty score ${Math.round(avg((s) => s.score))}/100`}
              >
                You vs the average {done.rankText === 'Unranked' ? '' : done.rankText.split(' ')[0] + ' '}player
              </SectionTitle>
              <RoleCompare sums={done.sums} benches={done.benches} group={done.group} />
            </Card>
          </div>
          <TagsCard sums={done.sums} benches={done.benches} />
          <Card className="anim-rise">
            <SectionTitle
              icon="gamepad"
              sub="Tap a game to see objectives, gold leads over time, team scores, mistakes (with sources) and how you did against your rank."
            >
              Match history
            </SectionTitle>
            {done.sums.length ? (
              <ul className="space-y-2">
                {done.sums.map((s) => (
                  <MatchRow key={s.id} s={s} loadTimeline={done.loadTimeline} group={done.group} />
                ))}
              </ul>
            ) : (
              <p className="text-sm opacity-60">No recent games found.</p>
            )}
          </Card>
        </div>
      )}

      {st.status === 'idle' && (
        <Card className="anim-rise text-center">
          <div className="flex justify-center">
            {byId.Yuumi && <CatAvatar champ={byId.Yuumi} size={120} animated />}
          </div>
          <p className="mt-2 text-sm opacity-70">Search for a Riot ID to see their games scored by the kitties.</p>
          <Button className="mt-3" onClick={() => runDemo()}>
            <Icon name="paw" className="h-4 w-4" />
            Or try a demo profile
          </Button>
        </Card>
      )}
    </div>
  );
}
