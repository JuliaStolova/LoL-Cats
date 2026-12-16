'use client';

import Link from 'next/link';
import { Icon, type IconName } from '@/components/ui/Icon';
import { cx } from '@/lib/utils';

export interface TabDef<T extends string> {
  id: T;
  icon: IconName;
  label: string;
  /** When set, the tab is a link (its own URL). Otherwise it calls onChange. */
  href?: string;
}

const tabClass = (on: boolean) =>
  cx(
    'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition',
    on
      ? 'bg-white text-violet-800 shadow dark:bg-violet-600 dark:text-white'
      : 'text-violet-700 hover:text-violet-900 dark:text-violet-200',
  );

/** Pill-shaped tab bar used on the Draft and Players pages. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: TabDef<T>[];
  value: T;
  onChange?: (id: T) => void;
}) {
  return (
    <div className="mb-4 inline-flex rounded-2xl bg-violet-100 p-1 dark:bg-white/5" role="tablist">
      {tabs.map((t) =>
        t.href ? (
          <Link key={t.id} href={t.href} role="tab" aria-selected={value === t.id} className={tabClass(value === t.id)}>
            <Icon name={t.icon} className="h-4 w-4" />
            {t.label}
          </Link>
        ) : (
          <button
            key={t.id}
            role="tab"
            aria-selected={value === t.id}
            onClick={() => onChange?.(t.id)}
            className={tabClass(value === t.id)}
          >
            <Icon name={t.icon} className="h-4 w-4" />
            {t.label}
          </button>
        ),
      )}
    </div>
  );
}
