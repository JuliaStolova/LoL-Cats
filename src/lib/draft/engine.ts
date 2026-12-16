/**
 * Draft Lab maths: team-composition scoring, win chance, pick suggestions, Bravery and the team shuffler.
 *
 * This is a fun heuristic model, NOT live statistics: it looks at damage mix, frontline, engage,
 * peel, curated counters and synergies. Every function is pure (no React), so it is easy to test.
 */
import { COUNTERS, SYNERGY, TRAITS } from '@/lib/game-data/champion-knowledge';
import { RUNES } from '@/lib/game-data/fallback-builds';
import { ROLE_IDS, roleInfo } from '@/lib/game-data/roles';
import type { Champion, GameData, Item, Role } from '@/lib/game-data/types';
import { pick, shuffle } from '@/lib/utils';

export type Side = 'blue' | 'red';
/** Five champion ids (or null) per side, in role order, plus five bans each. */
export interface Draft {
  blue: (string | null)[];
  red: (string | null)[];
  bans: { blue: (string | null)[]; red: (string | null)[] };
}
export const emptyDraft = (): Draft => ({
  blue: [null, null, null, null, null],
  red: [null, null, null, null, null],
  bans: { blue: [null, null, null, null, null], red: [null, null, null, null, null] },
});
const clone = (d: Draft): Draft => JSON.parse(JSON.stringify(d));
type Slot = Champion | null | undefined;

// ---------------- synergies & counters ----------------
interface SynergyLink {
  id: string;
  s: number;
  why: string;
}
let synergyIndex: Record<string, SynergyLink[]> | null = null;
function synergies(): Record<string, SynergyLink[]> {
  if (synergyIndex) return synergyIndex;
  const m: Record<string, SynergyLink[]> = {};
  for (const [a, b, s, why] of SYNERGY) {
    (m[a] ||= []).push({ id: b, s, why });
    (m[b] ||= []).push({ id: a, s, why });
  }
  return (synergyIndex = m);
}
export const synergiesOf = (id: string) => synergies()[id] ?? [];

/** Champions that `id` is good against (inverse of COUNTERS). */
export const goodAgainst = (id: string) =>
  Object.entries(COUNTERS)
    .filter(([, list]) => list.includes(id))
    .map(([k]) => k);

/** Synergy between two champions: curated pairs first, then simple trait rules. */
export function pairSynergy(a: Champion, b: Champion): { s: number; why: string; curated?: boolean } | null {
  const cur = synergies()[a.id]?.find((x) => x.id === b.id);
  if (cur) return { s: cur.s, why: cur.why, curated: true };
  let s = 0;
  let why = '';
  const one = (x: Champion, y: Champion) => {
    if ((x.id === 'Yasuo' || x.id === 'Yone') && TRAITS.knockup.has(y.id)) {
      s = Math.max(s, 6);
      why = `${y.name} knockups feed ${x.name}'s ult`;
    }
    if (TRAITS.engage.has(x.id) && TRAITS.followup.has(y.id) && s < 4) {
      s = 4;
      why = `${x.name} engages, ${y.name} follows up`;
    }
    if (TRAITS.peel.has(x.id) && TRAITS.hypercarry.has(y.id) && s < 4) {
      s = 4;
      why = `${x.name} peels for hypercarry ${y.name}`;
    }
    if (TRAITS.poke.has(x.id) && TRAITS.poke.has(y.id) && s < 2) {
      s = 2;
      why = 'Double poke siege';
    }
  };
  one(a, b);
  one(b, a);
  return s ? { s, why } : null;
}

/** How much champion `a` is favoured against `b` (positive = a wins). */
export function matchup(a: Champion, b: Champion, sameLane: boolean) {
  let s = 0;
  const why: string[] = [];
  if ((COUNTERS[b.id] ?? []).includes(a.id)) {
    s += 6;
    why.push(`${a.name} counters ${b.name}`);
  }
  if ((COUNTERS[a.id] ?? []).includes(b.id)) {
    s -= 6;
    why.push(`${b.name} counters ${a.name}`);
  }
  const ta = a.tags ?? [];
  const tb = b.tags ?? [];
  const h = (x: string[], y: string[]) =>
    (x[0] === 'Assassin' && ['Mage', 'Marksman'].includes(y[0]) ? 1.5 : 0) +
    (x[0] === 'Tank' && y[0] === 'Assassin' ? 1.5 : 0) +
    (x[0] === 'Fighter' && y[0] === 'Tank' ? 1 : 0) +
    (x[0] === 'Marksman' && y[0] === 'Tank' ? 1 : 0) +
    (x[0] === 'Mage' && y[0] === 'Fighter' ? 0.5 : 0);
  s += (h(ta, tb) - h(tb, ta)) * (sameLane ? 1 : 0.4);
  if (sameLane) {
    const rangedA = (a.stats?.attackrange ?? 175) > 300;
    const rangedB = (b.stats?.attackrange ?? 175) > 300;
    if ((a.roles[0] === 'top' || a.roles[0] === 'mid') && rangedA !== rangedB) s += rangedA ? 1 : -1;
    if (TRAITS.early.has(a.id) && !TRAITS.early.has(b.id)) s += 1;
    if (TRAITS.early.has(b.id) && !TRAITS.early.has(a.id)) s -= 1;
  }
  return { s, why };
}

// ---------------- team composition ----------------
export interface CompNote {
  t: string;
  bad?: boolean;
}
export interface CompStats {
  ap: number;
  ad: number;
  front: number;
  engage: number;
  peel: number;
  poke: number;
  carry: number;
  /** strength in early / mid / late game */
  curve: [number, number, number];
  n: number;
}
export interface CompResult {
  score: number;
  notes: CompNote[];
  stats: Partial<CompStats>;
  synergies: { a: Champion; b: Champion; s: number; why: string }[];
}

/** Composition score of one team (0 when empty). */
export function compScore(team: Slot[]): CompResult {
  const champs = team.filter((c): c is Champion => !!c);
  const out: CompResult = { score: 0, notes: [], stats: {}, synergies: [] };
  if (!champs.length) return out;
  const dealers = champs.filter((c) => !['tank', 'engagesupport', 'enchanter'].includes(c.arch));
  const ap = champs.filter((c) => c.dmg === 'AP').length;
  const front = champs.filter((c) => c.frontline).length;
  const engage = champs.filter((c) => TRAITS.engage.has(c.id)).length;
  const peel = champs.filter((c) => TRAITS.peel.has(c.id)).length;
  const poke = champs.filter((c) => TRAITS.poke.has(c.id)).length;
  const carry = champs.filter((c) => TRAITS.hypercarry.has(c.id)).length;
  const curve: [number, number, number] = [0, 0, 0];
  for (const c of champs) {
    const v = TRAITS.early.has(c.id) ? [3, 2, 1] : TRAITS.late.has(c.id) ? [1, 2, 3.2] : [2, 2.2, 2];
    v.forEach((x, i) => (curve[i] += x));
  }
  out.stats = { ap, ad: champs.length - ap, front, engage, peel, poke, carry, curve, n: champs.length };
  let s = 0;
  if (champs.length >= 3) {
    const apDealers = dealers.filter((c) => c.dmg === 'AP').length;
    const adDealers = dealers.length - apDealers;
    if (dealers.length >= 3 && (apDealers === 0 || adDealers === 0)) {
      s -= 7;
      out.notes.push({ bad: true, t: `All ${apDealers ? 'magic' : 'physical'} damage — enemies stack one resist` });
    } else if (apDealers && adDealers) {
      s += 3;
      out.notes.push({ t: 'Mixed physical & magic damage' });
    }
    if (front === 0) {
      s -= 7;
      out.notes.push({ bad: true, t: 'No frontline — who stands in front?' });
    } else if (front >= 2) {
      s += 4;
      out.notes.push({ t: `${front} frontliners to soak damage` });
    }
    if (engage === 0) {
      s -= 5;
      out.notes.push({ bad: true, t: 'No reliable engage' });
    } else {
      s += Math.min(engage, 3) * 1.5;
      out.notes.push({ t: `${engage} engage tool${engage > 1 ? 's' : ''}` });
    }
    if (carry >= 1 && peel >= 1) {
      s += 3;
      out.notes.push({ t: 'Peel protects your hypercarry' });
    }
    if (carry >= 2 && peel === 0) {
      s -= 3;
      out.notes.push({ bad: true, t: 'Multiple carries, zero peel' });
    }
    if (poke >= 3) {
      s += 2;
      out.notes.push({ t: 'Strong poke / siege' });
    }
  }
  for (let i = 0; i < champs.length; i++)
    for (let j = i + 1; j < champs.length; j++) {
      const p = pairSynergy(champs[i], champs[j]);
      if (p) {
        out.synergies.push({ a: champs[i], b: champs[j], s: p.s, why: p.why });
        s += p.s * 0.6;
      }
    }
  out.synergies.sort((a, b) => b.s - a.s);
  out.score = s;
  return out;
}

export interface LaneMatchup {
  role: Role;
  a: Champion;
  e: Champion;
  s: number;
  why: string[];
}
export interface DraftAnalysis {
  blue: CompResult;
  red: CompResult;
  matchups: LaneMatchup[];
  globalNotes: { a: Champion; e: Champion; s: number; why: string[] }[];
  /** Blue side's estimated win chance, 0.2–0.8. */
  winBlue: number;
  diff: number;
}

/** Full draft analysis. `blue` / `red` = five champions (or null) in role order. */
export function analyze(blue: Slot[], red: Slot[]): DraftAnalysis {
  const b = compScore(blue);
  const r = compScore(red);
  const matchups: LaneMatchup[] = [];
  let mu = 0;
  ROLE_IDS.forEach((role, i) => {
    const a = blue[i];
    const e = red[i];
    if (a && e) {
      const m = matchup(a, e, true);
      mu += m.s;
      matchups.push({ role, a, e, s: m.s, why: m.why });
    }
  });
  const globalNotes: DraftAnalysis['globalNotes'] = [];
  blue.forEach((a, i) => {
    if (!a) return;
    red.forEach((e, j) => {
      if (!e || i === j) return;
      const m = matchup(a, e, false);
      if (Math.abs(m.s) >= 5) globalNotes.push({ a, e, s: m.s, why: m.why });
      mu += m.s * 0.35;
    });
  });
  const diff = b.score - r.score + mu;
  const picks = blue.filter(Boolean).length + red.filter(Boolean).length;
  let p = 1 / (1 + Math.exp(-diff / 16));
  p = 0.5 + (p - 0.5) * Math.min(1, picks / 6); // more confident as the draft fills up
  p = Math.max(0.2, Math.min(0.8, p));
  return { blue: b, red: r, matchups, globalNotes: globalNotes.slice(0, 6), winBlue: p, diff };
}

// ---------------- suggestions ----------------
export interface Reason {
  t: string;
  good?: boolean;
  bad?: boolean;
}
export interface Suggestion {
  c: Champion;
  s: number;
  reasons: Reason[];
}

/** Best champions for one slot of one side. */
export function suggest(
  data: GameData,
  draft: Draft,
  side: Side,
  roleIdx: number,
  limit = 10,
  opts: { anyRole?: boolean; jitter?: boolean } = {},
): Suggestion[] {
  const role = ROLE_IDS[roleIdx];
  const allies = draft[side].map((id) => (id ? data.byId[id] : null));
  const enemies = draft[side === 'blue' ? 'red' : 'blue'].map((id) => (id ? data.byId[id] : null));
  const taken = new Set([...draft.blue, ...draft.red, ...draft.bans.blue, ...draft.bans.red].filter(Boolean));
  const pool = data.champions.filter((c) => !taken.has(c.id) && (opts.anyRole || c.roles.includes(role)));
  const baseAllies = allies.slice();
  baseAllies[roleIdx] = null;
  const base = compScore(baseAllies).score;
  const team = baseAllies.filter((c): c is Champion => !!c);
  return pool
    .map((c) => {
      const reasons: Reason[] = [];
      let s = c.roles[0] === role ? 4 : c.roles.includes(role) ? 1.5 : -3;
      if (c.roles[0] === role) reasons.push({ t: `Main ${roleInfo(role).label}` });
      const withC = baseAllies.slice();
      withC[roleIdx] = c;
      s += (compScore(withC).score - base) * 0.8;
      for (const a of team) {
        const p = pairSynergy(c, a);
        if (p && p.s >= 4) reasons.push({ t: `Synergy with ${a.name}`, good: true });
      }
      enemies.forEach((e, j) => {
        if (!e) return;
        const m = matchup(c, e, j === roleIdx);
        s += m.s * (j === roleIdx ? 1 : 0.4);
        if (m.s >= 4) reasons.push({ t: `Strong vs ${e.name}`, good: true });
        if (m.s <= -4) reasons.push({ t: `Weak vs ${e.name}`, bad: true });
      });
      const ap = team.filter((x) => x.dmg === 'AP').length;
      const ad = team.length - ap;
      if (team.length >= 2 && ap === 0 && c.dmg === 'AP' && !['tank', 'enchanter', 'engagesupport'].includes(c.arch))
        reasons.push({ t: 'Adds magic damage', good: true });
      if (team.length >= 2 && ad === 0 && c.dmg === 'AD') reasons.push({ t: 'Adds physical damage', good: true });
      if (!team.some((x) => x.frontline) && c.frontline && team.length >= 2)
        reasons.push({ t: 'Adds frontline', good: true });
      if (!team.some((x) => TRAITS.engage.has(x.id)) && TRAITS.engage.has(c.id) && team.length >= 2)
        reasons.push({ t: 'Adds engage', good: true });
      if (opts.jitter !== false) s += Math.random() * 0.6; // tiny jitter so ties don't look robotic
      return { c, s, reasons: reasons.slice(0, 4) };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, limit);
}

/** Fills one side around an anchor champion, countering the enemy side. */
export function buildAround(data: GameData, draft: Draft, side: Side, anchorId: string): Draft {
  const anchor = data.byId[anchorId];
  const d = clone(draft);
  d[side] = [null, null, null, null, null];
  d[side][ROLE_IDS.indexOf(anchor.roles[0])] = anchorId;
  ROLE_IDS.forEach((_, i) => {
    if (d[side][i]) return;
    const best = suggest(data, d, side, i, 3)[0];
    if (best) d[side][i] = best.c.id;
  });
  return d;
}

/** Bravery: random champions that fit each role. */
export function bravery(data: GameData, draft: Draft, sides: Side[] = ['blue', 'red']): Draft {
  const d = clone(draft);
  const taken = new Set([...d.bans.blue, ...d.bans.red].filter((x): x is string => !!x));
  for (const s of sides) d[s] = [null, null, null, null, null];
  for (const s of ['blue', 'red'] as const) d[s].forEach((id) => id && taken.add(id));
  for (const s of sides)
    ROLE_IDS.forEach((role, i) => {
      const pool = data.champions.filter((c) => c.roles.includes(role) && !taken.has(c.id));
      if (!pool.length) return;
      const c = pick(pool);
      d[s][i] = c.id;
      taken.add(c.id);
    });
  return d;
}

export interface BraveryBuild {
  boots: Item;
  items: Item[];
  keystone: string;
}
/** A random (silly) build for Bravery mode. */
export function braveryBuild(data: GameData): BraveryBuild {
  const legendary = data.items.filter(
    (i) =>
      i.gold?.total >= 2200 &&
      !(i.tags ?? []).includes('Boots') &&
      !(i.into ?? []).length &&
      i.gold.purchasable &&
      i.inStore !== false &&
      !i.requiredChampion &&
      !i.requiredAlly &&
      !i.hideFromAll &&
      (i.depth ?? 1) >= 2,
  );
  const boots = data.items.filter((i) => (i.tags ?? []).includes('Boots') && i.gold?.total > 300 && i.gold.purchasable);
  return { boots: pick(boots), items: shuffle(legendary).slice(0, 5), keystone: pick(Object.values(RUNES)).keystone };
}

// ---------------- team shuffler ----------------
export interface ShufflePlayer {
  name: string;
  role: Role | 'fill';
  team: Side | '';
}
export interface ShuffledPlayer {
  name: string;
  role: Role;
  champ: string | null;
}
export type ShuffleResult = Record<Side, (ShuffledPlayer | null)[]>;

export function shuffleTeams(
  data: GameData,
  players: ShufflePlayer[],
  { lockTeams, lockRoles, champs }: { lockTeams: boolean; lockRoles: boolean; champs: boolean },
): ShuffleResult {
  const ps = players.filter((p) => p.name.trim());
  const teams: Record<Side, ShufflePlayer[]> = { blue: [], red: [] };
  let free: ShufflePlayer[] = [];
  // 1. teams
  if (lockTeams) {
    for (const p of ps) {
      if ((p.team === 'blue' || p.team === 'red') && teams[p.team].length < 5) teams[p.team].push(p);
      else free.push(p);
    }
  } else free.push(...ps);
  if (lockRoles && !lockTeams) {
    // spread players with the same role over both teams so both get their role
    const byRole: Record<string, ShufflePlayer[]> = {};
    for (const p of shuffle(free)) (byRole[p.role] ||= []).push(p);
    const rest: ShufflePlayer[] = [];
    for (const [role, list] of Object.entries(byRole)) {
      if (role === 'fill') {
        rest.push(...list);
        continue;
      }
      list.forEach((p, i) => {
        const t: Side = i % 2 === 0 ? 'blue' : 'red';
        if (i < 2 && teams[t].length < 5) teams[t].push(p);
        else rest.push(p);
      });
    }
    free = rest;
  }
  for (const p of shuffle(free)) {
    const t: Side =
      teams.blue.length < teams.red.length
        ? 'blue'
        : teams.red.length < teams.blue.length
          ? 'red'
          : pick(['blue', 'red'] as const);
    (teams[t].length < 5 ? teams[t] : teams[t === 'blue' ? 'red' : 'blue']).push(p);
  }
  // 2. roles inside each team
  const used = new Set<string>();
  const result = {} as ShuffleResult;
  for (const t of ['blue', 'red'] as const) {
    const slots: (ShufflePlayer | null)[] = [null, null, null, null, null];
    const rest: ShufflePlayer[] = [];
    for (const p of shuffle(teams[t])) {
      const idx = ROLE_IDS.indexOf(p.role as Role);
      if (lockRoles && idx >= 0 && !slots[idx]) slots[idx] = p;
      else rest.push(p);
    }
    for (const p of rest) {
      const i = slots.findIndex((x) => !x);
      if (i >= 0) slots[i] = p;
    }
    result[t] = slots.map((p, i) => {
      if (!p) return null;
      let champ: string | null = null;
      if (champs) {
        const pool = data.champions.filter((c) => c.roles.includes(ROLE_IDS[i]) && !used.has(c.id));
        if (pool.length) {
          champ = pick(pool).id;
          used.add(champ);
        }
      }
      return { name: p.name, role: ROLE_IDS[i], champ };
    });
  }
  return result;
}
