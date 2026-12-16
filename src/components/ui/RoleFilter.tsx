import { ROLES } from '@/lib/game-data/roles';
import type { Role } from '@/lib/game-data/types';
import { cx } from '@/lib/utils';
import { RoleIcon } from './Icon';

const chip = (on: boolean) =>
  cx(
    'rounded-full px-3 py-1 text-xs font-bold transition',
    on
      ? 'bg-violet-600 text-white'
      : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200',
  );

/** Row of role chips ("All", Top, Jungle, …). Empty string = all roles. */
export function RoleFilter({
  value,
  onChange,
  includeAll = true,
}: {
  value: Role | '';
  onChange: (r: Role | '') => void;
  includeAll?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {includeAll && (
        <button onClick={() => onChange('')} className={chip(!value)}>
          All
        </button>
      )}
      {ROLES.map((r) => (
        <button key={r.id} onClick={() => onChange(r.id)} className={chip(value === r.id)}>
          <RoleIcon role={r.id} className="mr-1 h-3.5 w-3.5 align-[-2px]" />
          {r.label}
        </button>
      ))}
    </div>
  );
}
