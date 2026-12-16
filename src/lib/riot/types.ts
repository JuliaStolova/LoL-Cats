/**
 * The parts of Riot's API responses that LoL Cats reads.
 * Full reference: https://developer.riotgames.com/apis#match-v5
 *
 * These types are shared by the server (crawler, proxy) and the browser (match history).
 * Only fields we actually use are listed; Riot sends many more.
 */
import type { RiotPosition } from '@/lib/game-data/types';

export interface RiotAccount {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface Summoner {
  profileIconId: number;
  summonerLevel: number;
}

export interface LeagueEntry {
  queueType: 'RANKED_SOLO_5x5' | 'RANKED_FLEX_SR' | string;
  tier: string; // IRON … CHALLENGER
  rank: string; // I … IV
  leaguePoints: number;
  wins: number;
  losses: number;
  puuid?: string;
}

/** Response of our own /api/riot?op=profile */
export interface Profile {
  account: RiotAccount;
  summoner: Summoner | null;
  ranks: LeagueEntry[];
  matchIds: string[];
  /** Set by the demo profile generator, never by the real API. */
  demo?: boolean;
}

/** Riot's "challenges" block: dozens of extra per-game stats. Only the ones we read are typed. */
export interface Challenges {
  killParticipation?: number;
  teamDamagePercentage?: number;
  laneMinionsFirst10Minutes?: number;
  jungleCsBefore10Minutes?: number;
  controlWardsPlaced?: number;
  soloKills?: number;
  turretPlatesTaken?: number;
  epicMonsterSteals?: number;
  laningPhaseGoldExpAdvantage?: number;
  takedownsFirstXMinutes?: number;
  enemyJungleMonsterKills?: number;
  dragonTakedowns?: number;
  baronTakedowns?: number;
  riftHeraldTakedowns?: number;
  initialCrabCount?: number;
  maxCsAdvantageOnLaneOpponent?: number;
  killsOnOtherLanesEarlyJungleAsLaner?: number;
  effectiveHealAndShielding?: number;
  enemyChampionImmobilizations?: number;
  damageTakenOnTeamPercentage?: number;
  legendaryItemUsed?: number[];
}

export interface Participant {
  puuid: string;
  participantId: number;
  teamId: 100 | 200;
  /** Empty string in modes without lanes (ARAM…). */
  teamPosition: RiotPosition | '';
  championId: number;
  championName: string;
  riotIdGameName?: string;
  riotIdTagline?: string;
  champLevel: number;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  largestMultiKill: number;
  firstBloodKill: boolean;
  firstBloodAssist: boolean;
  goldEarned: number;
  goldSpent: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  totalDamageDealtToChampions: number;
  damageDealtToBuildings: number;
  visionScore: number;
  detectorWardsPlaced: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  /** Trinket slot. */
  item6: number;
  /**
   * Season 2026 role quests: a 7th, role-bound item slot. For bot laners this is where their
   * BOOTS end up (they don't use an item0–item5 slot any more). Other roles get their quest
   * reward here (e.g. 1221 "Top Lane Quest Reward"). See docs/data-sources.md.
   */
  roleBoundItem?: number;
  summoner1Id: number;
  summoner2Id: number;
  perks?: {
    statPerks: { offense: number; flex: number; defense: number };
    styles: { description: 'primaryStyle' | 'subStyle' | string; style: number; selections: { perk: number }[] }[];
  };
  challenges?: Challenges;
}

export interface TeamObjective {
  first: boolean;
  kills: number;
}

export interface Team {
  teamId: 100 | 200;
  win: boolean;
  objectives: Record<string, TeamObjective | undefined>;
}

export interface Match {
  metadata: { matchId: string; participants: string[] };
  info: {
    gameCreation: number;
    gameEndTimestamp?: number;
    /** Seconds. */
    gameDuration: number;
    /** e.g. "16.24.712.1234" — the first two numbers are the patch. */
    gameVersion: string;
    queueId: number;
    participants: Participant[];
    teams: Team[];
  };
}

export interface TimelineEvent {
  type: string;
  timestamp: number;
  participantId?: number;
  killerId?: number;
  victimId?: number;
  teamId?: number;
  killerTeamId?: number;
  monsterType?: string;
  monsterSubType?: string;
  buildingType?: string;
  assistingParticipantIds?: number[];
  position?: { x: number; y: number };
  bounty?: number;
  shutdownBounty?: number;
  itemId?: number;
  beforeId?: number;
  afterId?: number;
  skillSlot?: number;
  levelUpType?: string;
}

export interface ParticipantFrame {
  totalGold: number;
  currentGold: number;
  xp: number;
  level: number;
  minionsKilled: number;
  jungleMinionsKilled: number;
  position?: { x: number; y: number };
}

export interface Timeline {
  metadata: { matchId: string };
  info: {
    frameInterval: number;
    participants: { participantId: number; puuid: string }[];
    frames: { timestamp: number; participantFrames: Record<string, ParticipantFrame>; events: TimelineEvent[] }[];
  };
}

/** Error body returned by /api/riot. */
export interface RiotProxyError {
  error: 'no-key' | 'bad-platform' | 'bad-riot-id' | 'bad-match-id' | 'bad-op' | 'riot';
  status?: number;
  message?: string;
  retryAfter?: string | null;
}
