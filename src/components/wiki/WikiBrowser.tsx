'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { Hero } from '@/components/layout/Hero';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { RoleFilter } from '@/components/ui/RoleFilter';
import { SectionTitle } from '@/components/ui/SectionTitle';
import type { Role } from '@/lib/game-data/types';
import { useLocalState } from '@/lib/hooks/useLocalState';
import { cx } from '@/lib/utils';

type Kind = 'champions' | 'items' | 'all';
const KINDS: [Kind, IconName | null, string][] = [
  ['champions', 'cat', 'Champions'],
  ['items', 'bag', 'Items'],
  ['all', null, 'All'],
];

/** /wiki — search champions and items. */
export function WikiBrowser() {
  const { champions, items, byId, offline } = useGameData();
  const router = useRouter();
  const [q, setQ] = useLocalState('wikiQ', '');
  const [kind, setKind] = useLocalState<Kind>('wikiKind', 'champions');
  const [role, setRole] = useState<Role | ''>('');
  const ql = q.toLowerCase().trim();

  const champs = useMemo(
    () =>
      champions.filter(
        (c) =>
          (!role || c.roles.includes(role)) &&
          (c.name.toLowerCase().includes(ql) || c.title.toLowerCase().includes(ql)),
      ),
    [champions, ql, role],
  );
  // Without a search, only show legendary items and boots (the full list is long).
  const shownItems = useMemo(
    () =>
      items
        .filter(
          (i) =>
            i.gold.total > 0 &&
            i.name.toLowerCase().includes(ql) &&
            (ql || i.gold.total >= 2200 || (i.tags ?? []).includes('Boots')),
        )
        .sort((a, b) => b.gold.total - a.gold.total),
    [items, ql],
  );
  const show = (k: Kind) => kind === 'all' || kind === k;

  const openFirst = () => {
    if (show('champions') && champs[0]) router.push('/wiki/champion/' + champs[0].id);
    else if (shownItems[0]) router.push('/wiki/item/' + shownItems[0].id);
  };

  return (
    <div>
      <Hero
        eyebrow="Page 2 · Wiki"
        title="Kitty Wiki"
        champ={byId.Lux ?? champions[0]}
        text="Search any champion for builds, runes, game plan, counters and synergies — or any item for its stats and recipe."
      />
      <Card className="anim-rise mb-4">
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-violet-500">
            <Icon name="search" className="h-5 w-5" />
          </span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && openFirst()}
            placeholder="Search Ahri, Infinity Edge, Yuumi…"
            aria-label="Search champions and items"
            className="w-full rounded-2xl border border-violet-200 bg-white py-3 pl-12 pr-4 text-base outline-none ring-violet-400 transition focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-2xl bg-violet-100 p-1 dark:bg-white/5">
            {KINDS.map(([k, icon, label]) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition',
                  kind === k ? 'bg-white shadow dark:bg-violet-600' : 'opacity-70 hover:opacity-100',
                )}
              >
                {icon && <Icon name={icon} className="h-4 w-4" />}
                {label}
              </button>
            ))}
          </div>
          {show('champions') && <RoleFilter value={role} onChange={setRole} />}
        </div>
      </Card>

      {show('champions') && (
        <Card className="anim-rise mb-4">
          <SectionTitle icon="cat" sub={champs.length + ' kitties'}>
            Champions
          </SectionTitle>
          <div className="grid grid-cols-3 gap-1 xs:grid-cols-4 sm:grid-cols-6 md:grid-cols-8 xl:grid-cols-10">
            {champs.map((c) => (
              <Link
                key={c.id}
                href={'/wiki/champion/' + c.id}
                className="group flex flex-col items-center rounded-2xl p-1.5 transition hover:bg-violet-100 dark:hover:bg-white/5"
              >
                <span className="transition duration-200 group-hover:-translate-y-1 group-hover:rotate-3">
                  <CatAvatar champ={c} size={64} />
                </span>
                <span className="w-full truncate text-center text-xs font-bold">{c.name}</span>
              </Link>
            ))}
          </div>
          {!champs.length && <p className="py-6 text-center text-sm opacity-60">No champion kitty found.</p>}
        </Card>
      )}

      {show('items') && (
        <Card className="anim-rise">
          <SectionTitle
            icon="bag"
            sub={ql ? shownItems.length + ' items' : 'Legendary items & boots — search to see everything'}
          >
            Items
          </SectionTitle>
          <div className="grid grid-cols-1 gap-2 xs:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {shownItems.slice(0, 160).map((it) => (
              <Link
                key={it.id}
                href={'/wiki/item/' + it.id}
                className="flex items-center gap-3 rounded-2xl border border-violet-100 p-2 transition hover:-translate-y-0.5 hover:border-violet-300 dark:border-white/5"
              >
                <Img src={it.img} alt="" className="h-10 w-10 rounded-xl" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold">{it.name}</span>
                  <span className="inline-flex items-center gap-1 text-xs opacity-60">
                    <Icon name="coin" className="h-3 w-3" />
                    {it.gold.total} gold
                  </span>
                </span>
              </Link>
            ))}
          </div>
          {!shownItems.length && (
            <p className="py-6 text-center text-sm opacity-60">
              {offline ? 'Items need a connection to Data Dragon.' : 'No item found.'}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
