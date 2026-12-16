/**
 * Shared types for League of Legends game data.
 *
 * Most of this data comes from Riot's public Data Dragon CDN (no API key needed):
 * https://developer.riotgames.com/docs/lol#data-dragon
 * We add a few fields of our own (roles, archetype, damage type, image URLs).
 */

/** The five positions on Summoner's Rift, in the order we show them. */
export type Role = 'top' | 'jungle' | 'mid' | 'adc' | 'support';

/** Riot's own position names, as used in match data (`teamPosition`). */
export type RiotPosition = 'TOP' | 'JUNGLE' | 'MIDDLE' | 'BOTTOM' | 'UTILITY';

/** Our champion "archetype". It drives fallback builds, guides and the draft maths. */
export type Archetype =
  | 'marksman'
  | 'onhit'
  | 'mage'
  | 'apburst'
  | 'battlemage'
  | 'aponhit'
  | 'adassassin'
  | 'bruiser'
  | 'critskirmisher'
  | 'tank'
  | 'engagesupport'
  | 'enchanter';

export type DamageType = 'AP' | 'AD';

/** A champion from Data Dragon `champion.json`, plus our own fields. */
export interface Champion {
  /** Data Dragon id, e.g. "MonkeyKing" (used in image URLs). */
  id: string;
  /** Numeric champion id as a string, e.g. "62" (used in match data). */
  key: string;
  /** Display name, e.g. "Wukong". */
  name: string;
  title: string;
  blurb: string;
  tags: string[];
  partype: string;
  info: { attack: number; defense: number; magic: number; difficulty: number };
  stats?: Record<string, number>;
  // --- our fields ---
  roles: Role[];
  arch: Archetype;
  dmg: DamageType;
  frontline: boolean;
  img: string | null;
  splash: string | null;
}

/** An item from Data Dragon `item.json`. */
export interface Item {
  id: string;
  name: string;
  description: string;
  plaintext: string;
  gold: { base: number; total: number; sell: number; purchasable: boolean };
  tags?: string[];
  from?: string[];
  into?: string[];
  maps?: Record<string, boolean>;
  depth?: number;
  inStore?: boolean;
  requiredChampion?: string;
  requiredAlly?: string;
  hideFromAll?: boolean;
  stats?: Record<string, number>;
  img: string;
}

export interface Rune {
  id: number;
  key: string;
  name: string;
  icon: string;
  shortDesc?: string;
  longDesc?: string;
  img: string;
  tree: string;
}

export interface RuneTree {
  id: number;
  key: string;
  name: string;
  icon: string;
  slots: { runes: Omit<Rune, 'img' | 'tree'>[] }[];
}

/** Everything the site loads once at start-up. */
export interface GameData {
  /** Current patch, e.g. "16.24.1". `null` when Data Dragon could not be reached. */
  version: string | null;
  offline: boolean;
  champions: Champion[];
  byId: Record<string, Champion>;
  items: Item[];
  itemById: Record<string, Item>;
  itemByName: Record<string, Item>;
  runeByName: Record<string, Rune>;
  runeTrees: RuneTree[];
}

/** Data Dragon per-champion detail (`champion/<id>.json`), only the parts we use. */
export interface ChampionDetail {
  id: string;
  name: string;
  lore: string;
  allytips: string[];
  enemytips: string[];
  passive: { name: string; description: string; image: { full: string } };
  spells: {
    id: string;
    name: string;
    description: string;
    cooldownBurn: string;
    image: { full: string };
  }[];
}
