/**
 * Turns one player's game into a small "record": items, boots, runes, spells, skills and a few
 * per-minute numbers. Records are folded into totals right away and never stored one by one.
 */
import type { RiotPosition } from '../../lib/game-data/types';
import { isRiotPosition } from '../../lib/game-data/roles';
import type { Match, Timeline } from '../../lib/riot/types';
import { hash36 } from './util';
import type { ItemFacts } from './items';

/** Per-game numbers used for the rank averages (see analytics docs). */
export interface RecordStats {
  csm: number;
  cs10: number | null;
  gpm: number;
  dmgm: number;
  share: number;
  kp: number;
  kda: number;
  deaths: number;
  vism: number;
  cw: number;
}

export interface GameRecord {
  /** Game start (ms). */
  t: number;
  /** Patch, e.g. "16.24". */
  v: string;
  /** 1 = win, 0 = loss. */
  w: 0 | 1;
  /** Hashed player id (we never store the real one). */
  pid: string;
  /** Champion key (number). */
  c: number;
  r: RiotPosition;
  /** Finished items in purchase order (max 6). */
  it: number[];
  /** Boots item id, 0 = no boots. */
  bo: number;
  /** [primary tree, 4 perks, secondary tree, 2 perks, 3 shards] */
  ru: number[] | null;
  /** Summoner spell ids, sorted. */
  sp: number[];
  /** Starting items (only when the timeline was read). */
  st?: number[];
  /** Skill level-up order like "QWEQQR…" (only when the timeline was read). */
  sk?: string;
  /** 1 when this is the seed player ("best players" filter). */
  best?: 0 | 1;
  x: RecordStats;
}

const SKILL_KEYS = 'QWER';
/** Trinkets are not "starting items". */
const TRINKETS = new Set([3340, 3363, 3364]);

export function makeRecord(
  match: Match,
  puuid: string,
  items: ItemFacts,
  timeline: Timeline | null,
): GameRecord | null {
  const info = match.info;
  const p = info.participants.find((x) => x.puuid === puuid);
  if (!p || !isRiotPosition(p.teamPosition) || info.gameDuration < 600) return null; // no role, or a remake

  const slots = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5];
  const finals = slots.filter((id) => items.finished.has(id));
  // Riot's legendaryItemUsed list is in purchase order; final inventory fills in anything missing.
  const legend = (p.challenges?.legendaryItemUsed ?? []).filter((id) => items.finished.has(id));
  const order = [...legend, ...finals.filter((id) => !legend.includes(id))];

  const styles = p.perks?.styles ?? [];
  const prim = styles.find((s) => s.description === 'primaryStyle') ?? styles[0];
  const sub = styles.find((s) => s.description === 'subStyle') ?? styles[1];
  const shards = p.perks?.statPerks;

  const minutes = info.gameDuration / 60;
  const team = info.participants.filter((x) => x.teamId === p.teamId);
  const teamKills = team.reduce((a, x) => a + x.kills, 0);
  const teamDamage = team.reduce((a, x) => a + x.totalDamageDealtToChampions, 0);
  const c = p.challenges ?? {};

  const rec: GameRecord = {
    t: info.gameCreation,
    v: (info.gameVersion || '').split('.').slice(0, 2).join('.'),
    w: p.win ? 1 : 0,
    pid: hash36(puuid),
    c: p.championId,
    r: p.teamPosition,
    it: order.slice(0, 6),
    // Season 2026 role quests: bot laners' boots live in the role-bound 7th slot, not item0–item5.
    bo: [p.roleBoundItem ?? 0, ...slots, p.item6].find((id) => items.boots.has(id)) ?? 0,
    ru:
      prim && sub && shards
        ? [
            prim.style,
            ...prim.selections.map((s) => s.perk),
            sub.style,
            ...sub.selections.map((s) => s.perk),
            shards.offense,
            shards.flex,
            shards.defense,
          ]
        : null,
    sp: [p.summoner1Id, p.summoner2Id].sort((a, b) => a - b),
    x: {
      csm: (p.totalMinionsKilled + p.neutralMinionsKilled) / minutes,
      cs10: c.laneMinionsFirst10Minutes != null ? c.laneMinionsFirst10Minutes + (c.jungleCsBefore10Minutes ?? 0) : null,
      gpm: p.goldEarned / minutes,
      dmgm: p.totalDamageDealtToChampions / minutes,
      share: c.teamDamagePercentage ?? p.totalDamageDealtToChampions / Math.max(1, teamDamage),
      kp: c.killParticipation ?? (p.kills + p.assists) / Math.max(1, teamKills),
      kda: Math.min(20, (p.kills + p.assists) / Math.max(1, p.deaths)),
      deaths: p.deaths,
      vism: p.visionScore / minutes,
      cw: c.controlWardsPlaced ?? p.detectorWardsPlaced ?? 0,
    },
  };

  if (timeline) {
    const pid = timeline.info.participants.find((x) => x.puuid === puuid)?.participantId;
    const events = timeline.info.frames.flatMap((f) => f.events ?? []).filter((e) => e.participantId === pid);
    const start: number[] = [];
    for (const e of events) {
      if (e.timestamp >= 90_000) break; // first 90 seconds = starting items
      if (e.type === 'ITEM_PURCHASED' && e.itemId) start.push(e.itemId);
      const undo = e.type === 'ITEM_UNDO' ? e.beforeId : e.type === 'ITEM_SOLD' ? e.itemId : undefined;
      if (undo != null) {
        const i = start.lastIndexOf(undo);
        if (i >= 0) start.splice(i, 1);
      }
    }
    rec.st = start.filter((id) => !TRINKETS.has(id)).sort((a, b) => a - b);
    rec.sk = events
      .filter((e) => e.type === 'SKILL_LEVEL_UP' && e.levelUpType !== 'EVOLVE')
      .map((e) => SKILL_KEYS[(e.skillSlot ?? 0) - 1] ?? '')
      .join('')
      .slice(0, 18);
  }
  return rec;
}
