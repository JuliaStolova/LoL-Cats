/**
 * Small builders for fake Riot data, so each test only spells out the fields it cares about.
 */
import type { GameData } from '@/lib/game-data/types';
import type { Benchmark } from '@/lib/match-analysis/benchmarks';
import type { Match, Participant } from '@/lib/riot/types';
import type { RoleBenchmark } from '@/lib/stats/types';

const POSITIONS = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const;

/** An "average" player. Override what the test is about. */
export function participant(over: Partial<Participant> = {}): Participant {
  return {
    puuid: 'p' + (over.participantId ?? 1),
    participantId: 1,
    teamId: 100,
    teamPosition: 'MIDDLE',
    championId: 1,
    championName: 'Annie',
    champLevel: 15,
    win: true,
    // 4 kills + 6 assists out of 20 team kills = exactly 50% kill participation
    kills: 4,
    deaths: 4,
    assists: 6,
    largestMultiKill: 1,
    firstBloodKill: false,
    firstBloodAssist: false,
    goldEarned: 12000,
    goldSpent: 11500,
    totalMinionsKilled: 180,
    neutralMinionsKilled: 0,
    totalDamageDealtToChampions: 20000,
    damageDealtToBuildings: 2000,
    visionScore: 25,
    detectorWardsPlaced: 2,
    item0: 0,
    item1: 0,
    item2: 0,
    item3: 0,
    item4: 0,
    item5: 0,
    item6: 3340,
    summoner1Id: 4,
    summoner2Id: 14,
    ...over,
  };
}

/** A 10-player, 30-minute ranked game where all players are identical unless overridden. */
export function match(overrides: Record<number, Partial<Participant>> = {}, info: Partial<Match['info']> = {}): Match {
  const participants = Array.from({ length: 10 }, (_, i) =>
    participant({
      participantId: i + 1,
      puuid: 'p' + (i + 1),
      teamId: i < 5 ? 100 : 200,
      teamPosition: POSITIONS[i % 5],
      win: i < 5,
      ...overrides[i + 1],
    }),
  );
  return {
    metadata: { matchId: 'EUW1_1', participants: participants.map((p) => p.puuid) },
    info: {
      gameCreation: 1_700_000_000_000,
      gameDuration: 30 * 60,
      gameVersion: '16.24.1.1',
      queueId: 420,
      participants,
      teams: [
        { teamId: 100, win: true, objectives: {} },
        { teamId: 200, win: false, objectives: {} },
      ],
      ...info,
    },
  };
}

export const emptyGameData = (): GameData => ({
  version: null,
  offline: true,
  champions: [],
  byId: {},
  items: [],
  itemById: {},
  itemByName: {},
  runeByName: {},
  runeTrees: [],
});

export const roleBench = (over: Partial<RoleBenchmark> = {}): RoleBenchmark => ({
  games: 500,
  csm: 6,
  cs10: 60,
  gpm: 400,
  dmgm: 650,
  share: 0.22,
  kp: 0.5,
  kda: 2.5,
  deaths: 5,
  vism: 0.9,
  cw: 2,
  ...over,
});

export const bench = (over: Partial<RoleBenchmark> = {}): Benchmark => ({
  values: roleBench(over),
  scope: 'group',
  group: 'GOLD_PLAT',
  games: 500,
});
