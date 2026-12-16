'use client';

import { useMemo } from 'react';
import { Icon } from '@/components/ui/Icon';
import { findMistakes, type Finding } from '@/lib/match-analysis/mistakes';
import type { MatchSummary } from '@/lib/match-analysis/summarize';
import type { TimelineAnalysis } from '@/lib/match-analysis/timeline';
import { SourceLinks } from './SourceLinks';

function FindingItem({ x, tone }: { x: Finding; tone: 'bad' | 'good' }) {
  return (
    <li className="flex gap-2.5">
      <span
        className={
          'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ' +
          (tone === 'bad'
            ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
            : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300')
        }
      >
        <Icon name={x.icon} className="h-4 w-4" />
      </span>
      <div>
        <div className="text-sm font-bold">{x.title}</div>
        <div className="text-xs opacity-75">{x.detail}</div>
        <SourceLinks ids={x.sources} />
      </div>
    </li>
  );
}

/**
 * "What to work on" / "What went well".
 * `tl` is undefined while the timeline loads, null when it isn't available.
 */
export function Mistakes({ s, tl }: { s: MatchSummary; tl: TimelineAnalysis | null | undefined }) {
  const { bad, good } = useMemo(() => findMistakes(s, tl?.raw ?? null, tl), [s, tl]);
  if (!s.sr || s.remake) return null;
  return (
    <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
      <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-400/20 dark:bg-rose-500/5">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-rose-700 dark:text-rose-300">
          <Icon name="warning" className="h-4 w-4" />
          What to work on
          {tl === undefined && <span className="text-[11px] font-semibold opacity-60">(reading the timeline…)</span>}
        </div>
        {bad.length ? (
          <ul className="space-y-2">
            {bad.map((x, i) => (
              <FindingItem key={i} x={x} tone="bad" />
            ))}
          </ul>
        ) : (
          <p className="text-sm opacity-70">No big mistakes found in this game. Nice!</p>
        )}
      </div>
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-400/20 dark:bg-emerald-500/5">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-emerald-700 dark:text-emerald-300">
          <Icon name="check" className="h-4 w-4" />
          What went well
        </div>
        {good.length ? (
          <ul className="space-y-2">
            {good.map((x, i) => (
              <FindingItem key={i} x={x} tone="good" />
            ))}
          </ul>
        ) : (
          <p className="text-sm opacity-70">Nothing stood out this time.</p>
        )}
      </div>
    </div>
  );
}
