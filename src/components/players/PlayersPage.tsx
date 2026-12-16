'use client';

import { Hero } from '@/components/layout/Hero';
import { Tabs } from '@/components/layout/Tabs';
import { useGameData } from '@/components/providers/GameDataProvider';
import { useMainChamp } from '@/components/providers/MainChampProvider';
import { Oracle } from './Oracle';
import { PlayersTab } from './PlayersTab';

type Tab = 'players' | 'oracle';

/** Page 3. Each tab has its own URL: /players and /players/8-ball. */
export function PlayersPage({ tab }: { tab: Tab }) {
  const { byId } = useGameData();
  const { main } = useMainChamp();
  const oracle = tab === 'oracle';
  return (
    <div>
      <Hero
        eyebrow="Page 3 · Players"
        title={oracle ? 'Magic 8-Ball Kitty' : 'Summoner Stats'}
        champ={(main && byId[main]) || byId.Yuumi}
        text={
          oracle
            ? "Ask the cat whether you'll win your next game. The cat is honest. Brutally. Painfully. Rudely."
            : 'Match history with team and player scores, lead timelines, mistakes with coaching sources, and a comparison with measured rank averages.'
        }
      />
      <Tabs<Tab>
        value={tab}
        tabs={[
          { id: 'players', icon: 'search', label: 'Players & matches', href: '/players' },
          { id: 'oracle', icon: 'orb', label: 'Magic 8-Ball', href: '/players/8-ball' },
        ]}
      />
      {oracle ? <Oracle /> : <PlayersTab />}
    </div>
  );
}
