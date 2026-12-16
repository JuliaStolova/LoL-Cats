'use client';

import { useGameData } from '@/components/providers/GameDataProvider';
import { Icon } from '@/components/ui/Icon';

export function Footer() {
  const { version } = useGameData();
  return (
    <footer className="mx-auto max-w-7xl px-4 pb-24 text-center text-xs text-violet-900/50 dark:text-violet-100/40">
      Made with <Icon name="heart" className="h-3 w-3 align-[-1px] text-wine-400" /> and catnip · Data from Riot Data
      Dragon
      {version ? ' (patch ' + version + ')' : ''} and the Riot Games API
      <br />
      LoL Cats isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone
      officially involved in producing or managing Riot Games properties. Riot Games and League of Legends are
      trademarks or registered trademarks of Riot Games, Inc.
    </footer>
  );
}

/** Yellow banner shown when Data Dragon couldn't be reached. */
export function OfflineBanner() {
  const { offline } = useGameData();
  if (!offline) return null;
  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">
      Offline kitty mode: Riot&apos;s Data Dragon could not be reached, so images and item data are missing.
    </div>
  );
}
