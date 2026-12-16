import type { HTMLAttributes } from 'react';

/** The rounded, frosted "card" that most content sits in. */
export function Card({ className = '', children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      {...rest}
      className={
        'card rounded-3xl border border-violet-200/70 bg-white/75 p-4 shadow-[0_8px_30px_-12px_rgba(109,40,217,.25)] backdrop-blur-md sm:p-5 dark:border-violet-400/15 dark:bg-[#21122b]/75 ' +
        className
      }
    >
      {children}
    </section>
  );
}
