'use client';

import { useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Icon, type IconName } from '@/components/ui/Icon';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { ARCH_LABEL } from '@/lib/game-data/champion-knowledge';
import type { Playstyle } from '@/lib/game-data/community-dragon';
import { ROLE_TIPS } from '@/lib/game-data/fallback-builds';
import { roleInfo } from '@/lib/game-data/roles';
import type { Champion, ChampionDetail, Role } from '@/lib/game-data/types';
import type { BuildRecommendation } from '@/lib/stats/types';
import { guideFor, type GuideBuild } from '@/lib/wiki/guide';
import { buildFor } from '@/lib/wiki/relations';
import { cleanText, cx } from '@/lib/utils';

export function PlaystyleCard({ play }: { play: Playstyle }) {
  const P = play.playstyleInfo;
  const rows: [IconName, string, number][] = [
    ['burst', 'Damage', P.damage],
    ['shield', 'Toughness', P.durability],
    ['swirl', 'Crowd control', P.crowdControl],
    ['wind', 'Mobility', P.mobility],
    ['heart', 'Utility', P.utility],
  ];
  const dmgType: Record<string, string> = { kPhysical: 'physical', kMagic: 'magic', kMixed: 'mixed' };
  return (
    <Card className="anim-rise">
      <SectionTitle icon="chart" sub="Riot's official playstyle ratings">
        Playstyle
      </SectionTitle>
      <ul className="space-y-2">
        {rows.map(([icon, label, v]) => (
          <li key={label} className="flex items-center gap-2 text-sm">
            <span className="flex w-36 shrink-0 items-center gap-1.5 font-semibold">
              <span className="text-violet-600 dark:text-violet-300">
                <Icon name={icon} className="h-4 w-4" />
              </span>
              {label}
            </span>
            <span className="flex flex-1 gap-1">
              {[1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cx(
                    'h-2.5 flex-1 rounded-full',
                    i <= v ? 'bg-gradient-to-r from-violet-500 to-wine-500' : 'bg-violet-100 dark:bg-white/10',
                  )}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
      {play.tacticalInfo && (
        <p className="mt-3 text-xs opacity-60">
          Damage type: {dmgType[play.tacticalInfo.damageType] ?? play.tacticalInfo.damageType}
        </p>
      )}
    </Card>
  );
}

type Phase = 'early' | 'mid' | 'late';
const PHASES: [Phase, IconName, string, string][] = [
  ['early', 'sprout', 'Early game', '0–14 min'],
  ['mid', 'swords', 'Mid game', '14–25 min'],
  ['late', 'crown', 'Late game', '25+ min'],
];

/** The long early / mid / late "how to play" guide. */
export function GuideCard({
  c,
  role,
  d,
  rec,
}: {
  c: Champion;
  role: Role;
  d: ChampionDetail | null | false;
  rec: BuildRecommendation | null;
}) {
  const data = useGameData();
  const [phase, setPhase] = useState<Phase>('early');
  const fb = buildFor(c, role);
  const build: GuideBuild = rec
    ? { start: rec.start.best[0]?.id, core: rec.core.map((x) => x.id), late: rec.late.map((x) => x.id) }
    : { start: [fb.start], core: fb.core, late: fb.situational };
  const g = guideFor(data, c, role, { d, build, skills: rec?.skills });
  return (
    <Card className="anim-rise">
      <SectionTitle icon="map" sub={`${c.name} ${roleInfo(role).label} guide · ${ARCH_LABEL[c.arch]}`}>
        How to play
      </SectionTitle>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist">
        {PHASES.map(([k, icon, label, time]) => (
          <button
            key={k}
            role="tab"
            aria-selected={phase === k}
            onClick={() => setPhase(k)}
            className={cx(
              'inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-sm font-bold transition',
              phase === k
                ? 'bg-violet-600 text-white shadow'
                : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200',
            )}
          >
            <Icon name={icon} className="h-4 w-4" />
            {label}
            <span className="text-[11px] font-semibold opacity-60">{time}</span>
          </button>
        ))}
      </div>
      <div key={phase + role} className="anim-fade space-y-2.5 text-sm leading-relaxed">
        {g[phase].map((t, i) => (
          <p key={i} className={i === 0 ? 'font-semibold' : 'opacity-85'}>
            {t}
          </p>
        ))}
      </div>
      <p className="mt-3 flex gap-2 rounded-2xl bg-violet-50 p-3 text-sm dark:bg-white/5">
        <span className="mt-0.5 text-amber-500">
          <Icon name="bulb" className="h-4 w-4" />
        </span>
        <span>{ROLE_TIPS[role]}</span>
      </p>
      {d && d.allytips.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-sm font-bold">Classic tips from Riot</div>
          <ul className="space-y-1 text-sm opacity-85">
            {d.allytips.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-0.5 text-violet-500">
                  <Icon name="paw" className="h-3.5 w-3.5" />
                </span>
                <span>{cleanText(t)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function AbilitiesCard({
  d,
  abilityIcon,
}: {
  d: ChampionDetail | null | false;
  abilityIcon: (group: 'spell' | 'passive', file: string) => string | null;
}) {
  return (
    <Card className="anim-rise">
      <SectionTitle icon="wand">Abilities</SectionTitle>
      {d === null ? (
        <div className="h-24 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5" />
      ) : d === false ? (
        <p className="text-sm opacity-60">Couldn&apos;t load abilities (offline?).</p>
      ) : (
        <ul className="space-y-3">
          {[
            {
              k: 'P',
              name: d.passive.name,
              description: d.passive.description,
              img: abilityIcon('passive', d.passive.image.full),
              cd: '',
            },
            ...d.spells.map((s, i) => ({
              k: 'QWER'[i],
              name: s.name,
              description: s.description,
              img: abilityIcon('spell', s.image.full),
              cd: s.cooldownBurn,
            })),
          ].map((s) => (
            <li key={s.k} className="flex gap-3">
              <div className="relative shrink-0">
                <img src={s.img ?? ''} alt="" className="h-12 w-12 rounded-xl border-2 border-violet-300/60" />
                <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-md bg-violet-700 text-[10px] font-black text-white">
                  {s.k}
                </span>
              </div>
              <div>
                <div className="font-bold">
                  {s.name}{' '}
                  {s.cd && (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold opacity-50">
                      <Icon name="clock" className="h-3 w-3" />
                      {s.cd}s
                    </span>
                  )}
                </div>
                <p className="text-sm opacity-80">{cleanText(s.description)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
