import type { ReactNode } from 'react';
import { CatAvatar } from '@/components/cats/CatAvatar';
import type { Champion } from '@/lib/game-data/types';

interface HeroProps {
  eyebrow: string;
  title: ReactNode;
  text: ReactNode;
  /** Optional background image (a champion splash). */
  img?: string;
  /** Optional cat shown on the right. */
  champ?: Champion | null;
}

/** The big violet banner at the top of every page. */
export function Hero({ eyebrow, title, text, img, champ }: HeroProps) {
  return (
    <header className="anim-rise relative mb-5 overflow-hidden rounded-[2rem] border border-violet-200/60 bg-gradient-to-br from-violet-600 via-[#7a2a7a] to-wine-700 text-white shadow-xl shadow-violet-900/20 dark:border-violet-400/15">
      {img && (
        <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover object-[70%_30%] opacity-90" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2b0d33]/95 via-[#4c1460]/75 to-transparent" />
      <div className="relative flex items-center gap-4 p-5 sm:p-8">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-[.2em] text-violet-200">{eyebrow}</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-5xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm text-violet-50/90 sm:text-base">{text}</p>
        </div>
        {champ && (
          <div className="hidden shrink-0 drop-shadow-2xl sm:block">
            <CatAvatar champ={champ} size={120} animated />
          </div>
        )}
      </div>
    </header>
  );
}
