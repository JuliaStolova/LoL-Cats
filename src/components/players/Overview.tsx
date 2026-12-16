'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Icon, RoleIcon } from '@/components/ui/Icon';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { POSITION_LABEL } from '@/lib/game-data/roles';
import type { RiotPosition } from '@/lib/game-data/types';
import { METRICS, type Benchmarks } from '@/lib/match-analysis/benchmarks';
import { playstyleTags } from '@/lib/match-analysis/playstyle';
import type { MatchSummary, MatchValues } from '@/lib/match-analysis/summarize';
import { cx } from '@/lib/utils';
import { BenchmarkNote, CompareList } from './Compare';

/** Average of the player's games in one role vs the measured average of that rank & role. */
export function RoleCompare({ sums, benches, group }: { sums: MatchSummary[]; benches: Benchmarks; group: string }) {
  const sr = sums.filter((s): s is MatchSummary & { role: RiotPosition } => s.sr && !s.remake && !!s.role);
  const counts: Partial<Record<RiotPosition, number>> = {};
  sr.forEach((s) => (counts[s.role] = (counts[s.role] ?? 0) + 1));
  const roles = (Object.keys(counts) as RiotPosition[]).sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0));
  const [role, setRole] = useState<RiotPosition | undefined>(roles[0]);
  const cur = role && roles.includes(role) ? role : roles[0];
  if (!cur)
    return (
      <p className="text-sm opacity-60">
        No Summoner&apos;s Rift games with a role in the last {sums.length} games, so there&apos;s nothing to compare
        yet.
      </p>
    );

  const games = sr.filter((s) => s.role === cur);
  const avg = Object.fromEntries(
    METRICS.map((m) => {
      const v = games.map((g) => g.v[m.k]).filter((x): x is number => x != null);
      return [m.k, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null];
    }),
  ) as MatchValues;
  const bench = benches[cur] ?? null;
  return (
    <div>
      {roles.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {roles.map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={cx(
                'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition',
                r === cur
                  ? 'bg-violet-600 text-white'
                  : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200',
              )}
            >
              <RoleIcon role={r} className="h-3.5 w-3.5" />
              {POSITION_LABEL[r]} · {counts[r]}
            </button>
          ))}
        </div>
      )}
      <p className="mb-3 text-xs opacity-70">
        {games.length} {POSITION_LABEL[cur]} game{games.length > 1 ? 's' : ''} compared with the average{' '}
        <b>{POSITION_LABEL[cur]}</b>. Black tick = average.
      </p>
      {bench && <CompareList values={avg} bench={bench} />}
      <div className="mt-3">
        <BenchmarkNote bench={bench} wanted={group} />
      </div>
    </div>
  );
}

const TAG_TONE = {
  good: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-100',
  bad: 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-100',
  violet:
    'border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-100',
};

export function TagsCard({ sums, benches }: { sums: MatchSummary[]; benches: Benchmarks }) {
  const { tags, n } = useMemo(() => playstyleTags(sums, benches), [sums, benches]);
  return (
    <Card className="anim-rise">
      <SectionTitle icon="medal" sub={`What the kitties noticed in the last ${n} Summoner's Rift games`}>
        Playstyle
      </SectionTitle>
      {n < 3 ? (
        <p className="text-sm opacity-60">Needs at least 3 Summoner&apos;s Rift games to read a playstyle.</p>
      ) : !tags.length ? (
        <p className="text-sm opacity-60">A very balanced player. Nothing stands out (yet).</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {tags.map((t) => (
            <div key={t.label} className={'flex items-start gap-2.5 rounded-2xl border p-2.5 ' + TAG_TONE[t.tone]}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/80 dark:bg-white/10">
                <Icon name={t.icon} className="h-5 w-5" />
              </span>
              <div>
                <div className="font-bold leading-tight">{t.label}</div>
                <div className="text-xs opacity-75">{t.why}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
