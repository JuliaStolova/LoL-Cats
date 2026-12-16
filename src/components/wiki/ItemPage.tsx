'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { ItemIcon } from '@/components/ui/ItemIcon';
import { Pill } from '@/components/ui/Pill';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { BUILDS } from '@/lib/game-data/fallback-builds';
import { cleanText } from '@/lib/utils';

/** /wiki/item/[id] — item stats, recipe and champions that build it. */
export function ItemPage({ id }: { id: string }) {
  const { itemById, champions } = useGameData();
  const it = itemById[id];
  useEffect(() => window.scrollTo({ top: 0, behavior: 'smooth' }), [id]);
  if (!it)
    return (
      <Card>
        Unknown item.{' '}
        <Link className="font-bold underline" href="/wiki">
          Back
        </Link>
      </Card>
    );
  const from = (it.from ?? []).map((x) => itemById[x]).filter(Boolean);
  const into = (it.into ?? []).map((x) => itemById[x]).filter(Boolean);
  const users = champions.filter((c) => {
    const b = BUILDS[c.arch];
    return [b.boots, ...b.core, ...b.situational, b.support].includes(it.name);
  });
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="anim-rise lg:col-span-2">
        <Link
          href="/wiki"
          className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:underline dark:text-violet-300"
        >
          <Icon name="arrowLeft" className="h-3.5 w-3.5" />
          back to the Kitty Wiki
        </Link>
        <div className="flex items-center gap-4">
          <Img src={it.img} alt="" className="h-20 w-20 rounded-2xl border-4 border-amber-300 shadow-lg" />
          <div>
            <h1 className="font-display text-3xl font-bold">{it.name}</h1>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Pill tone="amber">
                <Icon name="coin" className="h-3.5 w-3.5" />
                {it.gold.total} gold
              </Pill>
              {it.gold.sell ? <Pill>sells for {it.gold.sell}</Pill> : null}
              {(it.tags ?? []).slice(0, 4).map((t) => (
                <Pill key={t} tone="wine">
                  {t}
                </Pill>
              ))}
            </div>
          </div>
        </div>
        {it.plaintext && <p className="mt-4 font-semibold italic opacity-80">“{it.plaintext}”</p>}
        <p className="mt-3 whitespace-pre-line rounded-2xl bg-violet-50 p-4 text-sm leading-relaxed dark:bg-white/5">
          {cleanText(it.description)}
        </p>
      </Card>
      <div className="space-y-4">
        <Card className="anim-rise">
          <SectionTitle icon="puzzle">Recipe</SectionTitle>
          <div className="mb-1 text-xs font-bold uppercase opacity-60">Builds from</div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {from.length ? (
              from.map((x) => <ItemIcon key={x.id} item={x} />)
            ) : (
              <span className="text-sm opacity-60">Basic item</span>
            )}
          </div>
          <div className="mb-1 text-xs font-bold uppercase opacity-60">Builds into</div>
          <div className="flex flex-wrap gap-1.5">
            {into.length ? (
              into.map((x) => <ItemIcon key={x.id} item={x} />)
            ) : (
              <span className="text-sm opacity-60">Final item</span>
            )}
          </div>
        </Card>
        <Card className="anim-rise">
          <SectionTitle icon="cat">Kitties who build it</SectionTitle>
          {users.length ? (
            <div className="flex flex-wrap gap-1">
              {users.slice(0, 18).map((c) => (
                <Link
                  key={c.id}
                  href={'/wiki/champion/' + c.id}
                  title={c.name}
                  className="transition hover:-translate-y-1"
                >
                  <CatAvatar champ={c} size={40} />
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm opacity-60">Not in any kitty core build — situational pick.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
