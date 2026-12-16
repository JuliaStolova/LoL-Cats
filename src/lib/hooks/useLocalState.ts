'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

const PREFIX = 'lolcats:';

/**
 * Like useState, but remembered in localStorage (key is prefixed with "lolcats:").
 *
 *   const [theme, setTheme] = useLocalState('theme', 'light');
 *
 * The saved value is read synchronously on the first client render. That is safe here because
 * every page renders inside <GameDataProvider>, which shows a loading screen on the server and
 * only renders the page in the browser (so server and client HTML never disagree).
 */
export function useLocalState<T>(key: string, initial: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return typeof initial === 'function' ? (initial as () => T)() : initial;
    try {
      const saved = window.localStorage.getItem(PREFIX + key);
      if (saved != null) return JSON.parse(saved) as T;
    } catch {
      /* ignore broken JSON or blocked storage */
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: the value just isn't remembered */
    }
  }, [key, value]);

  return [value, setValue];
}

/** Reads a remembered value once (outside React). */
export function readLocal<T>(key: string, fallback: T): T {
  try {
    const saved = window.localStorage.getItem(PREFIX + key);
    return saved != null ? (JSON.parse(saved) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
