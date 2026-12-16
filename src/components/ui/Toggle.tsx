import type { ReactNode } from 'react';
import { cx } from '@/lib/utils';

/** On/off switch with a label. */
export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
}) {
  return (
    <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm font-semibold">
      <span
        className={cx(
          'relative h-6 w-11 rounded-full transition',
          checked ? 'bg-violet-600' : 'bg-violet-200 dark:bg-white/15',
        )}
      >
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          className={cx(
            'absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200',
            checked && 'translate-x-5',
          )}
        />
      </span>
      {label}
    </label>
  );
}
