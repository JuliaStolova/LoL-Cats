'use client';

import { useEffect, useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Icon, RoleIcon } from '@/components/ui/Icon';
import { Pill } from '@/components/ui/Pill';
import { POSITION_LABEL } from '@/lib/game-data/roles';
import type { MatchSummary } from '@/lib/match-analysis/summarize';
import { analyzeTimeline, type TimelineAnalysis } from '@/lib/match-analysis/timeline';
import type { Timeline } from '@/lib/riot/types';
import { BenchmarkNote, CompareList } from './Compare';
import { DiffChart } from './DiffChart';
import { scoreTone } from './format';
import { Mistakes } from './Mistakes';
import { ObjectiveBoard } from './ObjectiveBoard';
import { TeamTable } from './TeamTable';

export type LoadTimeline = (matchId: string) => Promise<Timeline | null>;

/** The expanded part of a match row. Loads the match timeline on open. */
export function MatchDetail({
  s,
  loadTimeline,
  group,
}: {
  s: MatchSummary;
  loadTimeline: LoadTimeline;
  group: string;
}) {
  const { byId } = useGameData();
  // undefined = loading, null = not available
  const [tl, setTl] = useState<TimelineAnalysis | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    loadTimeline(s.id)
      .then((t) => alive && setTl(t ? analyzeTimeline(t, s) : null))
      .catch(() => alive && setTl(null));
    return () => {
      alive = false;
    };
  }, [s, loadTimeline]);

  const dragons = tl?.objectives.filter((o) => o.what === 'DRAGON');
  const roleName = s.role ? POSITION_LABEL[s.role] : null;

  return (
    <div className="anim-rise mt-3 space-y-3 border-t border-violet-100 pt-3 dark:border-white/5">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={scoreTone(s.teamScore)}>Your team {Math.round(s.teamScore)}/100</Pill>
        <Pill tone={scoreTone(s.enemyScore)}>Enemy team {Math.round(s.enemyScore)}/100</Pill>
        {s.badges.map((b) => (
          <Pill key={b.label} tone={b.tone}>
            <Icon name={b.icon} className="h-3.5 w-3.5" />
            {b.label}
          </Pill>
        ))}
      </div>
      <ObjectiveBoard s={s} dragons={dragons} />
      <Mistakes s={s} tl={tl} />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-3">
          {tl === undefined ? (
            <div className="h-48 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5" />
          ) : tl === null ? (
            <p className="text-sm opacity-60">Timeline unavailable for this game.</p>
          ) : (
            <>
              <DiffChart values={tl.team} label="Team gold lead" />
              {tl.lane && (
                <DiffChart
                  values={tl.lane}
                  label={'You vs ' + (s.opp ? (byId[s.opp.championName]?.name ?? 'laner') : 'laner')}
                />
              )}
            </>
          )}
          {tl && (
            <ul className="space-y-1.5 text-sm">
              {tl.story.length ? (
                tl.story.map((x, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span
                      className={
                        'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white ' +
                        (x.good ? (x.team ? 'bg-sky-500' : 'bg-emerald-500') : x.team ? 'bg-rose-500' : 'bg-amber-500')
                      }
                    >
                      <Icon name={x.good ? 'trendUp' : 'trendDown'} className="h-3 w-3" />
                    </span>
                    <span>{x.t}</span>
                  </li>
                ))
              ) : (
                <li className="opacity-60">An even game all the way through.</li>
              )}
            </ul>
          )}
        </div>
        <div className="space-y-2 rounded-2xl bg-white/60 p-3 dark:bg-white/[.03]">
          {s.sr && s.role && roleName ? (
            <>
              <div className="flex items-center gap-2 text-sm font-bold">
                <RoleIcon role={s.role} className="h-4 w-4 text-violet-600" />
                This game vs the average {roleName}
              </div>
              {s.bench && <CompareList values={s.v} bench={s.bench} />}
              <BenchmarkNote bench={s.bench} wanted={group} />
            </>
          ) : (
            <p className="text-sm opacity-60">Rank comparison is only for Summoner&apos;s Rift games with a role.</p>
          )}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <TeamTable rows={s.team} us me={s.me.puuid} />
        <TeamTable rows={s.enemy} me={s.me.puuid} />
      </div>
    </div>
  );
}
