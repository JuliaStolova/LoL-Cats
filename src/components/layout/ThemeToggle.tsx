'use client';

import { useSyncExternalStore } from 'react';
import { Icon } from '@/components/ui/Icon';
import { cx } from '@/lib/utils';

/** The key the theme is saved under. layout.tsx reads it before first paint to avoid a flash. */
export const THEME_KEY = 'lolcats:theme';

/** Sun/moon button that switches between light and dark mode. */
// The theme lives on <html class="dark">. We "subscribe" to that class so every toggle stays in sync.
const subscribe = (onChange: () => void) => {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => obs.disconnect();
};
const isDark = () => document.documentElement.classList.contains('dark');
// The server can't know the user's theme, so it renders the light icon; the browser corrects it.
const isDarkOnServer = () => false;

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, isDarkOnServer);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(next ? 'dark' : 'light'));
    } catch {
      /* storage blocked: theme just won't be remembered */
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-2xl bg-violet-100 text-lg transition hover:scale-105 active:scale-95 dark:bg-white/10"
    >
      <span
        className={cx(
          'absolute transition duration-500',
          dark ? 'translate-y-0 rotate-0 opacity-100' : 'translate-y-6 rotate-90 opacity-0',
        )}
      >
        <Icon name="moon" className="h-5 w-5" />
      </span>
      <span
        className={cx(
          'absolute transition duration-500',
          dark ? '-translate-y-6 -rotate-90 opacity-0' : 'translate-y-0 rotate-0 opacity-100',
        )}
      >
        <Icon name="sun" className="h-5 w-5" />
      </span>
    </button>
  );
}

/**
 * Tiny script that runs before React, so the page never flashes the wrong theme.
 * Rendered inside <head> by the root layout.
 */
export const themeScript = `try{var t=JSON.parse(localStorage.getItem('${THEME_KEY}'));if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;
