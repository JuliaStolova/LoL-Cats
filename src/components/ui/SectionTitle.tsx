import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Card heading with an optional icon badge and a subtitle. */
export function SectionTitle({ children, sub, icon }: { children: ReactNode; sub?: ReactNode; icon?: IconName }) {
  return (
    <div className="mb-3">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-violet-900 sm:text-xl dark:text-violet-50">
        {icon && (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-wine-500 text-white shadow-sm">
            <Icon name={icon} className="h-[18px] w-[18px]" />
          </span>
        )}
        {children}
      </h2>
      {sub && <p className="text-sm text-violet-900/60 dark:text-violet-100/60">{sub}</p>}
    </div>
  );
}
