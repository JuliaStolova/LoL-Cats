import { Card } from '@/components/ui/Card';
import { RoleIcon } from '@/components/ui/Icon';
import { POSITION_OF, ROLES } from '@/lib/game-data/roles';
import type { Champion, RiotPosition, Role } from '@/lib/game-data/types';
import { RANK_CHOICES } from '@/lib/stats/client';
import type { RankGroupFilter } from '@/lib/stats/rank-groups';
import type { ChampionStatsResponse } from '@/lib/stats/types';
import { cx } from '@/lib/utils';

interface FiltersProps {
  c: Champion;
  role: Role;
  setRole: (r: Role) => void;
  group: RankGroupFilter;
  setGroup: (g: RankGroupFilter) => void;
  who: 'all' | 'best';
  setWho: (w: 'all' | 'best') => void;
  coverage?: ChampionStatsResponse['coverage'];
}

const chip = (on: boolean) =>
  cx(
    'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition',
    on ? 'bg-violet-600 text-white shadow' : 'bg-white/70 hover:bg-violet-100 dark:bg-white/5',
  );

/** Lane + rank + player pickers. Every lane can be chosen; the champion's usual lanes get a dot. */
export function Filters({ c, role, setRole, group, setGroup, who, setWho, coverage }: FiltersProps) {
  // games collected this patch per lane, for the chosen rank
  const counts: Partial<Record<RiotPosition, number>> = {};
  for (const [gid, lanes] of Object.entries(coverage ?? {}))
    if (group === 'ALL' || gid === group)
      for (const [pos, v] of Object.entries(lanes ?? {}))
        counts[pos as RiotPosition] = (counts[pos as RiotPosition] ?? 0) + v[who];

  return (
    <Card className="anim-rise space-y-3 !p-3 sm:!p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 w-14 text-xs font-bold uppercase tracking-wider opacity-60">Lane</span>
        {ROLES.map((R) => {
          const n = counts[POSITION_OF[R.id]];
          const usual = c.roles.includes(R.id);
          return (
            <button
              key={R.id}
              onClick={() => setRole(R.id)}
              className={chip(role === R.id)}
              title={
                (usual ? `${c.name} is usually played here` : `Off-lane for ${c.name}`) +
                (n ? ` · ${n.toLocaleString()} games collected this patch` : '')
              }
            >
              <RoleIcon role={R.id} className="h-4 w-4" />
              {R.label}
              {usual && (
                <span className={'h-1.5 w-1.5 rounded-full ' + (role === R.id ? 'bg-white' : 'bg-violet-500')} />
              )}
              {n ? <span className="text-[10px] opacity-60">{n.toLocaleString()}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 w-14 text-xs font-bold uppercase tracking-wider opacity-60">Rank</span>
        {RANK_CHOICES.map((b) => (
          <button
            key={b.id}
            onClick={() => setGroup(b.id)}
            className={chip(group === b.id) + ' !px-2.5 !py-1 !text-xs'}
          >
            {b.color && <span className="h-2.5 w-2.5 rounded-full" style={{ background: b.color }} />}
            {b.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 w-14 text-xs font-bold uppercase tracking-wider opacity-60">Players</span>
        <button
          onClick={() => setWho('all')}
          className={chip(who === 'all') + ' !px-2.5 !py-1 !text-xs'}
          title="Every player of every collected game in this rank"
        >
          All players
        </button>
        <button
          onClick={() => setWho('best')}
          className={chip(who === 'best') + ' !px-2.5 !py-1 !text-xs'}
          title="Only the top-of-rank players the kitties start from (highest LP, winning record): fewer games, stronger players"
        >
          Best players only
        </button>
      </div>
    </Card>
  );
}
