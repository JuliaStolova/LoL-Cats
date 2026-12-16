'use client';

/** Small building blocks shared by the Wiki cards. */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { WinRate } from '@/components/stats/WinRate';
import type { Perk } from '@/lib/game-data/community-dragon';
import { statLinks } from '@/lib/game-data/community-dragon';
import type { Champion, Role } from '@/lib/game-data/types';
import type { StatOption } from '@/lib/stats/types';
import type { RelatedChampion } from '@/lib/wiki/relations';
import { cleanText, cx, pct } from '@/lib/utils';

export const Label = ({ children }: { children: ReactNode }) => (
  <div className="mb-1 text-[11px] font-bold uppercase tracking-wider opacity-60">{children}</div>
);

export const Skeleton = () => <div className="h-24 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5" />;

/** One rune (from Riot's rune data) with its picture. */
export function PerkRow({ p, big }: { p?: Perk; big?: boolean }) {
  if (!p) return null;
  return (
    <div className="flex items-center gap-2" title={cleanText(p.shortDesc || '')}>
      {p.img && (
        <img src={p.img} alt="" className={cx('rounded-full bg-[#1d0f26] p-0.5', big ? 'h-12 w-12' : 'h-8 w-8')} />
      )}
      <span className={cx('font-bold', big ? 'text-base' : 'text-sm')}>{p.name}</span>
    </div>
  );
}

/** Rune looked up by name (used by the hand-made fallback rune page). */
export function RuneChip({ name, big }: { name: string; big?: boolean }) {
  const { runeByName } = useGameData();
  const r = runeByName[name];
  return (
    <div className="flex items-center gap-2" title={r ? cleanText(r.shortDesc) : name}>
      {r ? (
        <img src={r.img} alt="" className={cx('rounded-full bg-[#1d0f26] p-0.5', big ? 'h-12 w-12' : 'h-8 w-8')} />
      ) : (
        <span className="grid h-8 w-8 place-items-center rounded-full bg-violet-200 text-violet-700 dark:bg-white/10 dark:text-violet-200">
          <Icon name="sparkles" className="h-4 w-4" />
        </span>
      )}
      <span className={cx('font-bold', big ? 'text-base' : 'text-sm')}>{name}</span>
    </div>
  );
}

/** Grid of champions (counters, synergies…) linking to their wiki pages. */
export function ChampList({
  title,
  list,
  empty,
  showWhy,
  icon,
}: {
  title?: string;
  list: RelatedChampion[];
  empty: string;
  showWhy?: boolean;
  icon?: IconName;
}) {
  return (
    <div>
      {title && (
        <div className="mb-2 flex items-center gap-1.5 text-sm font-bold">
          {icon && <Icon name={icon} className="h-4 w-4 text-violet-600 dark:text-violet-300" />}
          {title}
        </div>
      )}
      {list.length ? (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {list.map((x) => (
            <li key={x.c.id}>
              <Link
                href={'/wiki/champion/' + x.c.id}
                className="flex items-center gap-2 rounded-2xl p-1.5 transition hover:bg-violet-100 dark:hover:bg-white/5"
                title={x.why || ''}
              >
                <CatAvatar champ={x.c} size={36} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{x.c.name}</span>
                  {showWhy && x.why ? (
                    <span className="block truncate text-[11px] opacity-60">{x.why}</span>
                  ) : x.curated ? (
                    <span className="block text-[11px] opacity-60">kitty-verified</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm opacity-60">{empty}</p>
      )}
    </div>
  );
}

/** Item picture with its win rate, games and pick rate underneath. */
export function ItemWR({
  id,
  wr,
  g,
  pick,
  big,
}: {
  id: number;
  wr?: number | null;
  g?: number;
  pick?: number | null;
  big?: boolean;
}) {
  const { itemById } = useGameData();
  const it = itemById[String(id)];
  if (!it) return null;
  return (
    <div className="flex flex-col items-center gap-0.5">
      <ItemIcon item={it} size={big ? 'h-12 w-12' : 'h-10 w-10'} />
      {wr != null && g != null && (
        <span className="flex flex-col items-center leading-tight">
          <WinRate wr={wr} g={g} />
          {pick != null && (
            <span className="text-[10px] font-semibold opacity-60">picked {pick < 0.01 ? '<1%' : pct(pick)}</span>
          )}
        </span>
      )}
    </div>
  );
}

/** Small "also picked" row: icon + win rate + games. */
export function AltItems({ list, label = 'also picked' }: { list?: StatOption[]; label?: string }) {
  const { itemById } = useGameData();
  if (!list?.length) return null;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
      <span className="font-bold opacity-50">{label}</span>
      {list.map((a) => (
        <span
          key={a.id}
          className="flex items-center gap-1"
          title={`${itemById[String(a.id)]?.name ?? ''}: ${pct(a.wr)} WR in ${a.g.toLocaleString()} games`}
        >
          <ItemIcon item={itemById[String(a.id)]} size="h-7 w-7" />
          <WinRate wr={a.wr} g={a.g} pick={a.pick} />
        </span>
      ))}
    </div>
  );
}

/** Links to the same champion on big stats sites. */
export function StatLinks({ c, role, label = 'Compare on:' }: { c: Champion; role: Role; label?: string }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-violet-100 pt-3 text-sm dark:border-white/5">
      <span className="text-xs font-bold opacity-60">{label}</span>
      {statLinks(c, role).map(([n, u]) => (
        <a
          key={n}
          href={u}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200"
        >
          {n}
          <Icon name="external" className="h-3 w-3" />
        </a>
      ))}
    </div>
  );
}
