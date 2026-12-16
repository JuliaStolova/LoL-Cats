'use client';

/** Build and rune cards from Riot's own in-game recommendations (used when there are no stats yet). */
import { Fragment, useState } from 'react';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Img } from '@/components/ui/Img';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Pill } from '@/components/ui/Pill';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { ARCH_LABEL } from '@/lib/game-data/champion-knowledge';
import { labelRange, pickItemSet, type ChampionRunePages, type ItemSet } from '@/lib/game-data/community-dragon';
import { spellImg } from '@/lib/game-data/ddragon';
import { RUNES, SPELL_NAMES, SPELLS } from '@/lib/game-data/fallback-builds';
import type { Champion, Role } from '@/lib/game-data/types';
import { bootsLabel, BOOTS_SLOT_NOTE, buildFor } from '@/lib/wiki/relations';
import { cx } from '@/lib/utils';
import { Label, RuneChip, Skeleton, StatLinks } from './bits';
import { RunePageView } from './StatsCards';

export function BuildCard({ c, role, sets }: { c: Champion; role: Role; sets: ItemSet[] | undefined }) {
  const { version } = useGameData();
  const set = sets && pickItemSet(sets, role);
  const b = buildFor(c, role);
  const sub = set
    ? `Riot's in-game recommended build · patch ${version} · items removed from the game are filtered out`
    : sets === undefined
      ? 'Loading Riot’s recommended build…'
      : `Riot has no in-game set for ${c.name}, so this is a kitty build made from current-patch ${ARCH_LABEL[c.arch].toLowerCase()} items`;
  return (
    <Card className="anim-rise">
      <SectionTitle icon="bag" sub={sub}>
        Build
      </SectionTitle>
      {sets === undefined ? (
        <Skeleton />
      ) : set ? (
        <div className="space-y-3">
          {set.start.length > 0 && (
            <div>
              <Label>Start</Label>
              <div className="flex flex-wrap items-center gap-3">
                {set.start.slice(0, 3).map((bundle, i) => (
                  <Fragment key={i}>
                    {i > 0 && <span className="text-xs font-bold opacity-40">or</span>}
                    <div className="flex gap-1">
                      {bundle.map((it, j) => (
                        <ItemIcon key={j} item={it} />
                      ))}
                    </div>
                  </Fragment>
                ))}
              </div>
            </div>
          )}
          {set.ranges.map((r, i) => {
            const label = labelRange(r, i, set.ranges);
            return (
              <div key={i}>
                <Label>{label === 'Boots' ? bootsLabel(role) : label}</Label>
                <div className="flex flex-wrap gap-1.5">
                  {r.map((it) => (
                    <ItemIcon key={it.id} item={it} size={i <= 2 ? 'h-11 w-11' : 'h-10 w-10'} />
                  ))}
                </div>
                {label === 'Boots' && role === 'adc' && (
                  <p className="mt-1 text-[11px] opacity-60">{BOOTS_SLOT_NOTE}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <Label>Start</Label>
              <div className="flex gap-1.5">
                <ItemIcon name={b.start} />
                {b.support && (
                  <>
                    <span className="self-center opacity-40">→</span>
                    <ItemIcon name={b.support} />
                  </>
                )}
                <ItemIcon name="Health Potion" />
              </div>
            </div>
            {b.boots && (
              <div>
                <Label>{bootsLabel(role)}</Label>
                <ItemIcon name={b.boots} />
              </div>
            )}
            <div>
              <Label>Core</Label>
              <div className="flex items-center gap-1.5">
                {b.core.map((n, i) => (
                  <Fragment key={n}>
                    {i > 0 && <span className="opacity-40">›</span>}
                    <ItemIcon name={n} size="h-12 w-12" />
                  </Fragment>
                ))}
              </div>
            </div>
          </div>
          {role === 'adc' && b.boots && <p className="text-[11px] opacity-60">{BOOTS_SLOT_NOTE}</p>}
          <div>
            <Label>Situational</Label>
            <div className="flex flex-wrap gap-1.5">
              {b.situational.map((n) => (
                <ItemIcon key={n} name={n} />
              ))}
            </div>
          </div>
        </div>
      )}
      <StatLinks c={c} role={role} label="Live win-rate builds:" />
    </Card>
  );
}

export function RunesCard({
  c,
  role,
  pagesFor,
}: {
  c: Champion;
  role: Role;
  pagesFor: ChampionRunePages | null | undefined;
}) {
  const { version } = useGameData();
  const [alt, setAlt] = useState(0);
  // back to the first rune page when the champion or role changes
  const pageKey = c.id + role;
  const [seenKey, setSeenKey] = useState(pageKey);
  if (seenKey !== pageKey) {
    setSeenKey(pageKey);
    setAlt(0);
  }
  const pages = pagesFor ? (pagesFor.pages[role] ?? pagesFor.pages[pagesFor.positions[0]]) : undefined;
  const pg = pages?.[Math.min(alt, pages.length - 1)];
  const fallback = RUNES[c.arch];
  return (
    <Card className="anim-rise">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <SectionTitle
          icon="sparkles"
          sub={
            pg
              ? `Riot's recommended rune pages, updated ${pagesFor?.date} (patch ${version})`
              : pagesFor === undefined
                ? 'Loading Riot’s rune pages…'
                : 'Kitty rune page'
          }
        >
          Runes & spells
        </SectionTitle>
        {pages && pages.length > 1 && (
          <div className="flex gap-1">
            {pages.map((_, i) => (
              <button
                key={i}
                onClick={() => setAlt(i)}
                className={cx(
                  'rounded-full px-3 py-1 text-xs font-bold',
                  alt === i ? 'bg-violet-600 text-white' : 'bg-violet-100 dark:bg-white/5',
                )}
              >
                {i === 0 ? 'Main' : 'Alt ' + i}
              </button>
            ))}
          </div>
        )}
      </div>
      {pagesFor === undefined ? (
        <Skeleton />
      ) : pg ? (
        <div key={role + alt} className="anim-pop">
          <RunePageView pg={pg} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Label>Summoner spells</Label>
            {pg.spells.map((s) => (
              <span key={s.id} className="flex items-center gap-1.5 text-sm font-bold">
                <Img src={s.img} alt="" className="h-8 w-8 rounded-lg" />
                {s.name}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl bg-violet-50 p-3 dark:bg-white/5">
            <RuneChip name={fallback.keystone} big />
            {fallback.primary.map((n) => (
              <RuneChip key={n} name={n} />
            ))}
          </div>
          <div className="space-y-2 rounded-2xl bg-wine-50 p-3 dark:bg-white/5">
            {fallback.secondary.map((n) => (
              <RuneChip key={n} name={n} />
            ))}
            <div className="flex flex-wrap gap-1 pt-2">
              {fallback.shards.map((s, i) => (
                <Pill key={i}>{s}</Pill>
              ))}
            </div>
            <div className="flex gap-3 pt-2">
              {SPELLS[role].map((s) => (
                <span key={s} className="flex items-center gap-1.5 text-sm font-bold">
                  <Img src={spellImg(version, s)} alt="" className="h-7 w-7 rounded-lg" />
                  {SPELL_NAMES[s]}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
