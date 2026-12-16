'use client';

import { useRouter } from 'next/navigation';
import { useGameData } from '@/components/providers/GameDataProvider';
import type { Item } from '@/lib/game-data/types';
import { Img } from './Img';

interface ItemIconProps {
  /** Pass the item itself, or its name / id. */
  item?: Item | null;
  name?: string;
  id?: string | number;
  size?: string;
  onClick?: () => void;
}

/** Item picture. Clicking it opens the item's wiki page. */
export function ItemIcon({ item, name, id, size = 'h-10 w-10', onClick }: ItemIconProps) {
  const { itemByName, itemById } = useGameData();
  const router = useRouter();
  const it = item ?? (name ? itemByName[name] : undefined) ?? (id != null ? itemById[String(id)] : undefined);
  if (!it) return null;
  return (
    <button
      type="button"
      onClick={onClick ?? (() => router.push('/wiki/item/' + it.id))}
      title={`${it.name} — ${it.gold?.total ?? ''} gold`}
      className="group relative shrink-0 transition hover:-translate-y-0.5"
    >
      <Img
        src={it.img}
        alt={it.name}
        className={size + ' rounded-xl border-2 border-violet-300/70 dark:border-violet-400/30'}
      />
    </button>
  );
}
