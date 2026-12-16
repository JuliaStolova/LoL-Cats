/**
 * Loads champions, items and runes from Riot's Data Dragon CDN.
 * Docs: https://developer.riotgames.com/docs/lol#data-dragon
 *
 * Runs in the browser (see GameDataProvider). If Data Dragon is unreachable we still
 * build a champion list from our own role table, so the site keeps working without images.
 */
import { AP, ARCH, POSITIONS, UTILITY_ARCH } from './champion-knowledge';
import type { Archetype, Champion, ChampionDetail, GameData, Item, Role, Rune, RuneTree } from './types';

export const DDRAGON = 'https://ddragon.leagueoflegends.com';

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json() as Promise<T>;
}

type RawChampion = Omit<Champion, 'roles' | 'arch' | 'dmg' | 'frontline' | 'img' | 'splash'>;
type RawItem = Omit<Item, 'id' | 'img'>;

/** Roles for champions that are missing from our hand-made table. */
function rolesFromTags(c: RawChampion): Role[] {
  switch (c.tags?.[0]) {
    case 'Marksman':
      return ['adc'];
    case 'Support':
      return ['support'];
    case 'Mage':
      return ['mid', 'support'];
    case 'Assassin':
      return ['mid', 'jungle'];
    case 'Tank':
      return ['top', 'support'];
    default:
      return ['top', 'jungle'];
  }
}

function archFromTags(c: RawChampion, roles: Role[]): Archetype {
  switch (c.tags?.[0]) {
    case 'Marksman':
      return 'marksman';
    case 'Support':
      return roles[0] === 'support' ? 'enchanter' : 'mage';
    case 'Mage':
      return 'mage';
    case 'Assassin':
      return c.info.magic > c.info.attack ? 'apburst' : 'adassassin';
    case 'Tank':
      return roles[0] === 'support' ? 'engagesupport' : 'tank';
    default:
      return 'bruiser';
  }
}

const AP_ARCH = new Set<Archetype>(['mage', 'apburst', 'battlemage', 'aponhit']);
const FRONTLINE_ARCH = new Set<Archetype>(['tank', 'engagesupport', 'bruiser']);

export function toChampion(c: RawChampion, version: string | null): Champion {
  const roles = POSITIONS[c.id] ?? rolesFromTags(c);
  const arch = ARCH[c.id] ?? archFromTags(c, roles);
  const dmg = UTILITY_ARCH.has(arch) ? (AP.has(c.id) ? 'AP' : 'AD') : AP.has(c.id) || AP_ARCH.has(arch) ? 'AP' : 'AD';
  return {
    ...c,
    roles,
    arch,
    dmg,
    frontline: FRONTLINE_ARCH.has(arch) || (c.tags ?? []).includes('Tank'),
    img: version ? `${DDRAGON}/cdn/${version}/img/champion/${c.id}.png` : null,
    splash: version ? `${DDRAGON}/cdn/img/champion/splash/${c.id}_0.jpg` : null,
  };
}

/** Offline mode: champions from our role table, without images. */
function offlineChampions(): RawChampion[] {
  return Object.keys(POSITIONS).map((id, i) => ({
    id,
    key: String(i),
    name: id.replace(/([a-z])([A-Z])/g, '$1 $2'),
    title: 'the Offline Kitty',
    blurb: '',
    tags: ['Fighter'],
    partype: 'Mana',
    info: { attack: 5, defense: 5, magic: 5, difficulty: 5 },
  }));
}

/** Keeps Summoner's Rift items that can be bought (plus upgraded support items). */
function buildItems(raw: Record<string, RawItem>, version: string | null) {
  const byName: Record<string, Item> = {};
  for (const [id, it] of Object.entries(raw)) {
    if (!it.maps?.['11']) continue;
    if (it.gold && !it.gold.purchasable && !(it.from ?? []).includes('3867')) continue;
    if ((it.tags ?? []).includes('Trinket') && it.gold.total === 0) continue;
    if (Number(id) > 100000) continue; // Arena and other mode variants
    const item: Item = { ...it, id, img: `${DDRAGON}/cdn/${version}/img/item/${id}.png` };
    // a few items exist twice: keep the lowest id
    if (!byName[it.name] || Number(id) < Number(byName[it.name].id)) byName[it.name] = item;
  }
  const items = Object.values(byName).sort((a, b) => a.name.localeCompare(b.name));
  return { items, byName, byId: Object.fromEntries(items.map((x) => [x.id, x])) };
}

function buildRunes(trees: RuneTree[]): Record<string, Rune> {
  const byName: Record<string, Rune> = {};
  for (const tree of trees) {
    byName[tree.name] = {
      id: tree.id,
      key: tree.key,
      name: tree.name,
      icon: tree.icon,
      img: `${DDRAGON}/cdn/img/${tree.icon}`,
      tree: tree.name,
    };
    for (const slot of tree.slots)
      for (const rune of slot.runes)
        byName[rune.name] = { ...rune, img: `${DDRAGON}/cdn/img/${rune.icon}`, tree: tree.name };
  }
  return byName;
}

/** Loads the current patch's game data. Never throws: falls back to offline mode. */
export async function loadGameData(): Promise<GameData> {
  let version: string | null = null;
  let rawChampions: RawChampion[];
  let rawItems: Record<string, RawItem> = {};
  let runeTrees: RuneTree[] = [];
  let offline = false;
  try {
    const versions = await fetchJSON<string[]>(`${DDRAGON}/api/versions.json`);
    version = versions[0];
    const base = `${DDRAGON}/cdn/${version}/data/en_US`;
    const [c, i, r] = await Promise.all([
      fetchJSON<{ data: Record<string, RawChampion> }>(`${base}/champion.json`),
      fetchJSON<{ data: Record<string, RawItem> }>(`${base}/item.json`),
      fetchJSON<RuneTree[]>(`${base}/runesReforged.json`),
    ]);
    rawChampions = Object.values(c.data);
    rawItems = i.data;
    runeTrees = r;
  } catch (e) {
    console.warn('Data Dragon unreachable – offline kitty mode', e);
    rawChampions = offlineChampions();
    offline = true;
  }
  const champions = rawChampions.map((c) => toChampion(c, version)).sort((a, b) => a.name.localeCompare(b.name));
  const items = buildItems(rawItems, version);
  return {
    version,
    offline,
    champions,
    byId: Object.fromEntries(champions.map((c) => [c.id, c])),
    items: items.items,
    itemById: items.byId,
    itemByName: items.byName,
    runeByName: buildRunes(runeTrees),
    runeTrees,
  };
}

export async function loadChampionDetail(version: string | null, id: string): Promise<ChampionDetail | null> {
  if (!version) return null;
  const d = await fetchJSON<{ data: Record<string, ChampionDetail> }>(
    `${DDRAGON}/cdn/${version}/data/en_US/champion/${id}.json`,
  );
  return d.data[id] ?? null;
}

export const spellImg = (version: string | null, id: string) =>
  version ? `${DDRAGON}/cdn/${version}/img/spell/${id}.png` : null;
export const abilityImg = (version: string | null, group: 'spell' | 'passive', file: string) =>
  `${DDRAGON}/cdn/${version}/img/${group}/${file}`;
export const profileIconImg = (version: string | null, iconId: number) =>
  `${DDRAGON}/cdn/${version}/img/profileicon/${iconId}.png`;
export const YUUMI_SPLASH = `${DDRAGON}/cdn/img/champion/splash/Yuumi_0.jpg`;
