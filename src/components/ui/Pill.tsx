import type { ReactNode } from 'react';

export type Tone = 'violet' | 'wine' | 'good' | 'bad' | 'amber';

const TONES: Record<Tone, string> = {
  violet: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200',
  wine: 'bg-wine-100 text-wine-800 dark:bg-wine-500/20 dark:text-wine-200',
  good: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200',
  bad: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
};

/** Small rounded label. */
export function Pill({
  children,
  tone = 'violet',
  className = '',
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ' + TONES[tone] + ' ' + className
      }
    >
      {children}
    </span>
  );
}
