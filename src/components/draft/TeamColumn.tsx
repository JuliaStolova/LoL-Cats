'use client';

import { CatAvatar, PawPrint } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Icon, RoleIcon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Pill } from '@/components/ui/Pill';
import type { BraveryBuild, Draft, DraftAnalysis, Side } from '@/lib/draft/engine';
import { ARCH_LABEL } from '@/lib/game-data/champion-knowledge';
import { ROLES } from '@/lib/game-data/roles';
import { cx } from '@/lib/utils';
import { SIDE, type SlotRef } from './sides';

interface TeamColumnProps {
  draft: Draft;
  side: Side;
  sel: SlotRef;
  setSel: (s: SlotRef) => void;
  openPicker: (s: SlotRef) => void;
  clear: (side: Side, idx: number, kind: SlotRef['kind']) => void;
  analysis: DraftAnalysis;
  braveBuilds: Record<string, BraveryBuild>;
}

function BanRow({
  draft,
  side,
  sel,
  onSelect,
  onClear,
}: Pick<TeamColumnProps, 'draft' | 'side' | 'sel'> & { onSelect: (i: number) => void; onClear: (i: number) => void }) {
  const { byId } = useGameData();
  return (
    <div className="mb-3 flex items-center gap-1.5">
      <span className="mr-1 text-[11px] font-bold uppercase tracking-wider opacity-60">Bans</span>
      {draft.bans[side].map((id, i) => {
        const c = id ? byId[id] : null;
        const active = sel.kind === 'ban' && sel.side === side && sel.idx === i;
        return (
          <button
            key={i}
            onClick={() => (c ? onClear(i) : onSelect(i))}
            title={c ? 'Remove ban: ' + c.name : 'Add ban'}
            aria-label={c ? 'Remove ban: ' + c.name : 'Add ban'}
            className={cx(
              'relative grid h-9 w-9 place-items-center overflow-hidden rounded-full border-2 border-dashed border-violet-300 transition hover:scale-105 dark:border-violet-400/30',
              active && 'ring-2 ' + SIDE[side].ring,
            )}
          >
            {c ? (
              <>
                <Img src={c.img} alt={c.name} className="h-full w-full grayscale" />
                <span className="absolute inset-0 grid place-items-center text-rose-500">
                  <Icon name="ban" className="h-6 w-6" />
                </span>
              </>
            ) : (
              <Icon name="ban" className="h-4 w-4 opacity-30" />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** One team: bans + five role slots. */
export function TeamColumn({ draft, side, sel, setSel, openPicker, clear, analysis, braveBuilds }: TeamColumnProps) {
  const { byId } = useGameData();
  const S = SIDE[side];
  return (
    <Card className="anim-rise">
      <div className="mb-2 flex items-center justify-between">
        <h3 className={'font-display text-lg font-bold ' + S.text}>{S.label}</h3>
        <Pill tone={side === 'blue' ? 'violet' : 'wine'}>{draft[side].filter(Boolean).length}/5</Pill>
      </div>
      <BanRow
        draft={draft}
        side={side}
        sel={sel}
        onSelect={(i) => {
          setSel({ side, idx: i, kind: 'ban' });
          openPicker({ side, idx: i, kind: 'ban' });
        }}
        onClear={(i) => clear(side, i, 'ban')}
      />
      <ul className="space-y-2">
        {ROLES.map((r, i) => {
          const id = draft[side][i];
          const c = id ? byId[id] : null;
          const active = sel.kind === 'pick' && sel.side === side && sel.idx === i;
          const mu = analysis.matchups.find((m) => m.role === r.id);
          const edge = mu ? (side === 'blue' ? mu.s : -mu.s) : 0;
          const bb = c ? braveBuilds[c.id] : undefined;
          const select = () => setSel({ side, idx: i, kind: 'pick' });
          return (
            <li key={r.id}>
              <div
                role="button"
                tabIndex={0}
                onClick={select}
                onKeyDown={(e) => e.key === 'Enter' && select()}
                className={cx(
                  'group flex cursor-pointer items-center gap-3 rounded-2xl border p-2 transition duration-200',
                  active
                    ? 'border-transparent ring-2 ' + S.ring + ' ' + S.soft
                    : 'border-violet-100 hover:border-violet-300 dark:border-white/5 dark:hover:border-violet-400/30',
                )}
              >
                <div className="w-11 shrink-0 text-center">
                  <div className="flex justify-center text-violet-700 dark:text-violet-200">
                    <RoleIcon role={r.id} className="h-5 w-5" />
                  </div>
                  <div className="text-[10px] font-black tracking-wider opacity-60">{r.short}</div>
                </div>
                {c ? (
                  <div key={c.id} className="anim-pop -my-1 shrink-0">
                    <CatAvatar champ={c} size={52} animated={active} />
                  </div>
                ) : (
                  <div className="grid h-[62px] w-[52px] shrink-0 place-items-center rounded-2xl bg-violet-100/70 text-violet-400 dark:bg-white/5">
                    <PawPrint size={22} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">
                    {c ? c.name : <span className="opacity-50">Empty slot</span>}
                  </div>
                  <div className="truncate text-xs opacity-60">
                    {c ? ARCH_LABEL[c.arch] + ' · ' + c.dmg : 'Tap for suggestions'}
                  </div>
                  {mu && Math.abs(edge) >= 1 && (
                    <div
                      className={
                        'mt-0.5 text-[11px] font-bold ' +
                        (edge > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')
                      }
                    >
                      <Icon name={edge > 0 ? 'trendUp' : 'trendDown'} className="mr-0.5 h-3.5 w-3.5 align-[-2px]" />
                      {edge > 0 ? 'lane favoured' : 'lane is tough'}
                    </div>
                  )}
                  {bb && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {[bb.boots, ...bb.items].filter(Boolean).map((it) => (
                        <ItemIcon key={it.id} item={it} size="h-6 w-6" />
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSel({ side, idx: i, kind: 'pick' });
                      openPicker({ side, idx: i, kind: 'pick' });
                    }}
                    className="rounded-xl px-2 py-1 text-xs font-bold text-violet-700 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-white/10"
                    aria-label={'Pick ' + r.label}
                  >
                    <Icon name="pencil" className="h-4 w-4" />
                  </button>
                  {c && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        clear(side, i, 'pick');
                      }}
                      className="rounded-xl px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-500/10"
                      aria-label={'Clear ' + r.label}
                    >
                      <Icon name="x" className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
