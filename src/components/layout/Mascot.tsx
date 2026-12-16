'use client';

import { useEffect, useState } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { useGameData } from '@/components/providers/GameDataProvider';
import { useMainChamp } from '@/components/providers/MainChampProvider';
import { Icon } from '@/components/ui/Icon';
import { pick } from '@/lib/utils';

const QUIPS = [
  'Meow! Need a pick? Try the Draft Lab.',
  'I counter your jungler. Probably.',
  'Pet me for +5% win rate (not guaranteed).',
  'Ward your bushes, human.',
  'Have you tried NOT facechecking?',
  "I'd attach to you… if you weren't feeding.",
  'Bravery mode is my favourite. Chaos!',
  "Ask the 8-ball. It's honest. Too honest.",
  'Purr… that comp has no frontline.',
  'Did you buy a Control Ward this back?',
  '/mute all and vibe.',
  'Feed me, not the enemy.',
];

/** The pettable cat in the bottom-right corner. It becomes your main champion once you search yourself. */
export function Mascot() {
  const { champions, byId } = useGameData();
  const { main } = useMainChamp();
  const [randomId] = useState(() => pick(champions).id);
  const champ = (main && byId[main]) || byId[randomId];

  const [quip, setQuip] = useState(QUIPS[0]);
  const [open, setOpen] = useState(() => window.innerWidth >= 768);
  const [small] = useState(() => window.innerWidth < 640);
  const [hearts, setHearts] = useState<number[]>([]);

  useEffect(() => {
    const t = setInterval(() => setQuip(pick(QUIPS)), 14000);
    // on phones the bubble hides itself after a few seconds so it doesn't cover content
    const h = setTimeout(() => window.innerWidth < 768 && setOpen(false), 6000);
    return () => {
      clearInterval(t);
      clearTimeout(h);
    };
  }, []);

  const pet = () => {
    setOpen(true);
    setQuip(pick(QUIPS));
    const id = Date.now();
    setHearts((h) => [...h, id]);
    setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 1100);
  };

  if (!champ) return null;
  return (
    // bottom-16/20 keeps the cat above Netlify's "deployed" badge
    <div className="fixed bottom-16 right-3 z-30 flex items-end gap-1 sm:bottom-20 sm:right-5">
      {open && (
        <div
          key={quip}
          className="anim-pop mb-12 max-w-[190px] rounded-2xl rounded-br-sm border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-900 shadow-lg dark:border-violet-400/20 dark:bg-[#2a1736] dark:text-violet-50"
        >
          <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-wine-500">
            {champ.name} cat
            <button
              onClick={() => setOpen(false)}
              aria-label="Hide speech bubble"
              className="opacity-50 hover:opacity-100"
            >
              <Icon name="x" className="h-3.5 w-3.5" />
            </button>
          </div>
          {quip}
        </div>
      )}
      <button
        onClick={pet}
        aria-label={'Pet the ' + champ.name + ' cat'}
        className="relative transition hover:-translate-y-1 active:scale-95"
      >
        {hearts.map((h) => (
          <span key={h} className="heart pointer-events-none absolute left-1/2 top-0 text-xl text-wine-500">
            <Icon name="heart" className="h-5 w-5" />
          </span>
        ))}
        <CatAvatar champ={champ} size={small ? 54 : 70} animated />
      </button>
    </div>
  );
}
