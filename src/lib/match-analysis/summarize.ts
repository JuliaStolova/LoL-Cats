/**
 * Turns one Riot match into everything the match history shows: per-player 0–100 scores,
 * MVP / ACE, team scores, stats and badges.
 *
 * The score compares each player with the OTHER players of the same game (mainly their lane
 * opponent), not with guessed numbers — see docs/analytics-methodology.md.
 */
import type { IconName } from '@/components/ui/Icon';
import type { Tone } from '@/components/ui/Pill';
import type { Champion, GameData, RiotPosition } from '@/lib/game-data/types';
import { isRiotPosition } from '@/lib/game-data/roles';
import type { Challenges, Match, Participant, TeamObjective } from '@/lib/riot/types';
import type { Benchmark, Benchmarks, MetricKey } from './benchmarks';
import { QUEUES, SR_QUEUES } from './riot-api';

export type ScoredParticipant = Participant & { score: number; mvp?: boolean; ace?: boolean };

/** The player's numbers for one game (same keys as the rank averages). */
export type MatchValues = Record<MetricKey, number | null>;

export interface Badge {
  icon: IconName;
  label: string;
  tone: Tone;
}

export interface MatchSummary {
  id: string;
  raw: Match;
  me: ScoredParticipant;
  team: ScoredParticipant[];
  enemy: ScoredParticipant[];
  /** Lane opponent (same position on the enemy team). */
  opp: ScoredParticipant | null;
  win: boolean;
  champ: Champion | undefined;
  k: number;
  d: number;
  a: number;
  kda: number;
  cs: number;
  csm: number;
  dmgm: number;
  vism: number;
  minutes: number;
  role: RiotPosition | null;
  /** item0–item5, trinket, and the 2026 role-quest slot (boots for bot laners). */
  items: number[];
  roleBoundItem: number;
  queue: string;
  queueId: number;
  when: number;
  score: number;
  teamScore: number;
  enemyScore: number;
  /** Average player of this rank & role, or null while it's still being measured. */
  bench: Benchmark | null;
  remake: boolean;
  objectives: { us: Record<string, TeamObjective | undefined>; them: Record<string, TeamObjective | undefined> };
  /** Summoner's Rift 5v5 game. */
  sr: boolean;
  ch: Challenges;
  v: MatchValues;
  level: number;
  badges: Badge[];
}

const sumOf = (arr: Participant[], f: (p: Participant) => number) => arr.reduce((a, p) => a + f(p), 0);
const csOf = (p: Participant) => p.totalMinionsKilled + p.neutralMinionsKilled;
const kdaOf = (p: Participant) => (p.kills + p.assists) / Math.max(1, p.deaths);

/**
 * 0–100 score for one player.
 *
 * Five parts, each a ratio against a reference from the SAME game:
 *  - KDA vs the lobby average KDA
 *  - kill participation vs 50%
 *  - damage per minute, CS per minute and vision per minute vs the lane opponent
 *    (or the lobby average for that stat when there is no opponent)
 * Ratios are capped so one stat can't carry the score. Supports weigh vision more and CS less.
 * A player exactly as good as their reference in everything scores about 52 (+6 for a win).
 */
export function playerScore(p: Participant, all: Participant[], minutes: number): number {
  const team = all.filter((x) => x.teamId === p.teamId);
  const opp = all.find((x) => x.teamId !== p.teamId && x.teamPosition && x.teamPosition === p.teamPosition);
  const perMin = (f: (x: Participant) => number) => (x: Participant) => f(x) / minutes;
  const ref = (f: (x: Participant) => number) => (opp ? f(opp) : sumOf(all, f) / all.length);
  const ratio = (f: (x: Participant) => number, cap: number) => Math.min(f(p) / Math.max(0.01, ref(f)), cap);

  const sup = p.teamPosition === 'UTILITY';
  const lobbyKda = sumOf(all, kdaOf) / all.length;
  const kp =
    (p.kills + p.assists) /
    Math.max(
      1,
      sumOf(team, (x) => x.kills),
    );
  const parts: [number, number][] = [
    [0.3, Math.min(kdaOf(p) / Math.max(0.5, lobbyKda), 2.2)],
    [0.2, Math.min(kp / 0.5, 2)],
    [
      0.2,
      ratio(
        perMin((x) => x.totalDamageDealtToChampions),
        2,
      ),
    ],
    [sup ? 0.05 : 0.15, ratio(perMin(csOf), 1.8)],
    [
      sup ? 0.25 : 0.15,
      ratio(
        perMin((x) => x.visionScore),
        2,
      ),
    ],
  ];
  const w = parts.reduce((s, x) => s + x[0], 0);
  const avg = parts.reduce((s, [wt, v]) => s + wt * v, 0) / w;
  return Math.max(0, Math.min(100, (avg * 5.2 + (p.win ? 0.6 : 0)) * 10));
}

export function matchValues(p: Participant, team: Participant[], minutes: number): MatchValues {
  const c = p.challenges ?? {};
  return {
    csm: csOf(p) / minutes,
    cs10: c.laneMinionsFirst10Minutes != null ? c.laneMinionsFirst10Minutes + (c.jungleCsBefore10Minutes ?? 0) : null,
    gpm: p.goldEarned / minutes,
    dmgm: p.totalDamageDealtToChampions / minutes,
    share:
      c.teamDamagePercentage ??
      p.totalDamageDealtToChampions /
        Math.max(
          1,
          sumOf(team, (x) => x.totalDamageDealtToChampions),
        ),
    kp:
      c.killParticipation ??
      (p.kills + p.assists) /
        Math.max(
          1,
          sumOf(team, (x) => x.kills),
        ),
    kda: kdaOf(p),
    deaths: p.deaths,
    vism: p.visionScore / minutes,
    cw: c.controlWardsPlaced ?? p.detectorWardsPlaced ?? null,
  };
}

const MULTI = ['', '', 'Double kill', 'Triple kill', 'Quadra kill', 'Penta kill'];

function matchBadges(p: Participant, meS: ScoredParticipant | undefined): Badge[] {
  const c = p.challenges ?? {};
  const out: Badge[] = [];
  if (meS?.mvp) out.push({ icon: 'trophy', label: 'MVP', tone: 'good' });
  else if (meS?.ace) out.push({ icon: 'medal', label: 'ACE', tone: 'good' });
  if (p.largestMultiKill >= 2)
    out.push({
      icon: 'burst',
      label: MULTI[Math.min(5, p.largestMultiKill)],
      tone: p.largestMultiKill >= 4 ? 'good' : 'violet',
    });
  if (p.firstBloodKill) out.push({ icon: 'kill', label: 'First blood', tone: 'violet' });
  if ((c.soloKills ?? 0) >= 2) out.push({ icon: 'swords', label: c.soloKills + ' solo kills', tone: 'violet' });
  if ((c.epicMonsterSteals ?? 0) > 0) out.push({ icon: 'hand', label: 'Stole an objective', tone: 'good' });
  if ((c.turretPlatesTaken ?? 0) >= 3)
    out.push({ icon: 'tower', label: c.turretPlatesTaken + ' turret plates', tone: 'violet' });
  if ((c.laningPhaseGoldExpAdvantage ?? 0) >= 1) out.push({ icon: 'trendUp', label: 'Won lane', tone: 'good' });
  if (p.deaths >= 10) out.push({ icon: 'skull', label: p.deaths + ' deaths', tone: 'bad' });
  return out;
}

/** Turns a match-v5 match into what the UI needs. */
export function summarizeMatch(data: GameData, m: Match, puuid: string, benches: Benchmarks): MatchSummary {
  const info = m.info;
  const minutes = Math.max(1, info.gameDuration / 60);
  const me = info.participants.find((p) => p.puuid === puuid) ?? info.participants[0];
  const withScores = (arr: Participant[]): ScoredParticipant[] =>
    arr.map((p) => ({ ...p, score: playerScore(p, info.participants, minutes) }));
  const T = withScores(info.participants.filter((p) => p.teamId === me.teamId));
  const E = withScores(info.participants.filter((p) => p.teamId !== me.teamId));
  const opp = E.find((p) => p.teamPosition && p.teamPosition === me.teamPosition) ?? null;

  const teamObj = info.teams.find((t) => t.teamId === me.teamId)?.objectives ?? {};
  const enemyObj = info.teams.find((t) => t.teamId !== me.teamId)?.objectives ?? {};
  // share of objectives taken (0–1), averaged over the objective types that happened
  const shares = ['dragon', 'baron', 'tower', 'riftHerald', 'horde'].flatMap((k) => {
    const a = teamObj[k]?.kills ?? 0;
    const b = enemyObj[k]?.kills ?? 0;
    return a + b ? [a / (a + b)] : [];
  });
  const obj = shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : 0.5;
  const avgScore = (arr: ScoredParticipant[]) => arr.reduce((s, p) => s + p.score, 0) / arr.length;
  const teamScore = Math.max(0, Math.min(100, avgScore(T) * 0.75 + obj * 25));
  const enemyScore = Math.max(0, Math.min(100, avgScore(E) * 0.75 + (1 - obj) * 25));

  // MVP = best score on the winning team, ACE = best score on the losing team
  const top = (arr: ScoredParticipant[]) => arr.reduce((a, b) => (b.score > a.score ? b : a), arr[0]);
  if (info.gameDuration >= 300 && T.length && E.length) {
    top(me.win ? T : E).mvp = true;
    top(me.win ? E : T).ace = true;
  }
  const meS = T.find((p) => p.puuid === me.puuid)!;
  const cs = csOf(me);
  const role = isRiotPosition(me.teamPosition) ? me.teamPosition : null;
  return {
    id: m.metadata.matchId,
    raw: m,
    me: meS,
    team: T,
    enemy: E,
    opp,
    win: me.win,
    champ: data.byId[me.championName] ?? data.champions.find((c) => c.key === String(me.championId)),
    k: me.kills,
    d: me.deaths,
    a: me.assists,
    kda: kdaOf(me),
    cs,
    csm: cs / minutes,
    dmgm: me.totalDamageDealtToChampions / minutes,
    vism: me.visionScore / minutes,
    minutes,
    role,
    items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5, me.item6],
    roleBoundItem: me.roleBoundItem ?? 0,
    queue: QUEUES[info.queueId] ?? 'Game',
    queueId: info.queueId,
    when: info.gameEndTimestamp ?? info.gameCreation,
    score: meS.score,
    teamScore,
    enemyScore,
    bench: (role && benches[role]) || null,
    remake: info.gameDuration < 300,
    objectives: { us: teamObj, them: enemyObj },
    sr: SR_QUEUES.has(info.queueId),
    ch: me.challenges ?? {},
    v: matchValues(me, T, minutes),
    level: me.champLevel,
    badges: matchBadges(me, meS),
  };
}
