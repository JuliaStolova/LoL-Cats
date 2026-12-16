'use client';

import { useState } from 'react';
import { Hero } from '@/components/layout/Hero';
import { Tabs } from '@/components/layout/Tabs';
import { useGameData } from '@/components/providers/GameDataProvider';
import { emptyDraft, type ShuffleResult } from '@/lib/draft/engine';
import { YUUMI_SPLASH } from '@/lib/game-data/ddragon';
import { useLocalState, writeLocal } from '@/lib/hooks/useLocalState';
import { DraftLab } from './DraftLab';
import { Shuffler } from './Shuffler';

type Tab = 'lab' | 'shuffle';

export function DraftPage() {
  const { byId } = useGameData();
  const [tab, setTab] = useLocalState<Tab>('draftTab', 'lab');
  // Changing the key remounts DraftLab so it re-reads the saved draft.
  const [labKey, setLabKey] = useState(0);

  /** Sends the shuffled teams' champions to the Draft Lab. */
  const goDraft = (res: ShuffleResult) => {
    const d = emptyDraft();
    for (const t of ['blue', 'red'] as const) res[t].forEach((p, i) => p?.champ && (d[t][i] = p.champ));
    writeLocal('draft', d);
    setLabKey((k) => k + 1);
    setTab('lab');
  };

  return (
    <div>
      <Hero
        eyebrow="Page 1 · Draft"
        title="Draft Lab"
        img={YUUMI_SPLASH}
        champ={byId.Yuumi}
        text="Build a draft and Yuumi will whisper the next pick, the win chance, synergies and counters. Feeling chaotic? Hit Bravery."
      />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'lab', icon: 'flask', label: 'Draft Lab' },
          { id: 'shuffle', icon: 'shuffle', label: 'Team Shuffler' },
        ]}
      />
      {tab === 'lab' ? <DraftLab key={labKey} /> : <Shuffler goDraft={goDraft} />}
    </div>
  );
}
