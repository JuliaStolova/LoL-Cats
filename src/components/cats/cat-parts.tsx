/**
 * The SVG part library for the cats: wings, tails, hair, hats, masks and held weapons.
 * Every part is a small function: (look) => SVG elements. Coordinates are in the cat's
 * 120×136 drawing space (see CatAvatar.tsx). Held items are drawn around the paw at (100, 104).
 */
import type { ReactNode } from 'react';
import { shade, type CatLook } from './cat-look';

export type PartLibrary = Record<string, (L: CatLook) => ReactNode>;

export const METAL = '#cfd5e3';
export const METALD = '#7d86a6';
export const GOLD = '#fbbf24';
export const GOLDD = '#b7791f';
export const WOOD = '#7c4a2d';

// ---------------- part library ----------------

export const BACK: PartLibrary = {
  wings: (L: CatLook) => (
    <g fill={L.acc} stroke={L.accD} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M36 96 Q-2 76 -2 34 Q10 52 20 54 Q8 66 24 72 Q12 82 32 86Z" />
      <path d="M84 96 Q122 76 122 34 Q110 52 100 54 Q112 66 96 72 Q108 82 88 86Z" />
    </g>
  ),
  demonwings: (L: CatLook) => (
    <g fill={L.accD} stroke={shade(L.acc, -0.5)} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M38 92 Q4 88 -6 46 Q8 58 14 52 Q12 68 22 66 Q20 80 36 80Z" />
      <path d="M82 92 Q116 88 126 46 Q112 58 106 52 Q108 68 98 66 Q100 80 84 80Z" />
      <path d="M-6 46 L-8 38 M126 46 L128 38" stroke={L.accD} strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  tails9: (L: CatLook) => (
    <g>
      {[-75, -50, -25, 25, 50, 75].map((a) => (
        <g key={a} transform={`rotate(${a} 60 112)`}>
          <ellipse cx="60" cy="72" rx="9" ry="30" fill={L.light} stroke={L.furD} strokeWidth="1" />
          <ellipse cx="60" cy="48" rx="6" ry="9" fill={L.acc} opacity=".85" />
        </g>
      ))}
    </g>
  ),
  cape: (L: CatLook) => (
    <path d="M28 94 Q18 122 26 136 L94 136 Q102 122 92 94Z" fill={(L.out ? L.outD : L.accD) ?? undefined} />
  ),
  fire: () => (
    <g opacity=".9">
      <path
        d="M18 70 Q4 40 24 18 Q22 38 34 40 Q30 14 52 0 Q50 22 62 26 Q66 6 84 -2 Q78 22 90 34 Q100 24 104 14 Q118 40 102 70Z"
        fill="#fb923c"
      />
      <path
        d="M30 66 Q22 46 34 32 Q36 46 46 46 Q44 26 60 14 Q60 32 70 36 Q76 22 86 18 Q84 38 96 46 Q102 58 92 66Z"
        fill="#fde047"
      />
    </g>
  ),
  ice: () => (
    <g fill="#c7ecff" stroke="#7dd3fc" strokeWidth="1.2" opacity=".9">
      <path d="M8 90 L2 60 L16 78Z" />
      <path d="M112 90 L118 60 L104 78Z" />
      <path d="M16 40 L6 18 L24 32Z" />
      <path d="M104 40 L114 18 L96 32Z" />
      <path d="M60 -2 L56 -14 L64 -14Z" />
    </g>
  ),
  shadow: () => (
    <g fill="#2a1240" opacity=".55">
      <ellipse cx="60" cy="118" rx="52" ry="14" />
      <path d="M6 120 Q-4 80 16 60 Q14 90 28 100Z" />
      <path d="M114 120 Q124 80 104 60 Q106 90 92 100Z" />
    </g>
  ),
  stars: () => (
    <g fill="#fde68a">
      {[
        [6, 30, 4],
        [112, 24, 5],
        [14, 92, 3],
        [106, 86, 3.5],
        [96, 0, 3],
        [22, 6, 3],
      ].map(([x, y, r], i) => (
        <path
          key={i}
          d={`M${x} ${y - r * 2} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2} ${y} L${x - r * 0.6} ${y - r * 0.6}Z`}
        />
      ))}
    </g>
  ),
  spiderlegs: (L: CatLook) => (
    <g stroke={L.hairD || '#2d2633'} strokeWidth="4" fill="none" strokeLinecap="round">
      <path d="M36 100 Q10 80 2 104" />
      <path d="M38 108 Q8 96 -2 122" />
      <path d="M84 100 Q110 80 118 104" />
      <path d="M82 108 Q112 96 122 122" />
    </g>
  ),
};

export const HAIR_BACK: PartLibrary = {
  long: (L: CatLook) => (
    <g fill={L.hair}>
      <path d="M20 50 Q6 96 20 124 Q30 116 34 102 Q24 80 30 54Z" />
      <path d="M100 50 Q114 96 100 124 Q90 116 86 102 Q96 80 90 54Z" />
    </g>
  ),
  bob: (L: CatLook) => (
    <g fill={L.hair}>
      <path d="M20 50 Q10 80 24 94 L34 60Z" />
      <path d="M100 50 Q110 80 96 94 L86 60Z" />
    </g>
  ),
  pony: (L: CatLook) => <path d="M76 30 Q114 24 112 72 Q108 96 116 112 Q94 104 98 72 Q98 48 72 40Z" fill={L.hair} />,
  twin: (L: CatLook) => (
    <g fill="none" stroke={L.hair} strokeWidth="9" strokeLinecap="round">
      <path d="M26 50 Q2 82 10 132" />
      <path d="M94 50 Q118 82 110 132" />
      <g stroke={L.hairD} strokeWidth="2.5">
        <path d="M5 86 h9 M5 108 h9 M106 86 h9 M106 108 h9" />
      </g>
    </g>
  ),
  topknot: (L: CatLook) => (
    <path d="M66 20 Q100 12 110 46 Q112 60 118 70" stroke={L.hair} strokeWidth="7" fill="none" strokeLinecap="round" />
  ),
};

const BANGS = (L: CatLook) => (
  <path
    d="M20 54 Q24 22 60 21 Q96 22 100 54 Q92 40 80 42 Q76 31 66 40 Q60 29 54 40 Q44 31 40 42 Q28 40 20 54Z"
    fill={L.hair}
  />
);
export const HAIR_FRONT: PartLibrary = {
  long: BANGS,
  bob: BANGS,
  pony: BANGS,
  twin: BANGS,
  bangs: BANGS,
  spiky: (L: CatLook) => (
    <path d="M22 46 L26 18 L38 32 L44 8 L54 28 L62 4 L70 28 L80 10 L84 32 L96 18 L98 46 Q60 30 22 46Z" fill={L.hair} />
  ),
  mohawk: (L: CatLook) => <path d="M50 32 Q50 2 60 -6 Q70 2 70 32 Q60 26 50 32Z" fill={L.hair} />,
  topknot: (L: CatLook) => (
    <g>
      <path d="M28 44 Q34 26 60 25 Q86 26 92 44 Q76 34 60 34 Q44 34 28 44Z" fill={L.hair} />
      <circle cx="60" cy="18" r="9" fill={L.hair} />
      <rect x="53" y="24" width="14" height="4" rx="2" fill={L.acc} />
    </g>
  ),
  flame: () => (
    <path
      d="M28 40 Q24 20 36 8 Q36 24 46 26 Q44 6 58 -8 Q60 12 68 18 Q72 2 84 -2 Q80 18 90 26 Q96 18 98 12 Q104 32 92 44 Q60 30 28 40Z"
      fill="#fb923c"
      stroke="#fde047"
      strokeWidth="2"
    />
  ),
};

export const HEAD: PartLibrary = {
  wizard: (L: CatLook) => (
    <g>
      <ellipse cx="60" cy="33" rx="30" ry="7" fill={L.accD} />
      <path d="M40 32 Q52 6 70 -10 Q72 10 80 32 Z" fill={L.acc} />
      <path d="M44 26 Q60 20 77 26" stroke={GOLD} strokeWidth="4" fill="none" />
      <path d="M60 6 l2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="#fde68a" />
    </g>
  ),
  witch: (L: CatLook) => (
    <g>
      <ellipse cx="60" cy="32" rx="44" ry="8" fill={L.accD} />
      <path d="M38 31 Q52 8 60 -6 Q76 -6 90 4 Q74 6 82 31Z" fill={L.acc} />
      <path d="M40 27 Q60 22 80 27" stroke={L.accL} strokeWidth="3" fill="none" />
    </g>
  ),
  tophat: (L: CatLook) => (
    <g>
      <ellipse cx="60" cy="30" rx="32" ry="6" fill={L.accD} />
      <rect x="42" y="0" width="36" height="30" rx="4" fill={L.acc} />
      <rect x="42" y="20" width="36" height="5" fill={GOLD} />
      <circle cx="72" cy="22" r="3" fill="#fef3c7" />
    </g>
  ),
  cowboy: (L: CatLook) => (
    <g>
      <path d="M12 36 Q60 22 108 36 Q98 44 60 36 Q22 44 12 36Z" fill={L.accD} />
      <path d="M36 34 Q36 6 60 8 Q84 6 84 34Z" fill={L.acc} />
      <path d="M37 28 Q60 24 83 28" stroke={GOLD} strokeWidth="3" fill="none" />
    </g>
  ),
  tricorn: (L: CatLook) => (
    <g>
      <path d="M14 36 Q30 8 60 18 Q90 8 106 36 Q60 28 14 36Z" fill={L.acc} stroke={GOLD} strokeWidth="2.5" />
      <circle cx="60" cy="24" r="4" fill="#fef3c7" />
      <path d="M58 26 h4 M57 22 l6 4" stroke="#2a1f33" strokeWidth="1" />
    </g>
  ),
  scout: (L: CatLook) => (
    <g>
      <ellipse cx="60" cy="34" rx="38" ry="7" fill={L.accD} />
      <path d="M32 34 Q32 8 60 8 Q88 8 88 34Z" fill={L.acc} />
      <path d="M33 26 Q60 20 87 26" stroke={shade(L.acc, -0.5)} strokeWidth="3" fill="none" />
      <path d="M80 20 Q98 2 104 6 Q96 14 84 24Z" fill="#fde68a" />
      <circle cx="46" cy="22" r="5" fill="#fde047" stroke="#a16207" strokeWidth="1.5" />
    </g>
  ),
  crown: (L: CatLook) => (
    <g>
      <path
        d="M34 32 L34 10 L45 22 L53 4 L60 20 L67 4 L75 22 L86 10 L86 32Z"
        fill={GOLD}
        stroke={GOLDD}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="26" r="3.5" fill={L.acc} />
      <circle cx="44" cy="27" r="2.3" fill={L.acc} />
      <circle cx="76" cy="27" r="2.3" fill={L.acc} />
    </g>
  ),
  icecrown: () => (
    <g fill="#e0f5ff" stroke="#7dd3fc" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M30 34 L26 4 L40 24 L48 -10 L56 22 L60 -18 L64 22 L72 -10 L80 24 L94 4 L90 34Z" />
    </g>
  ),
  tiara: (L: CatLook) => (
    <g>
      <path d="M30 40 Q60 22 90 40" stroke={GOLD} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M54 32 L60 18 L66 32Z" fill={GOLD} />
      <circle cx="60" cy="30" r="3.4" fill={L.acc} stroke="#fff" strokeWidth="1" />
    </g>
  ),
  helmet: (L: CatLook) => (
    <g>
      <path
        d="M22 52 Q22 16 60 15 Q98 16 98 52 Q80 42 60 42 Q40 42 22 52Z"
        fill={METAL}
        stroke={METALD}
        strokeWidth="2"
      />
      <path d="M60 15 L60 42" stroke={METALD} strokeWidth="3" />
      <path d="M60 16 Q52 -2 64 -8 Q62 4 70 12 Z" fill={L.acc} />
      <circle cx="38" cy="38" r="2" fill={METALD} />
      <circle cx="82" cy="38" r="2" fill={METALD} />
    </g>
  ),
  spartan: (L: CatLook) => (
    <g>
      <path
        d="M22 54 Q22 16 60 15 Q98 16 98 54 L90 54 Q88 40 74 42 L74 30 L46 30 L46 42 Q32 40 30 54Z"
        fill={GOLD}
        stroke={GOLDD}
        strokeWidth="2"
      />
      <path
        d="M28 26 Q60 -22 94 26"
        stroke={L.acc === GOLD ? '#dc2626' : L.acc}
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  ),
  horns: (L: CatLook) => (
    <g fill={L.acc} stroke={L.accD} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M32 34 Q8 26 10 -2 Q18 16 40 24Z" />
      <path d="M88 34 Q112 26 110 -2 Q102 16 80 24Z" />
    </g>
  ),
  spikehelm: (L: CatLook) => (
    <g>
      <path
        d="M22 52 Q22 16 60 15 Q98 16 98 52 Q80 42 60 42 Q40 42 22 52Z"
        fill={shade(L.fur === '#5b5f73' ? '#3f3a4a' : '#4b4f5e', 0)}
        stroke="#2a2733"
        strokeWidth="2"
      />
      <g fill="#2a2733">
        <path d="M34 24 L28 2 L44 18Z" />
        <path d="M52 16 L56 -8 L62 14Z" />
        <path d="M68 16 L74 -6 L78 18Z" />
        <path d="M86 24 L94 4 L80 18Z" />
      </g>
      <path d="M32 44 h56" stroke={L.acc} strokeWidth="3" />
    </g>
  ),
  antlers: (L: CatLook) => (
    <g stroke={L.acc === '#f9b4c8' ? '#a16b4a' : WOOD} strokeWidth="4" fill="none" strokeLinecap="round">
      <path d="M38 28 Q30 10 22 -6 M30 12 Q20 12 14 6 M26 2 Q30 -6 34 -10" />
      <path d="M82 28 Q90 10 98 -6 M90 12 Q100 12 106 6 M94 2 Q90 -6 86 -10" />
    </g>
  ),
  hood: (L: CatLook) => (
    <path
      d="M12 70 Q6 10 60 4 Q114 10 108 70 Q102 42 60 36 Q18 42 12 70Z"
      fill={L.out || L.acc}
      stroke={shade(L.out || L.acc, -0.3)}
      strokeWidth="2"
    />
  ),
  headband: (L: CatLook) => (
    <g>
      <path d="M21 46 Q60 30 99 46" stroke={L.acc} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path
        d="M96 44 Q108 42 112 52 M96 46 Q104 54 104 62"
        stroke={L.acc}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  ),
  circlet: () => (
    <g>
      <path d="M22 46 Q60 30 98 46" stroke={GOLD} strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="37" r="3" fill="#dc2626" />
    </g>
  ),
  unicorn: () => <path d="M54 32 L60 2 L66 32Z" fill="#fef3c7" stroke={GOLD} strokeWidth="1.5" />,
  halo: () => <ellipse cx="60" cy="2" rx="22" ry="6" fill="none" stroke={GOLD} strokeWidth="4" />,
  flowers: () => (
    <g>
      {(
        [
          [30, 40, '#f9a8d4'],
          [44, 31, '#c4b5fd'],
          [60, 28, '#fda4af'],
          [76, 31, '#c4b5fd'],
          [90, 40, '#f9a8d4'],
        ] as [number, number, string][]
      ).map(([cx, cy, c], i) => (
        <g key={i}>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle
              key={a}
              cx={cx + 4.2 * Math.cos((a * Math.PI) / 180)}
              cy={cy + 4.2 * Math.sin((a * Math.PI) / 180)}
              r="3.4"
              fill={c}
            />
          ))}
          <circle cx={cx} cy={cy} r="2.6" fill="#fde68a" />
        </g>
      ))}
    </g>
  ),
  leaves: () => (
    <g fill="#22c55e" stroke="#166534" strokeWidth="1">
      {[
        [28, 38, -50],
        [42, 28, -25],
        [60, 24, 0],
        [78, 28, 25],
        [92, 38, 50],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y - 6} rx="5" ry="10" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </g>
  ),
  bow: (L: CatLook) => (
    <g fill={L.acc} stroke={L.accD} strokeWidth="1.2">
      <path d="M84 30 Q72 18 74 34Z" />
      <path d="M84 30 Q98 20 94 36Z" />
      <circle cx="84" cy="31" r="3" />
    </g>
  ),
  goggles: (L: CatLook) => (
    <g>
      <path d="M20 42 Q60 30 100 42" stroke="#3b2f4a" strokeWidth="4" fill="none" />
      <circle cx="46" cy="36" r="8" fill={L.acc} stroke="#3b2f4a" strokeWidth="3" />
      <circle cx="74" cy="36" r="8" fill={L.acc} stroke="#3b2f4a" strokeWidth="3" />
      <circle cx="43" cy="33" r="2.5" fill="#fff" opacity=".8" />
      <circle cx="71" cy="33" r="2.5" fill="#fff" opacity=".8" />
    </g>
  ),
  antenna: (L: CatLook) => (
    <g stroke="#3b2f4a" strokeWidth="2.5">
      <path d="M42 30 L34 6" />
      <path d="M78 30 L86 6" />
      <circle cx="34" cy="5" r="4" fill={L.eye} />
      <circle cx="86" cy="5" r="4" fill={L.eye} />
    </g>
  ),
  voidspikes: (L: CatLook) => (
    <g fill={shade(L.acc, -0.2)} stroke={shade(L.acc, -0.5)} strokeWidth="1.2">
      <path d="M40 30 L36 6 L48 26Z" />
      <path d="M56 26 L60 -2 L64 26Z" />
      <path d="M72 26 L84 6 L80 30Z" />
      <path d="M18 64 L4 56 L18 56Z" />
      <path d="M102 64 L116 56 L102 56Z" />
    </g>
  ),
  crystals: (L: CatLook) => (
    <g fill={L.acc} stroke={shade(L.acc, -0.35)} strokeWidth="1.2" opacity=".95">
      <path d="M40 30 L38 8 L48 26Z" />
      <path d="M54 26 L58 -4 L64 26Z" />
      <path d="M70 28 L80 6 L78 30Z" />
      <path d="M44 16 l2 -4 2 4z" fill="#fff" opacity=".6" />
    </g>
  ),
  bunnyears: (L: CatLook) => (
    <g fill={L.fur} stroke={L.furD} strokeWidth="1.5">
      <ellipse cx="38" cy="4" rx="7" ry="24" transform="rotate(-18 38 24)" />
      <ellipse cx="82" cy="4" rx="7" ry="24" transform="rotate(18 82 24)" />
      <ellipse cx="38" cy="6" rx="3" ry="16" fill="#f9a8c9" stroke="none" transform="rotate(-18 38 24)" />
      <ellipse cx="82" cy="6" rx="3" ry="16" fill="#f9a8c9" stroke="none" transform="rotate(18 82 24)" />
    </g>
  ),
  jester: (L: CatLook) => (
    <g>
      <path d="M26 40 Q30 14 60 16 Q90 14 94 40 Q60 30 26 40Z" fill={L.acc} />
      <path d="M30 30 Q8 20 8 44" stroke={L.acc} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M90 30 Q112 20 112 44" stroke="#1f1a24" strokeWidth="8" fill="none" strokeLinecap="round" />
      <circle cx="8" cy="48" r="4" fill={GOLD} />
      <circle cx="112" cy="48" r="4" fill={GOLD} />
    </g>
  ),
};

export const FACE: PartLibrary = {
  beard: (L: CatLook) => <path d="M36 78 Q38 104 60 110 Q82 104 84 78 Q74 90 60 90 Q46 90 36 78Z" fill={L.hair} />,
  mustache: (L: CatLook) => <path d="M60 77 Q50 72 40 82 Q50 81 60 80 Q70 81 80 82 Q70 72 60 77Z" fill={L.hair} />,
  scar: () => (
    <path d="M70 48 L86 72 M74 56 l6 -3 M78 62 l6 -3" stroke="#b91c1c" strokeWidth="2" strokeLinecap="round" />
  ),
  mask: (L: CatLook) => (
    <path
      d="M20 70 Q60 64 100 70 Q98 98 60 102 Q22 98 20 70Z"
      fill={L.acc === '#f7f3f2' ? '#e5e7eb' : L.out || L.acc}
      stroke={shade(L.out || L.acc, -0.35)}
      strokeWidth="1.5"
    />
  ),
  blindfold: (L: CatLook) => (
    <g>
      <path d="M18 56 Q60 46 102 56 L101 68 Q60 60 19 68Z" fill={L.acc} />
      <path
        d="M100 58 Q112 56 116 66 M100 62 Q110 70 106 80"
        stroke={L.acc}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  ),
  glasses: () => (
    <g fill="#1f1a24" opacity=".85">
      <rect x="33" y="54" width="22" height="14" rx="5" />
      <rect x="65" y="54" width="22" height="14" rx="5" />
      <path d="M55 60 h10" stroke="#1f1a24" strokeWidth="3" />
    </g>
  ),
  bandages: () => (
    <g stroke="#e7dcc4" strokeWidth="4" opacity=".9" strokeLinecap="round">
      <path d="M22 50 L98 40" />
      <path d="M20 76 L74 92" />
      <path d="M86 30 L100 66" />
    </g>
  ),
};

// held items: drawn around the cat's right paw at (100,104)
export const HELD: PartLibrary = {
  sword: () => (
    <g>
      <path d="M-2 -6 L-3 -56 L1 -64 L5 -56 L4 -6Z" fill={METAL} stroke={METALD} strokeWidth="1" />
      <rect x="-9" y="-8" width="19" height="4" rx="2" fill={GOLD} />
      <rect x="-1.5" y="-4" width="4" height="12" rx="2" fill={WOOD} />
    </g>
  ),
  greatsword: (L: CatLook) => (
    <g>
      <path d="M-6 -8 L-9 -66 L1 -78 L11 -66 L8 -8Z" fill={L.acc} stroke={L.accD} strokeWidth="1.5" />
      <path d="M1 -70 L1 -12" stroke={L.accL} strokeWidth="2" />
      <rect x="-14" y="-10" width="30" height="5" rx="2.5" fill={L.accD} />
      <rect x="-2" y="-5" width="6" height="14" rx="3" fill={WOOD} />
    </g>
  ),
  katana: () => (
    <g>
      <path d="M0 -6 Q5 -40 -4 -66" stroke={METAL} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <circle cx="0" cy="-6" r="4" fill={GOLD} />
      <rect x="-2" y="-4" width="4" height="14" rx="2" fill="#1f1a24" />
    </g>
  ),
  bow: (L: CatLook) => (
    <g>
      <path d="M-2 -52 Q26 -12 -2 28" stroke={L.acc} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M-2 -52 L-2 28" stroke="#e5e7eb" strokeWidth="1" />
    </g>
  ),
  crossbow: (L: CatLook) => (
    <g>
      <rect x="-16" y="-14" width="34" height="6" rx="3" fill={WOOD} />
      <path d="M12 -30 Q22 -11 12 8" stroke={L.acc} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M12 -30 L4 -11 L12 8" stroke="#e5e7eb" strokeWidth="1" fill="none" />
    </g>
  ),
  gun: (L: CatLook) => (
    <g>
      <rect x="-6" y="-12" width="26" height="9" rx="3" fill={L.acc} stroke={L.accD} strokeWidth="1" />
      <rect x="-3" y="-5" width="8" height="13" rx="2" fill={WOOD} />
      <rect x="16" y="-10" width="6" height="5" rx="1" fill={METALD} />
    </g>
  ),
  rifle: (L: CatLook) => (
    <g>
      <rect x="-22" y="-16" width="48" height="8" rx="3" fill={L.acc} stroke={L.accD} strokeWidth="1" />
      <rect x="22" y="-14" width="10" height="4" fill={METALD} />
      <path d="M-22 -10 L-28 0 L-16 -8Z" fill={WOOD} />
      <rect x="-2" y="-9" width="7" height="12" rx="2" fill={WOOD} />
    </g>
  ),
  staff: (L: CatLook) => (
    <g>
      <path d="M0 32 L0 -54" stroke={WOOD} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="0" cy="-60" r="13" fill={L.acc} opacity=".3" />
      <circle cx="0" cy="-60" r="7.5" fill={L.acc} />
      <circle cx="-2.5" cy="-62.5" r="2.5" fill="#fff" opacity=".8" />
    </g>
  ),
  wand: (L: CatLook) => (
    <g>
      <path d="M0 6 L6 -28" stroke={L.accD} strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="M7 -40 l2.8 6 6.4.7-4.7 4.4 1.3 6.3-5.8-3.2-5.8 3.2 1.3-6.3-4.7-4.4 6.4-.7z"
        fill="#fde047"
        stroke="#ca8a04"
        strokeWidth="1"
      />
    </g>
  ),
  scythe: (L: CatLook) => (
    <g>
      <path d="M0 30 L0 -58" stroke="#3b2f4a" strokeWidth="4" strokeLinecap="round" />
      <path d="M0 -58 Q-34 -62 -40 -34 Q-24 -50 0 -48Z" fill={L.acc} stroke={L.accD} strokeWidth="1.5" />
    </g>
  ),
  axe: (L: CatLook) => (
    <g>
      <path d="M0 26 L0 -44" stroke={WOOD} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M0 -46 Q22 -54 26 -26 Q14 -32 0 -26Z" fill={METAL} stroke={METALD} strokeWidth="1.5" />
      <path d="M0 -42 Q-12 -46 -14 -32 Q-8 -36 0 -32Z" fill={L.acc} />
    </g>
  ),
  hammer: (L: CatLook) => (
    <g>
      <path d="M0 26 L0 -40" stroke={WOOD} strokeWidth="4.5" strokeLinecap="round" />
      <rect x="-15" y="-56" width="30" height="18" rx="4" fill={L.acc} stroke={L.accD} strokeWidth="1.5" />
      <path d="M-15 -47 h30" stroke={L.accL} strokeWidth="2" />
    </g>
  ),
  shield: (L: CatLook) => (
    <g>
      <circle cx="2" cy="-10" r="17" fill={L.acc} stroke={METALD} strokeWidth="3" />
      <circle cx="2" cy="-10" r="6" fill={GOLD} />
    </g>
  ),
  book: (L: CatLook) => (
    <g transform="translate(-14 -14) rotate(-12)">
      <rect x="0" y="0" width="30" height="24" rx="3" fill={L.acc} />
      <rect x="3" y="3" width="24" height="18" rx="2" fill="#fef3c7" />
      <path d="M15 3 V21" stroke={L.accL} strokeWidth="2" />
      <circle cx="9" cy="10" r="2" fill={L.acc} />
      <circle cx="21" cy="10" r="2" fill={L.acc} />
    </g>
  ),
  orb: (L: CatLook) => (
    <g>
      <circle cx="4" cy="-22" r="14" fill={L.acc} opacity=".25" />
      <circle cx="4" cy="-22" r="8.5" fill={L.acc} />
      <circle cx="1" cy="-25" r="3" fill="#fff" opacity=".85" />
    </g>
  ),
  lantern: () => (
    <g>
      <path d="M0 0 L0 -18" stroke="#3b2f4a" strokeWidth="2" />
      <circle cx="0" cy="8" r="12" fill="#4ade80" opacity=".3" />
      <rect x="-8" y="-2" width="16" height="20" rx="4" fill="#22c55e" stroke="#14532d" strokeWidth="2" />
      <rect x="-4" y="2" width="8" height="12" rx="2" fill="#bbf7d0" />
    </g>
  ),
  anchor: () => (
    <g stroke="#4b5563" strokeWidth="5" fill="none" strokeLinecap="round">
      <path d="M0 -50 L0 20" />
      <path d="M-18 4 Q0 28 18 4" />
      <path d="M-10 -38 h20" />
      <circle cx="0" cy="-54" r="5" />
    </g>
  ),
  cards: (L: CatLook) => (
    <g>
      {[-20, 0, 20].map((r, i) => (
        <rect
          key={i}
          x="-7"
          y="-36"
          width="14"
          height="20"
          rx="2"
          fill="#fff"
          stroke={L.acc}
          strokeWidth="2"
          transform={`rotate(${r} 0 -10)`}
        />
      ))}
      <circle cx="0" cy="-27" r="3" fill={L.acc} />
    </g>
  ),
  bomb: (L: CatLook) => (
    <g>
      <circle cx="2" cy="-12" r="12" fill="#3b2f4a" />
      <path d="M8 -22 Q14 -32 20 -30" stroke={WOOD} strokeWidth="2.5" fill="none" />
      <circle cx="21" cy="-31" r="3.5" fill={L.acc} />
      <circle cx="-2" cy="-16" r="3" fill="#fff" opacity=".4" />
    </g>
  ),
  dagger: (L: CatLook) => (
    <g>
      <path d="M-1 -6 L0 -34 L4 -6Z" fill={METAL} stroke={METALD} strokeWidth="1" />
      <rect x="-6" y="-8" width="14" height="3" rx="1.5" fill={L.acc} />
      <rect x="-0.5" y="-5" width="4" height="9" rx="2" fill="#1f1a24" />
    </g>
  ),
  blades: (L: CatLook) => (
    <g>
      <g transform="rotate(-20)">
        <path d="M-1 -6 L0 -36 L4 -6Z" fill={METAL} stroke={METALD} />
        <rect x="-6" y="-8" width="14" height="3" fill={L.acc} />
      </g>
      <g transform="rotate(25)">
        <path d="M-1 -6 L0 -36 L4 -6Z" fill={METAL} stroke={METALD} />
        <rect x="-6" y="-8" width="14" height="3" fill={L.acc} />
      </g>
    </g>
  ),
  whip: (L: CatLook) => (
    <path d="M0 0 Q-10 -26 10 -38 Q30 -50 14 -70" stroke={L.acc} strokeWidth="3.5" fill="none" strokeLinecap="round" />
  ),
  teddy: () => (
    <g transform="translate(0 -10)">
      <circle cx="-7" cy="-14" r="4" fill="#7c4a2d" />
      <circle cx="7" cy="-14" r="4" fill="#7c4a2d" />
      <circle cx="0" cy="-8" r="9" fill="#8b5a3c" />
      <ellipse cx="0" cy="8" rx="9" ry="10" fill="#8b5a3c" />
      <circle cx="-3" cy="-9" r="1.3" fill="#fff" />
      <circle cx="3" cy="-9" r="1.3" fill="#fff" />
      <path d="M-2 10 l4 -3" stroke="#fef3c7" strokeWidth="1.5" />
    </g>
  ),
  mic: (L: CatLook) => (
    <g>
      <path d="M0 8 L4 -20" stroke="#3b2f4a" strokeWidth="4" strokeLinecap="round" />
      <circle cx="5" cy="-26" r="7" fill={L.acc} stroke={L.accD} strokeWidth="1.5" />
    </g>
  ),
  harp: (L: CatLook) => (
    <g>
      <path d="M-10 10 Q-18 -40 14 -48 L14 10Z" fill="none" stroke={GOLD} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-6 6 L-6 -30 M0 8 L0 -40 M6 8 L6 -44" stroke={L.acc} strokeWidth="1.2" />
    </g>
  ),
  ball: () => (
    <g>
      <circle cx="4" cy="-22" r="11" fill={METAL} stroke={GOLD} strokeWidth="3" />
      <circle cx="4" cy="-22" r="4" fill="#22d3ee" />
    </g>
  ),
  spear: (L: CatLook) => (
    <g>
      <path d="M0 30 L0 -58" stroke={WOOD} strokeWidth="4" strokeLinecap="round" />
      <path d="M0 -76 L7 -56 L0 -60 L-7 -56Z" fill={L.acc === GOLD ? METAL : L.acc} stroke={METALD} strokeWidth="1.2" />
    </g>
  ),
  chakram: (L: CatLook) => (
    <g transform="translate(4 -20)">
      <circle r="11" fill="none" stroke={L.acc} strokeWidth="4" />
      {[0, 120, 240].map((a) => (
        <path key={a} d="M0 -11 L5 -19 L4 -10Z" fill={METAL} transform={`rotate(${a})`} />
      ))}
    </g>
  ),
  gauntlet: (L: CatLook) => (
    <g>
      <rect x="-12" y="-22" width="26" height="22" rx="7" fill={L.acc} stroke={L.accD} strokeWidth="2" />
      <path d="M-6 -22 v8 M1 -22 v8 M8 -22 v8" stroke={L.accD} strokeWidth="2" />
    </g>
  ),
  boomerang: () => (
    <path d="M-8 -36 Q6 -26 6 -10 Q12 -24 26 -28 Q10 -40 -8 -36Z" fill="#e7dcc4" stroke="#a8977a" strokeWidth="1.5" />
  ),
};
