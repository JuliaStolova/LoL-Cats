import type { Side } from '@/lib/draft/engine';

/** Colors and labels of the two teams. */
export const SIDE: Record<Side, { label: string; text: string; ring: string; soft: string }> = {
  blue: {
    label: 'Blue Kittens',
    text: 'text-sky-700 dark:text-sky-300',
    ring: 'ring-sky-400',
    soft: 'bg-sky-50 dark:bg-sky-500/10',
  },
  red: {
    label: 'Red Kittens',
    text: 'text-wine-700 dark:text-wine-300',
    ring: 'ring-wine-400',
    soft: 'bg-wine-50 dark:bg-wine-500/10',
  },
};

/** Which slot is selected: a pick or a ban of one side. */
export interface SlotRef {
  side: Side;
  idx: number;
  kind: 'pick' | 'ban';
}
