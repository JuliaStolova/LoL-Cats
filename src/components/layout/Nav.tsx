'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NavCatIcon } from '@/components/cats/CatAvatar';
import { cx } from '@/lib/utils';
import { ThemeToggle } from './ThemeToggle';

/** The three main pages. Add a page here to show it in the top bar. */
const PAGES = [
  { href: '/draft', label: 'Draft', glyph: 'draft', color: '#8b5cf6' },
  { href: '/wiki', label: 'Wiki', glyph: 'wiki', color: '#c83e6e' },
  { href: '/players', label: 'Players', glyph: 'players', color: '#a855f7' },
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="sticky top-0 z-40 border-b border-violet-200/50 bg-[#fbf6ff]/80 backdrop-blur-lg dark:border-violet-400/10 dark:bg-[#150a1c]/80">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-4 sm:px-6">
        <Link href="/draft" className="group flex items-center gap-2" aria-label="LoL Cats home">
          <img src="/favicon.svg" alt="" className="h-10 w-10 transition group-hover:rotate-[-8deg]" />
          <span className="hidden font-display text-xl font-bold leading-none text-violet-900 sm:block dark:text-violet-50">
            LoL<span className="text-wine-500"> Cats</span>
          </span>
        </Link>
        <div className="mx-auto flex items-center gap-1 rounded-2xl bg-violet-100/70 p-1 dark:bg-white/5">
          {PAGES.map((p) => {
            const active = pathname === p.href || pathname.startsWith(p.href + '/');
            return (
              <Link
                key={p.href}
                href={p.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'navlink flex items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-sm font-bold transition duration-200 sm:px-4',
                  active
                    ? 'bg-white text-violet-900 shadow-sm dark:bg-violet-600 dark:text-white'
                    : 'text-violet-800/80 hover:bg-white/60 dark:text-violet-200 dark:hover:bg-white/5',
                )}
              >
                <span className="navcat">
                  <NavCatIcon glyph={p.glyph} color={p.color} />
                </span>
                <span className="hidden xs:inline">{p.label}</span>
              </Link>
            );
          })}
        </div>
        <ThemeToggle />
      </div>
    </nav>
  );
}
