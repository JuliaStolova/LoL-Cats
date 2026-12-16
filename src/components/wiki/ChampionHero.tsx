import Link from 'next/link';
import { CatAvatar } from '@/components/cats/CatAvatar';
import { Icon, RoleIcon } from '@/components/ui/Icon';
import { ARCH_LABEL } from '@/lib/game-data/champion-knowledge';
import { roleInfo } from '@/lib/game-data/roles';
import type { Champion } from '@/lib/game-data/types';

/** Readable difficulty meter: 3 bars + a word, based on Riot's 1–10 difficulty. */
function Difficulty({ value }: { value: number }) {
  const lvl = value <= 3 ? 1 : value <= 7 ? 2 : 3;
  const color = ['#6ee7b7', '#fcd34d', '#fb7185'][lvl - 1];
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold"
      title={`Riot difficulty ${value}/10`}
    >
      Difficulty
      <svg viewBox="0 0 34 12" className="h-3.5 w-11" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <rect
            key={i}
            x={i * 12}
            y={8 - i * 4}
            width="9"
            height={4 + i * 4}
            rx="1.5"
            fill={i < lvl ? color : 'rgba(255,255,255,.28)'}
          />
        ))}
      </svg>
      <span>{['Easy', 'Medium', 'Hard'][lvl - 1]}</span>
    </span>
  );
}

export function ChampionHero({ c }: { c: Champion }) {
  return (
    <div className="anim-rise relative mb-4 overflow-hidden rounded-[2rem] border border-violet-200/60 dark:border-violet-400/15">
      {c.splash && (
        <img src={c.splash} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_20%]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2a0f2a]/95 via-[#3b1150]/80 to-[#5b1a3a]/40" />
      <div className="relative flex flex-col items-center gap-4 p-5 text-white sm:flex-row sm:p-8">
        <div className="drop-shadow-xl">
          <CatAvatar champ={c} size={130} animated />
        </div>
        <div className="text-center sm:text-left">
          <Link
            href="/wiki"
            className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-violet-200 hover:text-white"
          >
            <Icon name="arrowLeft" className="h-3.5 w-3.5" />
            back to the Kitty Wiki
          </Link>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">{c.name}</h1>
          <p className="text-lg capitalize text-violet-100/90">{c.title}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
            {c.roles.map((r) => (
              <span
                key={r}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur"
              >
                <RoleIcon role={r} className="h-3.5 w-3.5" />
                {roleInfo(r).label}
              </span>
            ))}
            <span className="rounded-full bg-wine-500/70 px-3 py-1 text-xs font-bold">{ARCH_LABEL[c.arch]}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/70 px-3 py-1 text-xs font-bold">
              <Icon name={c.dmg === 'AP' ? 'wand' : 'sword'} className="h-3.5 w-3.5" />
              {c.dmg === 'AP' ? 'Magic damage' : 'Physical damage'}
            </span>
            <Difficulty value={c.info?.difficulty || 5} />
          </div>
        </div>
      </div>
    </div>
  );
}
