import { CatAvatar } from '@/components/cats/CatAvatar';
import { Img } from '@/components/ui/Img';
import type { Champion } from '@/lib/game-data/types';

/** The real League champion square, with a little kitty sitting to its left. */
export function ChampIcon({
  champ,
  size = 44,
  level,
  kitty = true,
}: {
  champ?: Champion;
  size?: number;
  level?: number;
  kitty?: boolean;
}) {
  if (!champ) return <span className="rounded-xl bg-violet-100" style={{ width: size, height: size }} />;
  return (
    <span className="inline-flex shrink-0 items-end" title={champ.name}>
      {kitty && (
        <span className="z-[1] -mr-2" style={{ marginBottom: -2 }}>
          <CatAvatar champ={champ} size={Math.round(size * 0.7)} showBadge={false} />
        </span>
      )}
      <span className="relative">
        <Img
          src={champ.img}
          alt={champ.name}
          className="rounded-xl border-2 border-violet-300/80 object-cover dark:border-violet-400/40"
          style={{ width: size, height: size }}
        />
        {level ? (
          <span className="absolute -bottom-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-violet-800 px-1 text-[10px] font-black text-white ring-2 ring-white dark:ring-[#21122b]">
            {level}
          </span>
        ) : null}
      </span>
    </span>
  );
}
