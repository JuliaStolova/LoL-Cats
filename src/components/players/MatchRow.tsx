'use client';

import { useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Icon, RoleIcon, type IconName } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pill } from '@/components/ui/Pill';
import { POSITION_LABEL } from '@/lib/game-data/roles';
import type { MatchSummary } from '@/lib/match-analysis/summarize';
import { cx } from '@/lib/utils';
import { ChampIcon } from './ChampIcon';
import { ago, BLUE, RED, scoreTone, scoreWord } from './format';
import { MatchDetail, type LoadTimeline } from './MatchDetail';

/** Tiny dragons/barons/towers count shown on wide screens. */
function MiniObj({ s }: { s: MatchSummary }) {
  const n = (side: 'us' | 'them', k: string) => s.objectives[side][k]?.kills ?? 0;
  const objs: [string, IconName][] = [
    ['dragon', 'dragon'],
    ['baron', 'baron'],
    ['tower', 'tower'],
  ];
  return (
    <div className="hidden flex-col gap-0.5 text-[11px] font-bold md:flex">
      {(['us', 'them'] as const).map((side) => (
        <div key={side} className="flex items-center gap-2" style={{ color: side === 'us' ? BLUE : RED }}>
          {objs.map(([k, icon]) => (
            <span
              key={k}
              className="inline-flex items-center gap-0.5"
              title={(side === 'us' ? 'Your ' : 'Enemy ') + k + 's'}
            >
              <Icon name={icon} className="h-3.5 w-3.5" />
              {n(side, k)}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** One game in the match history list. Click to expand the details. */
export function MatchRow({ s, loadTimeline, group }: { s: MatchSummary; loadTimeline: LoadTimeline; group: string }) {
  const { itemById } = useGameData();
  const [open, setOpen] = useState(false);
  const border = s.remake ? 'border-l-violet-300' : s.win ? 'border-l-sky-400' : 'border-l-wine-400';
  const b = s.bench?.values;
  // green when at or above the rank average, red below; neutral when there's no measured average yet
  const vs = (v: number, avg: number | null | undefined) =>
    avg == null ? '' : v >= avg ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300';
  const item = (id: number, i: number, title?: string) => {
    const it = itemById[String(id)];
    return it ? (
      <Img
        key={i}
        src={it.img}
        alt={it.name}
        title={title ? `${it.name} · ${title}` : it.name}
        className="h-7 w-7 rounded-lg border-2 border-violet-300/70 dark:border-violet-400/30"
      />
    ) : (
      <span key={i} className="h-7 w-7 rounded-lg bg-violet-100 dark:bg-white/5" />
    );
  };
  return (
    <li
      className={
        'anim-rise rounded-2xl border border-l-[6px] border-violet-100 bg-white/60 p-3 dark:border-white/5 dark:bg-white/[.03] ' +
        border
      }
    >
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full flex-wrap items-center gap-3 text-left"
        aria-expanded={open}
      >
        <div className="w-24 shrink-0">
          <div
            className={
              'font-display text-lg font-bold ' +
              (s.remake ? 'opacity-60' : s.win ? 'text-sky-600 dark:text-sky-300' : 'text-wine-600 dark:text-wine-300')
            }
          >
            {s.remake ? 'Remake' : s.win ? 'Victory' : 'Defeat'}
          </div>
          <div className="text-[11px] opacity-60">{s.queue}</div>
          <div className="text-[11px] opacity-60">
            {Math.round(s.minutes)} min · {ago(s.when)}
          </div>
        </div>
        <ChampIcon champ={s.champ} size={48} level={s.level} />
        <div className="w-28">
          <div className="font-bold">
            {s.k} / <span className="text-rose-500">{s.d}</span> / {s.a}
          </div>
          <div className="flex items-center gap-1 text-xs opacity-70">
            {s.kda.toFixed(2)} KDA · {s.role && <RoleIcon role={s.role} className="h-3.5 w-3.5" />}
            {s.role ? POSITION_LABEL[s.role] : ''}
          </div>
          {s.badges[0] && (
            <div className="mt-0.5">
              <Pill tone={s.badges[0].tone} className="!px-1.5 !text-[10px]">
                <Icon name={s.badges[0].icon} className="h-3 w-3" />
                {s.badges[0].label}
              </Pill>
            </div>
          )}
        </div>
        <div className="w-28 text-xs" title={b ? 'Green = at or above the measured average for this role' : undefined}>
          <div>
            <b className={vs(s.csm, b?.csm)}>{s.csm.toFixed(1)}</b> CS/min
          </div>
          <div>
            <b className={vs(s.dmgm, b?.dmgm)}>{Math.round(s.dmgm)}</b> dmg/min
          </div>
          <div>
            <b className={vs(s.vism, b?.vism)}>{s.vism.toFixed(2)}</b> vision/min
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {s.items.map((id, i) => item(id, i))}
          {/* Season 2026: bot laners' boots live in the extra role-quest slot */}
          {s.roleBoundItem > 0 && (
            <span className="ml-1 rounded-lg ring-2 ring-amber-400/80" title="Role-quest slot">
              {item(s.roleBoundItem, 99, 'role-quest slot')}
            </span>
          )}
        </div>
        <MiniObj s={s} />
        <div className="ml-auto text-right">
          <Pill tone={scoreTone(s.score)} className="!text-sm">
            <Icon name="paw" className="h-3.5 w-3.5" />
            {Math.round(s.score)}
            <span className="text-[10px] opacity-60">/100</span>
          </Pill>
          <div className="mt-1 text-[11px] opacity-60">{scoreWord(s.score)}</div>
        </div>
        <Icon name="chevronDown" className={cx('h-5 w-5 text-violet-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && <MatchDetail s={s} loadTimeline={loadTimeline} group={group} />}
    </li>
  );
}
