/**
 * Resolves the full look of a champion's cat: base colors from cat-looks.ts plus derived shades.
 */
import type { Champion } from '@/lib/game-data/types';
import { hash } from '@/lib/utils';
import { LOOKS } from './cat-looks';

const FURS = ['#f6a65a', '#a3a8bf', '#3d3249', '#f2e1c0', '#fbf7f5', '#93623f', '#c8b4e6', '#e9b9c8'];
const ROLE_COLLAR: Record<string, string> = {
  top: '#e0628f',
  jungle: '#22c55e',
  mid: '#8b5cf6',
  adc: '#f59e0b',
  support: '#38bdf8',
};

/** Lightens (amt > 0) or darkens (amt < 0) a #rrggbb color. */
export const shade = (hex: string, amt: number): string => {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt < 0 ? c : 255 - c) * amt)));
  return (
    '#' +
    [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map(f)
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
  );
};
/** Perceived brightness 0–1. */
export const lum = (hex?: string | null): number => {
  const n = parseInt((hex || '#888888').slice(1), 16);
  return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};

export interface CatLook {
  fur: string;
  furD: string;
  light: string;
  hair: string;
  hairD: string;
  out?: string;
  outD: string | null;
  acc: string;
  accD: string;
  accL: string;
  eye: string;
  whisker: string;
  ink: string;
  collar: string;
  parts: string[];
  has: Set<string>;
}

type LookChamp = Pick<Champion, 'id' | 'tags' | 'dmg' | 'roles'> | null | undefined;

export function catLook(champ: LookChamp): CatLook {
  const id = champ?.id || 'Mystery';
  const x = hash(id);
  const base = LOOKS[id];
  let parts: string[];
  let spec: { fur?: string; hair?: string; out?: string; acc?: string; eye?: string };
  if (base) {
    spec = base;
    parts = base.parts;
  } else {
    const hat = (
      {
        Mage: 'wizard',
        Tank: 'helmet',
        Fighter: 'headband',
        Assassin: 'mask',
        Marksman: 'gun',
        Support: 'flowers',
      } as Record<string, string>
    )[champ?.tags?.[0] ?? ''];
    spec = { fur: FURS[x % FURS.length] };
    parts = hat ? [hat] : [];
  }
  const fur = spec.fur || FURS[x % FURS.length];
  const hair = spec.hair || shade(fur, -0.3);
  const acc = spec.acc || '#8b5cf6';
  return {
    fur,
    furD: shade(fur, -0.22),
    light: shade(fur, 0.55),
    hair,
    hairD: shade(hair, -0.25),
    out: spec.out,
    outD: spec.out ? shade(spec.out, -0.25) : null,
    acc,
    accD: shade(acc, -0.3),
    accL: shade(acc, 0.45),
    eye: spec.eye || (champ?.dmg === 'AD' ? '#f59e0b' : '#8b5cf6'),
    whisker: lum(fur) < 0.4 ? '#d9d0e0' : '#6b5876',
    ink: lum(fur) < 0.3 ? '#f4eef7' : '#2a1f33',
    collar: ROLE_COLLAR[champ?.roles?.[0] ?? ''] || '#a855f7',
    parts,
    has: new Set(parts),
  };
}
