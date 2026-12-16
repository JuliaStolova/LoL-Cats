/**
 * Counters, good matchups, synergies and the fallback build for one champion (Wiki page).
 * Curated lists come first ("kitty-verified"); the rest is filled by the draft engine's heuristics.
 */
import { goodAgainst, matchup, pairSynergy, synergiesOf } from '@/lib/draft/engine';
import { COUNTERS, TRAITS } from '@/lib/game-data/champion-knowledge';
import { BUILDS, JUNGLE_PET_BY_ARCH, SUPPORT_ITEM_BY_ARCH } from '@/lib/game-data/fallback-builds';
import type { Champion, GameData, Role } from '@/lib/game-data/types';
import { hash } from '@/lib/utils';

export interface RelatedChampion {
  c: Champion;
  /** Curated by hand rather than computed. */
  curated?: boolean;
  why?: string;
  s?: number;
}

/** Tiny stable tie-breaker so equal scores don't flicker between renders. */
const tie = (a: string, b: string) => (hash(a + b) % 1000) / 10000;

export function countersOf(data: GameData, c: Champion): RelatedChampion[] {
  const curated = (COUNTERS[c.id] ?? []).map((id) => data.byId[id]).filter(Boolean);
  const heuristic = data.champions
    .filter((e) => e.id !== c.id && e.roles[0] === c.roles[0] && !curated.includes(e))
    .map((e) => ({ e, s: matchup(e, c, true).s + tie(e.id, c.id) }))
    .filter((x) => x.s > 0.5)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e);
  return [...curated.map((e) => ({ c: e, curated: true })), ...heuristic.map((e) => ({ c: e }))].slice(0, 6);
}

export function goodVs(data: GameData, c: Champion): RelatedChampion[] {
  const curated = goodAgainst(c.id)
    .map((id) => data.byId[id])
    .filter(Boolean);
  const heuristic = data.champions
    .filter((e) => e.id !== c.id && e.roles[0] === c.roles[0] && !curated.includes(e))
    .map((e) => ({ e, s: matchup(c, e, true).s + tie(c.id, e.id) }))
    .filter((x) => x.s > 0.05)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.e);
  return [...curated.map((e) => ({ c: e, curated: true })), ...heuristic.map((e) => ({ c: e }))].slice(0, 6);
}

export function synergyList(data: GameData, c: Champion): RelatedChampion[] {
  const curated = synergiesOf(c.id)
    .map((x) => ({ c: data.byId[x.id], why: x.why, s: x.s + 5 }))
    .filter((x) => x.c);
  const ids = new Set(curated.map((x) => x.c.id));
  const heuristic = data.champions
    .filter((e) => e.id !== c.id && !ids.has(e.id) && e.roles[0] !== c.roles[0])
    .map((e) => ({ c: e, ...(pairSynergy(c, e) ?? { s: 0, why: '' }) }))
    .filter((x) => x.s > 0)
    .map((x) => ({ ...x, s: x.s + tie(c.id, x.c.id) * 10 }));
  let all: RelatedChampion[] = [...curated, ...heuristic].sort((a, b) => (b.s ?? 0) - (a.s ?? 0));

  if (all.length < 6) {
    // Complementary fallback: damage dealers love engage & peel, engagers love follow-up damage.
    const have = new Set([c.id, ...all.map((x) => x.c.id)]);
    const want = TRAITS.engage.has(c.id)
      ? (e: Champion) => TRAITS.followup.has(e.id) || TRAITS.hypercarry.has(e.id)
      : c.arch === 'enchanter'
        ? (e: Champion) => TRAITS.hypercarry.has(e.id)
        : (e: Champion) => TRAITS.engage.has(e.id) || TRAITS.peel.has(e.id);
    const why = (e: Champion) =>
      TRAITS.engage.has(e.id)
        ? `${e.name} engages, ${c.name} cashes in`
        : TRAITS.peel.has(e.id)
          ? `${e.name} keeps ${c.name} safe`
          : `${c.name} sets up ${e.name}`;
    const extra = data.champions
      .filter((e) => !have.has(e.id) && e.roles[0] !== c.roles[0] && want(e))
      .sort((a, b) => hash(c.id + a.id) - hash(c.id + b.id))
      .slice(0, 6 - all.length)
      .map((e) => ({ c: e, why: why(e), s: 1 }));
    all = all.concat(extra);
  }
  return all.slice(0, 6);
}

export interface SimpleBuild {
  start: string;
  support: string | null;
  boots: string | null;
  core: string[];
  situational: string[];
}

/** Hand-made build by archetype, used only when there are no win-rate stats and no Riot item set. */
export function buildFor(c: Champion, role: Role = c.roles[0]): SimpleBuild {
  const b = BUILDS[c.arch];
  const start =
    role === 'support'
      ? 'World Atlas'
      : role === 'jungle'
        ? (JUNGLE_PET_BY_ARCH[c.arch] ?? 'Scorchclaw Pup')
        : ['marksman', 'onhit', 'critskirmisher', 'adassassin'].includes(c.arch)
          ? "Doran's Blade"
          : ['mage', 'apburst', 'aponhit', 'battlemage', 'enchanter'].includes(c.arch)
            ? "Doran's Ring"
            : "Doran's Shield";
  const support = role === 'support' ? (b.support ?? SUPPORT_ITEM_BY_ARCH[c.arch] ?? 'Celestial Opposition') : null;
  // Cassiopeia can't buy boots.
  return { start, support, boots: c.id === 'Cassiopeia' ? null : b.boots, core: b.core, situational: b.situational };
}

/**
 * Season 2026 role quests: bot laners' boots sit in a separate 7th "role-bound" slot, so they
 * don't take one of the six normal item slots. Riot's match data reports it as `roleBoundItem`.
 * Sources: Riot patch 26.1 notes, esports.gg role-quest explainer (see docs/data-sources.md).
 */
export const bootsLabel = (role: Role) => (role === 'adc' ? 'Boots · role-quest slot' : 'Boots');
export const BOOTS_SLOT_NOTE =
  "Since the 2026 role quests, bot laners' boots go into the extra role-quest slot (a 7th slot), so all six normal slots stay free for damage items.";
