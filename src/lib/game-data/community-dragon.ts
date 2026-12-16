/**
 * Patch-current recommendations from Riot's game client files, mirrored by CommunityDragon
 * (https://www.communitydragon.org, allows browser requests from any site):
 *
 * - champion-rune-recommendations.json → Riot's recommended rune pages + summoner spells per champion & role
 * - characters/<id>/<id>.bin.json      → Riot's in-game recommended item sets
 * - v1/champions/<key>.json            → playstyle ratings (damage, toughness, control, mobility, utility)
 */
import { ROLE_OF } from './roles';
import type { Champion, GameData, Item, RiotPosition, Role } from './types';
import { cleanText } from '@/lib/utils';

const CDRAGON = 'https://raw.communitydragon.org/latest';
const GAME_DATA = `${CDRAGON}/plugins/rcp-be-lol-game-data/global/default`;

/** Turns a game-client asset path into a CommunityDragon URL. */
export const cdAsset = (path?: string | null) =>
  path ? `${GAME_DATA}/${path.replace(/^\/lol-game-data\/assets\//i, '').toLowerCase()}` : null;

const getJSON = async <T>(url: string): Promise<T> => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json() as Promise<T>;
};

// ---------------- runes, rune styles and summoner spells ----------------
export interface Perk {
  id: number;
  name: string;
  shortDesc: string;
  iconPath: string;
  img: string | null;
  desc: string;
}
export interface PerkStyle {
  id: number;
  name: string;
  iconPath: string;
  img: string | null;
}
export interface SummonerSpell {
  id: number;
  name: string;
  iconPath: string;
  img: string | null;
}
interface RawRecommendation {
  championId: number;
  runeRecommendations: {
    mapId: number;
    position: RiotPosition | 'NONE';
    isDefaultPosition: boolean;
    primaryPerkStyleId: number;
    secondaryPerkStyleId: number;
    perkIds: number[];
    summonerSpellIds: number[];
    recommendationId?: string;
  }[];
}
export interface RiotRecs {
  byChamp: Record<string, RawRecommendation>;
  perk: Record<number, Perk>;
  style: Record<number, PerkStyle>;
  spell: Record<number, SummonerSpell>;
}

let recsPromise: Promise<RiotRecs> | null = null;
/** Rune recommendations + rune/spell metadata (loaded once). */
export function loadRiotRecs(): Promise<RiotRecs> {
  if (recsPromise) return recsPromise;
  recsPromise = Promise.all([
    getJSON<RawRecommendation[]>(`${GAME_DATA}/v1/champion-rune-recommendations.json`),
    getJSON<Omit<Perk, 'img' | 'desc'>[]>(`${GAME_DATA}/v1/perks.json`),
    getJSON<{ styles: Omit<PerkStyle, 'img'>[] }>(`${GAME_DATA}/v1/perkstyles.json`),
    getJSON<Omit<SummonerSpell, 'img'>[]>(`${GAME_DATA}/v1/summoner-spells.json`),
  ])
    .then(([recs, perks, styles, spells]) => ({
      byChamp: Object.fromEntries(recs.map((r) => [String(r.championId), r])),
      perk: Object.fromEntries(
        perks.map((p) => [p.id, { ...p, img: cdAsset(p.iconPath), desc: cleanText(p.shortDesc) }]),
      ),
      style: Object.fromEntries(styles.styles.map((s) => [s.id, { ...s, img: cdAsset(s.iconPath) }])),
      spell: Object.fromEntries(spells.map((s) => [s.id, { ...s, img: cdAsset(s.iconPath) }])),
    }))
    .catch((e) => {
      recsPromise = null;
      throw e;
    });
  return recsPromise;
}

export interface RunePage {
  primary?: PerkStyle;
  secondary?: PerkStyle;
  keystone?: Perk;
  minors: (Perk | undefined)[];
  sec: (Perk | undefined)[];
  shards: (Perk | undefined)[];
  spells: SummonerSpell[];
}
export interface ChampionRunePages {
  positions: Role[];
  pages: Partial<Record<Role, RunePage[]>>;
  date: string | null;
}

/** Riot's recommended rune pages for a champion, per role. */
export function runePagesFor(recs: RiotRecs, champ: Champion): ChampionRunePages | null {
  const rec = recs.byChamp[champ.key];
  if (!rec) return null;
  const pages: Partial<Record<Role, RunePage[]>> = {};
  const order: { role: Role; def: boolean }[] = [];
  let date: string | null = null;
  for (const r of rec.runeRecommendations) {
    if (r.mapId !== 11 || r.position === 'NONE') continue;
    const role = ROLE_OF[r.position];
    if (!role) continue;
    if (!pages[role]) {
      pages[role] = [];
      order.push({ role, def: r.isDefaultPosition });
    }
    const ids = r.perkIds;
    pages[role]!.push({
      primary: recs.style[r.primaryPerkStyleId],
      secondary: recs.style[r.secondaryPerkStyleId],
      keystone: recs.perk[ids[0]],
      minors: ids.slice(1, 4).map((i) => recs.perk[i]),
      sec: ids.slice(4, 6).map((i) => recs.perk[i]),
      shards: ids.slice(6).map((i) => recs.perk[i]),
      spells: r.summonerSpellIds.map((i) => recs.spell[i]).filter(Boolean),
    });
    date ||= (r.recommendationId ?? '').split('.')[0] || null;
  }
  order.sort((a, b) => Number(b.def) - Number(a.def));
  return { positions: order.map((o) => o.role), pages, date };
}

// ---------------- recommended item sets ----------------
export interface ItemSet {
  position: string | null;
  start: Item[][];
  ranges: Item[][];
}
const ITEM_POSITION: Record<Role, string> = {
  top: 'top',
  jungle: 'jungle',
  mid: 'middle',
  adc: 'bottom',
  support: 'utility',
};
const itemSetCache: Record<string, Promise<ItemSet[]>> = {};

interface ItemOverride {
  __type: 'ItemRecommendationOverride';
  mOverrideContexts?: { mMapID?: number; mPosition?: string }[];
  StartingItemBundles?: { items?: string[] }[];
  mRecItemRanges?: { items?: string[] }[];
}

/** Riot's in-game recommended item sets for a champion (current-patch items only). */
export function loadItemSets(data: GameData, champ: Champion): Promise<ItemSet[]> {
  const id = champ.id.toLowerCase();
  if (id in itemSetCache) return itemSetCache[id];
  const toItem = (ref: string) => {
    const raw = String(ref).split('/').pop() ?? '';
    return data.itemById[raw] ?? data.itemById[raw.slice(-4)] ?? null; // removed items are dropped
  };
  const dedupe = (arr: (Item | null)[]) =>
    arr.filter((x, i): x is Item => !!x && arr.findIndex((y) => y?.id === x.id) === i);
  itemSetCache[id] = getJSON<unknown>(`${CDRAGON}/game/data/characters/${id}/${id}.bin.json`)
    .then((bin) => {
      const found: ItemOverride[] = [];
      const walk = (o: unknown) => {
        if (Array.isArray(o)) return o.forEach(walk);
        if (o && typeof o === 'object') {
          if ((o as ItemOverride).__type === 'ItemRecommendationOverride') found.push(o as ItemOverride);
          Object.values(o).forEach(walk);
        }
      };
      walk(bin);
      return found
        .filter((o) => (o.mOverrideContexts ?? []).some((c) => c.mMapID === 11))
        .map((o) => {
          const ctx = o.mOverrideContexts!.find((c) => c.mMapID === 11)!;
          return {
            position: ctx.mPosition ?? null,
            start: (o.StartingItemBundles ?? [])
              .map((b) => dedupe((b.items ?? []).map(toItem)))
              .filter((b) => b.length),
            ranges: (o.mRecItemRanges ?? []).map((r) => dedupe((r.items ?? []).map(toItem))).filter((r) => r.length),
          };
        })
        .filter((s) => s.ranges.length);
    })
    .catch(() => []);
  return itemSetCache[id];
}

export const pickItemSet = (sets: ItemSet[] | undefined, role: Role) =>
  (sets ?? []).find((s) => s.position === ITEM_POSITION[role]) ??
  (sets ?? []).find((s) => !s.position) ??
  sets?.[0] ??
  null;

/** Label for one range of a Riot item set. */
export function labelRange(range: Item[], i: number, all: Item[][]) {
  const isBoots = (r: Item[]) => r.every((it) => (it.tags ?? []).includes('Boots'));
  if (isBoots(range)) return 'Boots';
  if (i === all.findIndex((r) => !isBoots(r))) return 'First item (pick one)';
  if (i === all.length - 1 && range.length > 4) return 'Situational';
  return 'Next items';
}

// ---------------- playstyle ratings ----------------
export interface Playstyle {
  playstyleInfo: { damage: number; durability: number; crowdControl: number; mobility: number; utility: number };
  tacticalInfo?: { damageType: string };
}
const playstyleCache: Record<string, Promise<Playstyle | null>> = {};
export const loadPlaystyle = (champ: Champion) =>
  (playstyleCache[champ.key] ??= getJSON<Playstyle>(`${GAME_DATA}/v1/champions/${champ.key}.json`).catch(() => null));

// ---------------- links to stat sites ----------------
export const champSlug = (c: Champion) => {
  const s = c.name
    .toLowerCase()
    .replace(/&.*$/, '')
    .replace(/[^a-z]/g, '');
  return s === 'renataglasc' ? 'renata' : s;
};
export function statLinks(c: Champion, role: Role): [string, string][] {
  const s = champSlug(c);
  const lola = { top: 'top', jungle: 'jungle', mid: 'middle', adc: 'bottom', support: 'support' }[role];
  return [
    ['u.gg', `https://u.gg/lol/champions/${s}/build?role=${role}`],
    ['op.gg', `https://op.gg/lol/champions/${s}/build/${role}`],
    ['Lolalytics', `https://lolalytics.com/lol/${s}/build/?lane=${lola}`],
    ['DPM.lol', `https://dpm.lol/champions/${s}/build`],
  ];
}
