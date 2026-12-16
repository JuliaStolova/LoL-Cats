'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import type { Role } from '@/lib/game-data/types';
import { Modal } from './Modal';
import { RoleFilter } from './RoleFilter';

interface ChampionPickerProps {
  open: boolean;
  onClose: () => void;
  onPick: (championId: string) => void;
  /** Pre-selected role filter. */
  role?: Role | '';
  /** Champion ids that can't be picked (already picked or banned). */
  disabled?: string[];
  title?: string;
}

/** Modal with every champion, a search box and a role filter. */
export function ChampionPicker({
  open,
  onClose,
  onPick,
  role = '',
  disabled = [],
  title = 'Pick a kitty',
}: ChampionPickerProps) {
  const { champions } = useGameData();
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<Role | ''>(role);
  const input = useRef<HTMLInputElement>(null);

  // Each time the picker opens, start from a clean search and the suggested role.
  // (Adjusting state during render is React's recommended way to reset on a prop change.)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setRoleFilter(role);
      setQuery('');
    }
  }

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => input.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open, role]);

  const blocked = new Set(disabled);
  const list = useMemo(
    () =>
      champions.filter(
        (c) => (!roleFilter || c.roles.includes(roleFilter)) && c.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [champions, query, roleFilter],
  );

  return (
    <Modal open={open} onClose={onClose} title={title} wide>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          ref={input}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search champion…"
          className="w-full rounded-2xl border border-violet-200 bg-white px-4 py-2.5 text-sm outline-none ring-violet-400 focus:ring-2 sm:max-w-xs dark:border-violet-400/20 dark:bg-white/5"
        />
        <RoleFilter value={roleFilter} onChange={setRoleFilter} />
      </div>
      <div className="grid grid-cols-3 gap-2 xs:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8">
        {list.map((c) => (
          <button
            key={c.id}
            disabled={blocked.has(c.id)}
            onClick={() => {
              onPick(c.id);
              onClose();
            }}
            className="group flex flex-col items-center rounded-2xl p-1.5 transition hover:bg-violet-100 disabled:opacity-25 dark:hover:bg-white/5"
          >
            <span className="transition duration-200 group-hover:-translate-y-1 group-hover:rotate-[-4deg]">
              <CatAvatar champ={c} size={58} />
            </span>
            <span className="w-full truncate text-center text-[11px] font-bold text-violet-900 dark:text-violet-100">
              {c.name}
            </span>
          </button>
        ))}
        {!list.length && <p className="col-span-full py-10 text-center text-sm opacity-60">No kitty with that name</p>}
      </div>
    </Modal>
  );
}
