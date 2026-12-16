'use client';

/**
 * Remembers the player's "main" champion (their most played champion from the Players page).
 * The floating mascot cat and page heroes use it.
 *
 *   const { main, setMain } = useMainChamp();   // main is a champion id like "Ahri", or null
 */
import { createContext, useContext, type ReactNode } from 'react';
import { useLocalState } from '@/lib/hooks/useLocalState';

interface MainChampState {
  main: string | null;
  setMain: (id: string | null) => void;
}

const MainChampContext = createContext<MainChampState>({ main: null, setMain: () => {} });

export function MainChampProvider({ children }: { children: ReactNode }) {
  const [main, setMain] = useLocalState<string | null>('main', null);
  return <MainChampContext.Provider value={{ main, setMain }}>{children}</MainChampContext.Provider>;
}

export const useMainChamp = () => useContext(MainChampContext);
