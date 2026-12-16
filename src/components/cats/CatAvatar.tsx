/**
 * A procedural SVG kitty dressed up as a champion.
 *
 *   <CatAvatar champ={champion} size={64} animated />
 *
 * The look (colors, hair, hats, weapons…) comes from cat-looks.ts; the drawing parts from cat-parts.tsx.
 */
import { useId } from 'react';
import type { Champion } from '@/lib/game-data/types';
import { catLook } from './cat-look';
import { BACK, FACE, GOLD, HAIR_BACK, HAIR_FRONT, HEAD, HELD, type PartLibrary } from './cat-parts';

interface CatAvatarProps {
  champ: Champion | null | undefined;
  size?: number;
  /** tail wag, head bob and blinking */
  animated?: boolean;
  /** small champion portrait on the collar */
  showBadge?: boolean;
  mood?: 'happy' | 'sad';
  className?: string;
}

export function CatAvatar({
  champ,
  size = 96,
  animated = false,
  showBadge = true,
  mood = 'happy',
  className = '',
}: CatAvatarProps) {
  const uid = useId().replace(/:/g, '');
  const L = catLook(champ);
  const P = L.parts;
  const draw = (lib: PartLibrary) => P.filter((p) => lib[p]).map((p) => <g key={p}>{lib[p](L)}</g>);
  const hairKey = P.find((p) => HAIR_FRONT[p]);
  const heldKey = P.find((p) => HELD[p]);
  const covered = L.has.has('hood') || L.has.has('helmet') || L.has.has('spikehelm') || L.has.has('spartan');
  const body = L.out || L.fur;
  return (
    <svg
      viewBox="-10 -20 140 156"
      width={size}
      height={size * 1.11}
      className={'cat-svg ' + (animated ? 'cat-anim ' : '') + className}
      role="img"
      aria-label={(champ?.name || 'Mystery') + ' cat'}
    >
      <defs>
        <clipPath id={'c' + uid}>
          <circle cx="60" cy="106" r="10" />
        </clipPath>
      </defs>
      {draw(BACK)}
      <path
        className="cat-tail"
        d="M86 116 Q112 112 108 84 Q106 70 114 62"
        stroke={L.fur}
        strokeWidth="11"
        fill="none"
        strokeLinecap="round"
      />
      {P.filter((p) => HAIR_BACK[p]).map((p) => (
        <g key={'hb' + p}>{HAIR_BACK[p](L)}</g>
      ))}
      {/* body */}
      <ellipse cx="60" cy="110" rx="32" ry="20" fill={body} />
      {L.out ? (
        <path d="M36 98 Q60 112 84 98" stroke={L.acc} strokeWidth="3" fill="none" opacity=".8" />
      ) : (
        <ellipse cx="60" cy="113" rx="17" ry="14" fill={L.light} opacity=".7" />
      )}
      <ellipse cx="46" cy="127" rx="9" ry="6" fill={L.fur} />
      <ellipse cx="74" cy="127" rx="9" ry="6" fill={L.fur} />
      <path
        d="M43 128 v-3 M47 129 v-3 M71 129 v-3 M75 128 v-3"
        stroke={L.furD}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity=".6"
      />
      {/* head */}
      <g className="cat-head">
        {!covered && (
          <g>
            <path d="M24 50 L28 12 Q30 8 34 11 L54 32 Z" fill={L.fur} />
            <path d="M96 50 L92 12 Q90 8 86 11 L66 32 Z" fill={L.fur} />
            <path d="M31 40 L32 20 L46 33 Z" fill="#f9a8c9" />
            <path d="M89 40 L88 20 L74 33 Z" fill="#f9a8c9" />
          </g>
        )}
        <ellipse cx="60" cy="62" rx="42" ry="35" fill={L.fur} />
        <ellipse cx="60" cy="79" rx="15" ry="10" fill={L.light} opacity=".6" />
        {L.has.has('hood') && HEAD.hood(L)}
        <g className="cat-eyes">
          <ellipse cx="44" cy="61" rx="8.5" ry="9.5" fill={L.eye} />
          <ellipse cx="76" cy="61" rx="8.5" ry="9.5" fill={L.eye} />
          <ellipse cx="44" cy="62" rx="4" ry="7" fill="#1b1022" />
          <ellipse cx="76" cy="62" rx="4" ry="7" fill="#1b1022" />
          <circle cx="46.5" cy="57.5" r="2.8" fill="#fff" />
          <circle cx="78.5" cy="57.5" r="2.8" fill="#fff" />
          <circle cx="41.5" cy="65" r="1.3" fill="#fff" opacity=".8" />
          <circle cx="73.5" cy="65" r="1.3" fill="#fff" opacity=".8" />
        </g>
        <path d="M56 73 Q60 71 64 73 L60 77.5 Z" fill="#f472b6" />
        {mood === 'happy' ? (
          <path
            d="M60 77.5 Q57 83 52.5 80 M60 77.5 Q63 83 67.5 80"
            stroke={L.ink}
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        ) : (
          <path d="M53 83 Q60 78 67 83" stroke={L.ink} strokeWidth="2" fill="none" strokeLinecap="round" />
        )}
        <ellipse cx="32" cy="75" rx="7" ry="4" fill="#fb7185" opacity=".35" />
        <ellipse cx="88" cy="75" rx="7" ry="4" fill="#fb7185" opacity=".35" />
        <g stroke={L.whisker} strokeWidth="1.2" strokeLinecap="round" opacity=".7">
          <path d="M40 76 L16 72 M40 79 L17 82 M80 76 L104 72 M80 79 L103 82" />
        </g>
        {draw(FACE)}
        {hairKey && !L.has.has('hood') && HAIR_FRONT[hairKey](L)}
        {P.filter((p) => HEAD[p] && p !== 'hood').map((p) => (
          <g key={p}>{HEAD[p](L)}</g>
        ))}
      </g>
      {/* collar in the color of the champion's main role, with a champion badge */}
      <path d="M30 94 Q60 104 90 94" stroke={L.collar} strokeWidth="5" fill="none" strokeLinecap="round" />
      {showBadge && (
        <g className="cat-badge">
          <circle cx="60" cy="104" r="11" fill={GOLD} />
          {champ?.img ? (
            <image
              href={champ.img}
              x="50"
              y="94"
              width="20"
              height="20"
              clipPath={`url(#c${uid})`}
              transform="translate(0 -2)"
              preserveAspectRatio="xMidYMid slice"
            />
          ) : (
            <text x="60" y="108" textAnchor="middle" fontSize="10" fontWeight="700" fill="#6d28d9">
              {(champ?.name || '?')[0]}
            </text>
          )}
        </g>
      )}
      {heldKey && (
        <g transform="translate(100 104)">
          {HELD[heldKey](L)}
          <circle cx="0" cy="0" r="6.5" fill={L.fur} stroke={L.furD} strokeWidth="1" />
        </g>
      )}
    </svg>
  );
}

/** Cute cat-head icon used in the navigation, with a small glyph per page. */
export function NavCatIcon({
  glyph,
  color = '#a855f7',
  size = 26,
}: {
  glyph: 'draft' | 'wiki' | 'oracle' | 'players';
  color?: string;
  size?: number;
}) {
  const glyphs = {
    draft: (
      <g>
        <rect x="34" y="30" width="16" height="20" rx="2" fill="#fff" stroke={color} strokeWidth="2" />
        <path d="M38 37 h8 M38 42 h8 M38 47 h5" stroke={color} strokeWidth="1.8" />
      </g>
    ),
    wiki: (
      <g>
        <rect x="32" y="31" width="20" height="16" rx="2" fill="#fff" stroke={color} strokeWidth="2" />
        <path d="M42 31 v16" stroke={color} strokeWidth="1.8" />
      </g>
    ),
    oracle: (
      <g>
        <circle cx="42" cy="40" r="10" fill="#2a1f33" stroke={color} strokeWidth="2" />
        <text x="42" y="44" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">
          8
        </text>
      </g>
    ),
    players: (
      <g>
        <circle cx="42" cy="38" r="8" fill="#fff" stroke={color} strokeWidth="2.5" />
        <path d="M47 44 L53 50" stroke={color} strokeWidth="3" strokeLinecap="round" />
      </g>
    ),
  };
  return (
    <svg viewBox="0 0 56 52" width={size} height={size} aria-hidden="true">
      <path d="M8 22 L10 4 L22 14Z M40 22 L38 4 L26 14Z" fill={color} />
      <ellipse cx="24" cy="27" rx="18" ry="15" fill={color} />
      <circle cx="17.5" cy="26" r="2.6" fill="#fff" />
      <circle cx="30.5" cy="26" r="2.6" fill="#fff" />
      <path d="M22 32 Q24 34 26 32" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      {glyphs[glyph]}
    </svg>
  );
}

export function PawPrint({ className = '', size = 16 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" aria-hidden="true">
      <ellipse cx="12" cy="16" rx="5.5" ry="4.5" />
      <circle cx="5.5" cy="10" r="2.3" />
      <circle cx="9.5" cy="6" r="2.3" />
      <circle cx="14.5" cy="6" r="2.3" />
      <circle cx="18.5" cy="10" r="2.3" />
    </svg>
  );
}
