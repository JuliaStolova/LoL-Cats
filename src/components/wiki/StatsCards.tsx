'use client';

/** Build and rune cards made from win-rate statistics of real ranked games. */
import { Fragment, useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { SkillGrid, WinRate } from '@/components/stats/WinRate';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Pill } from '@/components/ui/Pill';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { RiotRecs } from '@/lib/game-data/community-dragon';
import type { Champion, Role } from '@/lib/game-data/types';
import { RANK_CHOICES } from '@/lib/stats/client';
import { MIN_STATS_GAMES, SOLID_STATS_GAMES, type RankGroupFilter } from '@/lib/stats/rank-groups';
import type { BuildRecommendation } from '@/lib/stats/types';
import { bootsLabel, BOOTS_SLOT_NOTE } from '@/lib/wiki/relations';
import { cx } from '@/lib/utils';
import { AltItems, ItemWR, Label, PerkRow, Skeleton, StatLinks } from './bits';

const groupLabel = (g: RankGroupFilter) => RANK_CHOICES.find((x) => x.id === g)?.label ?? '';

function StatsSource({ rec, group }: { rec: BuildRecommendation; group: RankGroupFilter }) {
  const low = rec.games < SOLID_STATS_GAMES;
  return (
    <p className="text-sm text-violet-900/60 dark:text-violet-100/60">
      {rec.games.toLocaleString()} {group === 'ALL' ? '' : groupLabel(group) + ' '}ranked games
      {rec.who === 'best' ? ' by the best players of the rank' : ' (all players)'} ·{' '}
      {rec.patch === 'previous' ? 'previous patch (this one is still filling)' : 'patch ' + rec.patch} · overall{' '}
      <WinRate wr={rec.wr} g={rec.games} />
      {low ? (
        <span
          className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800"
          title={`Under ${SOLID_STATS_GAMES} games: win rates can still move a lot`}
        >
          low confidence
        </span>
      ) : (
        <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
          solid sample
        </span>
      )}
    </p>
  );
}

export function StatsBuildCard({
  c,
  role,
  group,
  rec,
  skillIcons,
}: {
  c: Champion;
  role: Role;
  group: RankGroupFilter;
  rec: BuildRecommendation;
  skillIcons?: Partial<Record<'Q' | 'W' | 'E' | 'R', string | null>>;
}) {
  const { itemById } = useGameData();
  const st = rec.start.best[0];
  const boots = rec.boots.best;
  const pp = rec.popularPath;
  const coreKey = rec.core.map((x) => x.id).join('-');
  return (
    <Card className="anim-rise">
      <SectionTitle icon="bag">Build by win rate</SectionTitle>
      <div className="-mt-2 mb-3">
        <StatsSource rec={rec} group={group} />
      </div>
      <p className="-mt-1 mb-3 text-xs opacity-60">
        Each option shows its win rate, the number of games it was picked in, and (in brackets) the share of all{' '}
        {c.name} games that picked it. Options picked too rarely are left out so a lucky handful of games can&apos;t
        win.
      </p>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-6">
          {st && (
            <div>
              <Label>Start</Label>
              <div className="flex items-start gap-1">
                {st.id.map((id, i) => (
                  <ItemIcon key={i} item={itemById[String(id)]} />
                ))}
              </div>
              <WinRate wr={st.wr} g={st.g} pick={st.pick} />
            </div>
          )}
          {boots.length > 0 && (
            <div>
              <Label>{bootsLabel(role)}</Label>
              <div className="flex flex-wrap items-start gap-3">
                {boots.map((x, i) =>
                  x.id ? (
                    <div key={i} className={i ? 'opacity-75' : ''}>
                      <ItemWR {...x} />
                    </div>
                  ) : (
                    <p key={i} className="text-sm opacity-70">
                      No boots <WinRate wr={x.wr} g={x.g} pick={x.pick} />
                    </p>
                  ),
                )}
              </div>
              {role === 'adc' && <p className="mt-1 max-w-xs text-[11px] opacity-60">{BOOTS_SLOT_NOTE}</p>}
            </div>
          )}
        </div>
        {rec.core.length > 0 && (
          <div>
            <Label>Core build, in order</Label>
            <div className="flex flex-wrap items-start gap-2">
              {rec.core.map((x, i) => (
                <Fragment key={i}>
                  {i > 0 && (
                    <span className="mt-3 opacity-40">
                      <Icon name="arrowRight" className="h-4 w-4" />
                    </span>
                  )}
                  <div className="rounded-2xl bg-violet-50 p-2 dark:bg-white/5">
                    <div className="mb-1 text-center text-[10px] font-black uppercase opacity-50">Item {i + 1}</div>
                    <ItemWR {...x} big />
                    {x.alts.length > 0 && (
                      <div className="mt-1.5 border-t border-violet-200/60 pt-1.5 dark:border-white/10">
                        <AltItems list={x.alts} label="or" />
                      </div>
                    )}
                  </div>
                </Fragment>
              ))}
            </div>
            {pp && pp.ids.join('-') !== coreKey && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold opacity-60">Most popular order:</span>
                {pp.ids.map((id, i) => (
                  <ItemIcon key={i} item={itemById[String(id)]} size="h-7 w-7" />
                ))}
                <WinRate wr={pp.wr} g={pp.g} pick={pp.pick} />
              </div>
            )}
          </div>
        )}
        {rec.late.length > 0 && (
          <div>
            <Label>Best other items (4th–6th)</Label>
            <div className="flex flex-wrap gap-3">
              {rec.late.map((x) => (
                <ItemWR key={x.id} {...x} />
              ))}
            </div>
          </div>
        )}
        {rec.skills && (
          <div>
            <Label>Skill order</Label>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-display text-lg font-bold">{rec.skills.order.replace(/>/g, ' › ')}</span>
              <WinRate wr={rec.skills.wr} g={rec.skills.g} pick={rec.skills.pick} />
              {rec.skills.first && (
                <span className="text-xs opacity-60">first levels: {rec.skills.first.split('').join(' › ')}</span>
              )}
            </div>
            {(rec.skills.alt || rec.skills.popular) && (
              <p className="mb-2 text-xs opacity-70">
                {rec.skills.popular && (
                  <span className="mr-3">
                    Most picked: <b>{rec.skills.popular.order.replace(/>/g, ' › ')}</b>{' '}
                    <WinRate wr={rec.skills.popular.wr} g={rec.skills.popular.g} />
                  </span>
                )}
                {rec.skills.alt && rec.skills.alt.order !== rec.skills.popular?.order && (
                  <span className="mr-3">
                    Also good: <b>{rec.skills.alt.order.replace(/>/g, ' › ')}</b>{' '}
                    <WinRate wr={rec.skills.alt.wr} g={rec.skills.alt.g} />
                  </span>
                )}
              </p>
            )}
            <SkillGrid seq={rec.skills.seq} icons={skillIcons} />
            <p className="mt-1 text-[11px] opacity-50">
              Starting items and skill orders come from the {rec.timelineGames.toLocaleString()} games whose timelines
              were read.
            </p>
          </div>
        )}
      </div>
      <StatLinks c={c} role={role} />
    </Card>
  );
}

export function StatsRunesCard({ rec, recs }: { rec: BuildRecommendation; recs: RiotRecs | null | undefined }) {
  const [alt, setAlt] = useState(0);
  // back to the first rune page when the recommendation changes
  const [seenRec, setSeenRec] = useState(rec);
  if (seenRec !== rec) {
    setSeenRec(rec);
    setAlt(0);
  }
  if (recs === undefined)
    return (
      <Card>
        <Skeleton />
      </Card>
    );
  const pages = rec.runes.best;
  if (!recs || !pages.length) return null;
  const page = pages[Math.min(alt, pages.length - 1)];
  const ids = page.id;
  const pg = {
    primary: recs.style[ids[0]],
    keystone: recs.perk[ids[1]],
    minors: ids.slice(2, 5).map((i) => recs.perk[i]),
    secondary: recs.style[ids[5]],
    sec: ids.slice(6, 8).map((i) => recs.perk[i]),
    shards: ids.slice(8).map((i) => recs.perk[i]),
  };
  const sp = rec.spells.best[0];
  const pop = rec.runes.popular;
  return (
    <Card className="anim-rise">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <SectionTitle icon="sparkles" sub="Rune pages and spells ranked by win rate">
          Runes & spells
        </SectionTitle>
        {pages.length > 1 && (
          <div className="flex gap-1">
            {pages.map((x, i) => (
              <button
                key={i}
                onClick={() => setAlt(i)}
                className={cx(
                  'rounded-full px-3 py-1 text-xs font-bold',
                  alt === i ? 'bg-violet-600 text-white' : 'bg-violet-100 dark:bg-white/5',
                )}
              >
                {i === 0 ? 'Best' : 'Alt ' + i} {Math.round(x.wr * 100)}%
              </button>
            ))}
          </div>
        )}
      </div>
      <div key={alt} className="anim-pop">
        <p className="mb-2">
          <WinRate wr={page.wr} g={page.g} pick={page.pick} />
          {pop && pop.id.join('.') !== ids.join('.') && (
            <span className="ml-2 text-xs opacity-60">
              · most picked page: {recs.perk[pop.id[1]]?.name ?? ''} + {recs.style[pop.id[5]]?.name ?? ''}{' '}
              <WinRate wr={pop.wr} g={pop.g} pick={pop.pick} />
            </span>
          )}
        </p>
        <RunePageView pg={pg} />
        {sp && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Label>Summoner spells</Label>
            {sp.id.map(
              (id) =>
                recs.spell[id] && (
                  <span key={id} className="flex items-center gap-1.5 text-sm font-bold">
                    <img src={recs.spell[id].img ?? ''} alt="" className="h-8 w-8 rounded-lg" />
                    {recs.spell[id].name}
                  </span>
                ),
            )}
            <WinRate wr={sp.wr} g={sp.g} pick={sp.pick} />
          </div>
        )}
      </div>
    </Card>
  );
}

/** Two-column rune page (primary tree | secondary tree + shards). */
export function RunePageView({
  pg,
}: {
  pg: {
    primary?: { name: string; img: string | null };
    secondary?: { name: string; img: string | null };
    keystone?: RiotRecs['perk'][number];
    minors: (RiotRecs['perk'][number] | undefined)[];
    sec: (RiotRecs['perk'][number] | undefined)[];
    shards: (RiotRecs['perk'][number] | undefined)[];
  };
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2 rounded-2xl bg-violet-50 p-3 dark:bg-white/5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider opacity-70">
          {pg.primary?.img && <img src={pg.primary.img} alt="" className="h-5 w-5" />}
          {pg.primary?.name}
        </div>
        <PerkRow p={pg.keystone} big />
        {pg.minors.map((p, i) => (
          <PerkRow key={i} p={p} />
        ))}
      </div>
      <div className="space-y-2 rounded-2xl bg-wine-50 p-3 dark:bg-white/5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider opacity-70">
          {pg.secondary?.img && <img src={pg.secondary.img} alt="" className="h-5 w-5" />}
          {pg.secondary?.name}
        </div>
        {pg.sec.map((p, i) => (
          <PerkRow key={i} p={p} />
        ))}
        <div className="pt-2">
          <Label>Shards</Label>
        </div>
        <div className="flex flex-wrap gap-1">{pg.shards.map((p, i) => p && <Pill key={i}>{p.name}</Pill>)}</div>
      </div>
    </div>
  );
}

/** Yellow note explaining why Riot's recommendation is shown instead of stats. */
export function StatsNote({
  status,
  games,
  group,
  roleLabel,
  c,
  who,
}: {
  status: 'thin' | 'unavailable';
  games: number;
  group: RankGroupFilter;
  roleLabel: string;
  c: Champion;
  who: 'all' | 'best';
}) {
  const msg =
    status === 'unavailable'
      ? "Win-rate stats couldn't be loaded right now, so this is Riot's recommendation."
      : `Not enough ${group === 'ALL' ? '' : groupLabel(group) + ' '}${roleLabel} ${c.name} games${who === 'best' ? ' from the best players' : ''} collected yet (${games.toLocaleString()} so far, need ${MIN_STATS_GAMES}).${who === 'best' ? ' Try "All players" – it fills about ten times faster.' : ''} The kitties collect new games every few minutes; until then this is Riot's recommendation.`;
  return (
    <p className="anim-rise flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
      <Icon name="info" className="mt-0.5 h-4 w-4" />
      <span>{msg}</span>
    </p>
  );
}
