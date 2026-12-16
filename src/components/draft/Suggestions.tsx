'use client';

import { useMemo, useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Pill } from '@/components/ui/Pill';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Toggle } from '@/components/ui/Toggle';
import { suggest, type Draft, type Side } from '@/lib/draft/engine';
import { ARCH_LABEL } from '@/lib/game-data/champion-knowledge';
import { ROLES } from '@/lib/game-data/roles';
import { SIDE, type SlotRef } from './sides';

/** The ten best champions for the selected slot. */
export function Suggestions({
  draft,
  sel,
  onPick,
}: {
  draft: Draft;
  sel: SlotRef;
  onPick: (side: Side, idx: number, id: string) => void;
}) {
  const data = useGameData();
  const [anyRole, setAnyRole] = useState(false);
  const side = sel.side;
  const slot = Math.max(0, sel.idx);
  const list = useMemo(() => suggest(data, draft, side, slot, 10, { anyRole }), [data, draft, side, slot, anyRole]);
  const max = Math.max(...list.map((x) => x.s), 1);
  return (
    <Card className="anim-rise">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <SectionTitle
          icon="sparkles"
          sub="Best picks for the selected slot, based on comp balance, counters and synergies."
        >
          Suggestions ·{' '}
          <span className={SIDE[side].text}>
            {side === 'blue' ? 'Blue' : 'Red'} {ROLES[slot].label}
          </span>
        </SectionTitle>
        <Toggle checked={anyRole} onChange={setAnyRole} label="Off-role picks" />
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map(({ c, s, reasons }, i) => (
          <li key={c.id} className="anim-rise" style={{ animationDelay: i * 35 + 'ms' }}>
            <button
              onClick={() => onPick(side, slot, c.id)}
              className="flex w-full items-center gap-3 rounded-2xl border border-violet-100 p-2 text-left transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-white/5 dark:hover:border-violet-400/30"
            >
              <CatAvatar champ={c} size={46} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-bold">{c.name}</span>
                  <span className="text-[11px] opacity-60">{ARCH_LABEL[c.arch]}</span>
                </div>
                <div className="my-1 h-1.5 overflow-hidden rounded-full bg-violet-100 dark:bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-wine-500"
                    style={{ width: Math.max(8, (s / max) * 100) + '%' }}
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {reasons.map((r, j) => (
                    <Pill key={j} tone={r.bad ? 'bad' : r.good ? 'good' : 'violet'} className="!text-[10px]">
                      {r.t}
                    </Pill>
                  ))}
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
