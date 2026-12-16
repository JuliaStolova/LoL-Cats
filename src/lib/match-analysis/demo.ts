/**
 * A made-up player with made-up games, so the Players page can be explored without an API key.
 * Deterministic: the same name#tag always gives the same games.
 */
import { ROLE_OF } from '@/lib/game-data/roles';
import type { GameData, RiotPosition } from '@/lib/game-data/types';
import type { Match, Participant, Profile, Timeline } from '@/lib/riot/types';
import { hash, seededRandom } from '@/lib/utils';
import { buildFor } from '@/lib/wiki/relations';

export interface DemoProfile extends Profile {
  demo: true;
  matches: Match[];
  timelines: Record<string, Timeline>;
}

const ROLES: RiotPosition[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
const BOOTS = 1001;

export function demoProfile(data: GameData, name = 'Kitty', tag = 'MEOW', count = 10): DemoProfile {
  const rnd = seededRandom(hash(name + tag));
  const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)];
  const myRole = pick(ROLES);
  const style = 0.6 + rnd() * 1.2;
  const pool = data.champions.filter((c) => c.roles.includes(ROLE_OF[myRole]));
  const mains = [pick(pool), pick(pool), pick(pool)];
  const tier = pick(['SILVER', 'GOLD', 'PLATINUM', 'EMERALD']);
  const puuid = 'demo-' + name;
  const matches: Match[] = [];
  const timelines: Record<string, Timeline> = {};

  for (let g = 0; g < count; g++) {
    const win = rnd() < 0.55;
    const dur = Math.round(1500 + rnd() * 900);
    const minutes = dur / 60;
    const id = 'DEMO_' + (1000000 + g);
    const used = new Set<string>();
    const participants: Participant[] = [];
    let pid = 1;
    for (const teamId of [100, 200] as const)
      for (const r of ROLES) {
        const isMe = teamId === 100 && r === myRole;
        const cpool = data.champions.filter((c) => c.roles.includes(ROLE_OF[r]) && !used.has(c.id));
        const c = isMe ? (rnd() < 0.7 ? mains[0] : pick(mains)) : pick(cpool);
        used.add(c.id);
        const teamWin = teamId === 100 ? win : !win;
        const skill = (isMe ? 1.05 : 1) * (teamWin ? 1.15 : 0.88) * (0.8 + rnd() * 0.4);
        const sup = r === 'UTILITY';
        const jg = r === 'JUNGLE';
        const flavour = isMe ? style : 1;
        const kills = Math.round((sup ? 1.5 : 5) * skill * (0.5 + rnd()));
        const detectorWardsPlaced = Math.round((sup ? 3 : jg ? 2 : 1) * (0.5 + rnd()));
        // items from the champion's fallback build; boots go to the role-quest slot for bot laners
        const b = buildFor(c, ROLE_OF[r]);
        const ids = [...b.core, ...b.situational]
          .slice(0, 3 + Math.floor(rnd() * 3))
          .map((n) => Number(data.itemByName[n]?.id ?? 0))
          .filter(Boolean);
        const bootsId = Number((b.boots && data.itemByName[b.boots]?.id) || BOOTS);
        const slots = r === 'BOTTOM' ? ids : [bootsId, ...ids];
        const goldEarned = Math.round((sup ? 260 : 400) * minutes * skill);
        participants.push({
          puuid: isMe ? puuid : `p${teamId}${r}`,
          participantId: pid++,
          riotIdGameName: isMe ? name : c.name + ' main',
          riotIdTagline: 'CAT',
          teamId,
          teamPosition: r,
          win: teamWin,
          championName: c.id,
          championId: Number(c.key),
          champLevel: Math.round(13 + skill * 3),
          kills,
          deaths: Math.round((teamWin ? 3 : 6) * (0.5 + rnd())),
          assists: Math.round((sup ? 12 : 6) * skill * (0.5 + rnd())),
          largestMultiKill: kills >= 6 && rnd() < 0.4 ? 2 + Math.floor(rnd() * 2) : kills ? 1 : 0,
          firstBloodKill: false,
          firstBloodAssist: rnd() < 0.15,
          goldEarned,
          goldSpent: Math.round(goldEarned * (0.9 + rnd() * 0.1)),
          totalMinionsKilled: Math.round((sup ? 25 : jg ? 40 : 6.2 * minutes) * skill),
          neutralMinionsKilled: Math.round(jg ? 4.5 * minutes * skill : 4 * rnd()),
          totalDamageDealtToChampions: Math.round((sup ? 280 : 620) * minutes * skill),
          damageDealtToBuildings: Math.round((sup ? 800 : 2500 + rnd() * 5000) * (teamWin ? 1.3 : 0.8)),
          visionScore: Math.round((sup ? 2.2 : jg ? 1.1 : 0.7) * minutes * (0.8 + rnd() * 0.4)),
          detectorWardsPlaced,
          item0: slots[0] ?? 0,
          item1: slots[1] ?? 0,
          item2: slots[2] ?? 0,
          item3: slots[3] ?? 0,
          item4: slots[4] ?? 0,
          item5: slots[5] ?? 0,
          item6: sup ? 3364 : 3340,
          roleBoundItem: r === 'BOTTOM' ? bootsId : 0,
          summoner1Id: 4,
          summoner2Id: jg ? 11 : 14,
          challenges: {
            takedownsFirstXMinutes: Math.round((jg ? 2.2 : 1) * flavour * (0.4 + rnd() * 1.2)),
            soloKills: sup || jg ? 0 : Math.round(0.8 * flavour * rnd() * 2),
            laneMinionsFirst10Minutes: sup ? 6 : jg ? 4 : Math.round(55 + rnd() * 25),
            jungleCsBefore10Minutes: jg ? Math.round(42 + rnd() * 16) : 0,
            enemyJungleMonsterKills: jg ? Math.round(rnd() * 6 * flavour) : 0,
            initialCrabCount: jg && rnd() < 0.6 ? 1 : 0,
            dragonTakedowns: Math.round(rnd() * 3),
            baronTakedowns: rnd() < 0.3 ? 1 : 0,
            riftHeraldTakedowns: rnd() < 0.4 ? 1 : 0,
            turretPlatesTaken: sup || jg ? 0 : Math.floor(rnd() * 4),
            laningPhaseGoldExpAdvantage: rnd() < 0.45 * flavour ? 1 : 0,
            maxCsAdvantageOnLaneOpponent: Math.round(rnd() * 30),
            killsOnOtherLanesEarlyJungleAsLaner: rnd() < 0.3 ? 1 : 0,
            effectiveHealAndShielding: sup ? Math.round(2000 + rnd() * 5000) : 0,
            enemyChampionImmobilizations: Math.round((sup ? 14 : 6) * (0.5 + rnd())),
            damageTakenOnTeamPercentage: 0.1 + rnd() * 0.25,
            controlWardsPlaced: detectorWardsPlaced,
            epicMonsterSteals: rnd() < 0.05 ? 1 : 0,
          },
        });
      }
    const fb = participants.find((p) => p.teamId === (win ? 100 : 200) && p.kills > 0);
    if (fb) fb.firstBloodKill = true;

    const objs = (dragons: number, barons: number, w: boolean) => ({
      dragon: { first: false, kills: dragons },
      baron: { first: false, kills: barons },
      horde: { first: false, kills: w ? 2 + Math.floor(rnd() * 2) : Math.floor(rnd() * 2) },
      riftHerald: { first: false, kills: w && rnd() < 0.6 ? 1 : 0 },
      inhibitor: { first: false, kills: w ? 1 + Math.floor(rnd() * 2) : 0 },
      tower: { first: false, kills: Math.round(w ? 7 + rnd() * 4 : 2 + rnd() * 3) },
    });
    const end = Date.now() - g * 86_400_000 * (0.3 + rnd());
    matches.push({
      metadata: { matchId: id, participants: participants.map((p) => p.puuid) },
      info: {
        gameCreation: end - dur * 1000,
        gameEndTimestamp: end,
        gameDuration: dur,
        gameVersion: (data.version ?? '16.1') + '.1',
        queueId: rnd() < 0.8 ? 420 : 440,
        participants,
        teams: [
          { teamId: 100, win, objectives: objs(win ? 3 : 1, win ? 1 : 0, win) },
          { teamId: 200, win: !win, objectives: objs(win ? 1 : 3, win ? 0 : 1, !win) },
        ],
      },
    });

    // timeline: gold curves with a story (an early lead or a comeback)
    const frames: Timeline['info']['frames'] = [];
    // spread the player's deaths over the game so the death-based tips have something to read
    const me = participants.find((p) => p.puuid === puuid)!;
    const deathAt = Array.from(
      { length: me.deaths },
      () => Math.floor(2 + rnd() * (minutes - 3)) * 60_000 + Math.floor(rnd() * 59_000),
    ).sort((a, b) => a - b);
    const enemyIds = participants.filter((p) => p.teamId !== me.teamId).map((p) => p.participantId);
    // lane lead matches the "Won lane" badge: positive during laning (first 14 min) when the badge is shown
    const laneSwing = me.challenges?.laningPhaseGoldExpAdvantage ? 0.4 + rnd() : -(0.2 + rnd());
    for (let mi = 0; mi <= Math.floor(minutes); mi++) {
      const pf: Timeline['info']['frames'][number]['participantFrames'] = {};
      participants.forEach((p) => {
        const base = 500 + mi * (p.teamPosition === 'UTILITY' ? 260 : 400);
        const teamBias = (p.teamId === 100 ? 1 : -1) * (win ? 1 : -1) * mi * mi * 2.2;
        const laneBias = p.puuid === puuid ? Math.sin(mi / 6) * 900 * laneSwing : 0;
        const totalGold = Math.max(500, Math.round(base + teamBias / 5 + laneBias + (rnd() - 0.5) * 150));
        pf[p.participantId] = {
          totalGold,
          currentGold: Math.round(rnd() * 900),
          xp: 0,
          level: 1,
          minionsKilled: 0,
          jungleMinionsKilled: 0,
        };
      });
      const dragonTeam = rnd() < (win ? 0.7 : 0.3) ? 100 : 200;
      frames.push({
        timestamp: mi * 60_000,
        participantFrames: pf,
        events: [
          ...deathAt
            .filter((t) => Math.floor(t / 60_000) === mi)
            .map((t) => ({
              type: 'CHAMPION_KILL',
              timestamp: t,
              killerId: pick(enemyIds),
              victimId: me.participantId,
            })),
          ...([6, 12, 18, 24].includes(mi)
            ? [
                {
                  type: 'ELITE_MONSTER_KILL',
                  timestamp: mi * 60_000,
                  killerTeamId: dragonTeam,
                  killerId: dragonTeam === 100 ? 2 : 7,
                  monsterType: 'DRAGON',
                  monsterSubType: pick([
                    'FIRE_DRAGON',
                    'WATER_DRAGON',
                    'EARTH_DRAGON',
                    'AIR_DRAGON',
                    'HEXTECH_DRAGON',
                    'CHEMTECH_DRAGON',
                  ]),
                },
              ]
            : []),
        ],
      });
    }
    timelines[id] = {
      metadata: { matchId: id },
      info: {
        frameInterval: 60_000,
        participants: participants.map((p) => ({ participantId: p.participantId, puuid: p.puuid })),
        frames,
      },
    };
  }

  return {
    demo: true,
    account: { puuid, gameName: name, tagLine: tag },
    summoner: { summonerLevel: 120 + Math.floor(rnd() * 400), profileIconId: 4800 + Math.floor(rnd() * 100) },
    ranks: [
      {
        queueType: 'RANKED_SOLO_5x5',
        tier,
        rank: pick(['I', 'II', 'III', 'IV']),
        leaguePoints: Math.floor(rnd() * 100),
        wins: 60 + Math.floor(rnd() * 80),
        losses: 55 + Math.floor(rnd() * 80),
      },
    ],
    matchIds: matches.map((m) => m.metadata.matchId),
    matches,
    timelines,
  };
}
