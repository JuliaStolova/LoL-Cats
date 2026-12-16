import { Icon } from '@/components/ui/Icon';
import { METRICS, type Benchmark } from '@/lib/match-analysis/benchmarks';
import type { MatchValues } from '@/lib/match-analysis/summarize';
import { RANK_CHOICES } from '@/lib/stats/client';

/** Bar comparing a value with the rank/role average (black tick = average). */
function CompareBar({
  label,
  you,
  avg,
  fmt,
  lower,
}: {
  label: string;
  you: number | null;
  avg: number | null;
  fmt: (v: number) => string;
  lower?: boolean;
}) {
  if (you == null || Number.isNaN(you) || avg == null) return null;
  const ratio = lower ? avg / Math.max(0.3, you) : you / Math.max(0.0001, avg);
  const width = Math.max(4, Math.min(100, (ratio / 1.6) * 100));
  const good = ratio >= 1;
  const diff = Math.round((ratio - 1) * 100);
  const tone = good ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300';
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="whitespace-nowrap">
          <b className={tone}>{fmt(you)}</b>
          <span className="text-xs opacity-60"> avg {fmt(avg)}</span>
          <span className={'ml-1 text-[11px] font-bold ' + tone}>
            {diff >= 0 ? '+' : ''}
            {diff}%
          </span>
        </span>
      </div>
      <div className="relative mt-1 h-2.5 rounded-full bg-violet-100 dark:bg-white/10">
        <div
          className={
            'h-full rounded-full transition-[width] duration-700 ' +
            (good ? 'bg-gradient-to-r from-emerald-400 to-sky-400' : 'bg-gradient-to-r from-wine-400 to-rose-400')
          }
          style={{ width: width + '%' }}
        />
        <div
          className="absolute -top-1 h-[18px] w-0.5 bg-violet-900 dark:bg-violet-100"
          style={{ left: '62.5%' }}
          title="average"
        />
      </div>
    </div>
  );
}

export function CompareList({ values, bench }: { values: Partial<MatchValues>; bench: Benchmark }) {
  return (
    <div className="space-y-2.5">
      {METRICS.map((m) => (
        <CompareBar
          key={m.k}
          label={m.label}
          you={values[m.k] ?? null}
          avg={bench.values[m.k]}
          fmt={m.fmt}
          lower={m.lower}
        />
      ))}
    </div>
  );
}

/** Where the average comes from: measured games, and whether it's the player's rank or all ranks. */
export function BenchmarkNote({ bench, wanted }: { bench: Benchmark | null; wanted: string }) {
  if (!bench)
    return (
      <p className="flex gap-1.5 text-[11px] opacity-60">
        <Icon name="info" className="mt-px h-3.5 w-3.5 shrink-0" />
        Rank averages are still being measured from ranked games, so there&apos;s nothing to compare with yet.
      </p>
    );
  const label = RANK_CHOICES.find((g) => g.id === bench.group)?.label ?? 'All ranks';
  return (
    <p className="flex gap-1.5 text-[11px] opacity-60">
      <Icon name="info" className="mt-px h-3.5 w-3.5 shrink-0" />
      <span>
        Averages measured from {bench.games.toLocaleString()} real ranked{' '}
        {bench.scope === 'all' ? 'player-games across all ranks' : `${label} player-games`} (Riot match data, current
        and previous patch).
        {bench.scope === 'all' && wanted !== 'ALL'
          ? ' Not enough games from your own rank yet, so all ranks are used.'
          : ''}
      </span>
    </p>
  );
}
