'use client';

/**
 * Loads Data Dragon once and shares it with every component.
 *
 *   const { champions, byId, itemById } = useGameData();
 *
 * Children only render after the data has loaded, so components never need to
 * handle a "data not ready" state.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadGameData } from '@/lib/game-data/ddragon';
import type { GameData } from '@/lib/game-data/types';
import { LoadingScreen } from '@/components/layout/LoadingScreen';

const GameDataContext = createContext<GameData | null>(null);

export function GameDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<GameData | null>(null);

  useEffect(() => {
    loadGameData().then(setData);
  }, []);

  if (!data) return <LoadingScreen />;
  return <GameDataContext.Provider value={data}>{children}</GameDataContext.Provider>;
}

export function useGameData(): GameData {
  const data = useContext(GameDataContext);
  if (!data) throw new Error('useGameData() must be used inside <GameDataProvider>');
  return data;
}
