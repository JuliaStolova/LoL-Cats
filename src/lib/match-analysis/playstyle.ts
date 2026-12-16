/**
 * League-of-Graphs-style playstyle tags from the recent Summoner's Rift games.
 *
 * Two kinds of tags:
 *  - descriptive tags from Riot's own per-game "challenges" stats (solo kills, invades, plates…).
 *    They describe HOW someone plays, not whether it is good; fixed thresholds are kept simple.
 *  - comparison tags (farm, vision, deaths, damage, kill participation) — only shown when the
 *    measured rank average is available.
 */
import type { IconName } from '@/components/ui/Icon';
import type { RiotPosition } from '@/lib/game-data/types';
import type { Challenges } from '@/lib/riot/types';
import type { Benchmarks } from './benchmarks';
import type { MatchSummary, MatchValues } from './summarize';

export interface PlaystyleTag {
  icon: IconName;
  label: string;
  tone: 'good' | 'bad' | 'violet';
  why: string;
  /** Compared with the measured rank average. */
  usesBenchmark?: boolean;
}

export function playstyleTags(
  sums: MatchSummary[],
  benches: Benchmarks,
): { tags: PlaystyleTag[]; n: number; role?: RiotPosition } {
  const sr = sums.filter((s) => s.sr && !s.remake && s.role);
  if (sr.length < 3) return { tags: [], n: sr.length };

  const roleCount: Partial<Record<RiotPosition, number>> = {};
  for (const s of sr) roleCount[s.role!] = (roleCount[s.role!] ?? 0) + 1;
  const role = (Object.entries(roleCount) as [RiotPosition, number][]).sort((a, b) => b[1] - a[1])[0][0];
  const B = benches[role]?.values ?? null;

  const avg = (f: (s: MatchSummary) => number | null | undefined) => {
    const v = sr.map(f).filter((x): x is number => x != null && !Number.isNaN(x));
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const C = (k: keyof Challenges) => avg((s) => s.ch[k] as number | undefined);
  const V = (k: keyof MatchValues) => avg((s) => s.v[k]);
  const f1 = (v: number | null) => (v == null ? '?' : v.toFixed(1));
  const tags: PlaystyleTag[] = [];
  const add = (icon: IconName, label: string, tone: PlaystyleTag['tone'], why: string, usesBenchmark = false) =>
    tags.push({ icon, label, tone, why, usesBenchmark });

  const early = C('takedownsFirstXMinutes');
  if (role === 'JUNGLE') {
    if (early != null && early >= 3)
      add(
        'flame',
        'Aggressive jungler',
        'violet',
        `${f1(early)} kills/assists before 10 min on average. Lots of early ganks.`,
      );
    else if (early != null && early <= 1.3)
      add(
        'wheat',
        'Passive jungler',
        'violet',
        `Only ${f1(early)} kills/assists before 10 min. Prefers farming camps to ganking.`,
      );
    const inv = C('enemyJungleMonsterKills');
    if (inv != null && inv >= 6) add('compass', 'Invader', 'violet', `Takes ${f1(inv)} enemy jungle camps per game.`);
    const obj = avg((s) => (s.ch.dragonTakedowns ?? 0) + (s.ch.baronTakedowns ?? 0) + (s.ch.riftHeraldTakedowns ?? 0));
    if (obj != null && obj >= 2.5)
      add('dragon', 'Objective hunter', 'good', `In on ${f1(obj)} dragons, heralds and barons per game.`);
    const crab = C('initialCrabCount');
    if (crab != null && crab >= 0.8)
      add('target', 'Scuttle controller', 'good', 'Usually takes the first Scuttle Crab.');
  } else if (role !== 'UTILITY') {
    const solo = C('soloKills');
    const won = C('laningPhaseGoldExpAdvantage');
    if ((solo != null && solo >= 1) || (won != null && won >= 0.6))
      add(
        'flame',
        'Aggressive laner',
        'violet',
        `${f1(solo)} solo kills per game${won != null ? `, wins lane in ${Math.round(won * 100)}% of games` : ''}.`,
      );
    else if (solo != null && solo < 0.3 && (early ?? 0) < 1.2)
      add('snail', 'Passive laner', 'violet', 'Few solo kills and little early action. Plays safe in lane.');
    const roam = C('killsOnOtherLanesEarlyJungleAsLaner');
    if (roam != null && roam >= 0.7)
      add('compass', 'Roamer', 'good', `${f1(roam)} early kills in other lanes per game.`);
    const plates = C('turretPlatesTaken');
    if (plates != null && plates >= 2)
      add('tower', 'Plate collector', 'good', `Takes ${f1(plates)} turret plates per game.`);
    const lead = C('maxCsAdvantageOnLaneOpponent');
    if (lead != null && lead >= 25)
      add('trendUp', 'Lane dominator', 'good', `Gets up to ${Math.round(lead)} CS ahead of the lane opponent.`);
    const csm = V('csm');
    if (B && csm != null) {
      if (csm >= B.csm * 1.08)
        add('wheat', 'Farmer', 'good', `${csm.toFixed(1)} CS/min, above the ${B.csm.toFixed(1)} rank average.`, true);
      else if (csm < B.csm * 0.85)
        add('wheat', 'Forgets to farm', 'bad', `${csm.toFixed(1)} CS/min vs a ${B.csm.toFixed(1)} rank average.`, true);
    }
  } else {
    const heal = C('effectiveHealAndShielding');
    if (heal != null && heal >= 4000)
      add('heart', 'Guardian angel', 'good', `${Math.round(heal)} healing and shielding on allies per game.`);
    const cc = C('enemyChampionImmobilizations');
    if (cc != null && cc >= 15)
      add('swirl', 'Playmaker', 'good', `Lands ${Math.round(cc)} crowd-control effects per game.`);
    const roam = C('killsOnOtherLanesEarlyJungleAsLaner');
    if (roam != null && roam >= 0.7)
      add('compass', 'Roaming support', 'good', `${f1(roam)} early kills outside bot lane per game.`);
  }

  if (B) {
    const vis = V('vism');
    if (vis != null && vis >= B.vism * 1.2)
      add('eye', 'Vision master', 'good', `${vis.toFixed(2)} vision/min vs a ${B.vism.toFixed(2)} rank average.`, true);
    else if (vis != null && vis < B.vism * 0.65)
      add(
        'eye',
        'Plays in the dark',
        'bad',
        `${vis.toFixed(2)} vision/min vs a ${B.vism.toFixed(2)} rank average.`,
        true,
      );
    const kp = V('kp');
    if (kp != null && kp >= B.kp + 0.08)
      add(
        'users',
        'Teamfighter',
        'good',
        `${Math.round(kp * 100)}% kill participation (average ${Math.round(B.kp * 100)}%).`,
        true,
      );
    else if (kp != null && kp <= B.kp - 0.1)
      add(
        'ghost',
        'Lone wolf',
        'violet',
        `Only ${Math.round(kp * 100)}% kill participation (average ${Math.round(B.kp * 100)}%).`,
        true,
      );
    const share = V('share');
    if (role !== 'UTILITY' && share != null && share >= B.share * 1.2)
      add('burst', 'Carry', 'good', `Deals ${Math.round(share * 100)}% of the team's damage.`, true);
    else if (role !== 'UTILITY' && share != null && share <= B.share * 0.72)
      add('burst', 'Low damage', 'bad', `Only ${Math.round(share * 100)}% of the team's damage.`, true);
    const d = V('deaths');
    if (d != null && d <= B.deaths * 0.75)
      add(
        'shield',
        'Survivor',
        'good',
        `${d.toFixed(1)} deaths per game vs a ${B.deaths.toFixed(1)} rank average.`,
        true,
      );
    else if (d != null && d >= B.deaths * 1.3)
      add('skull', 'Feeder', 'bad', `${d.toFixed(1)} deaths per game vs a ${B.deaths.toFixed(1)} rank average.`, true);
  }

  const tank = C('damageTakenOnTeamPercentage');
  if (tank != null && tank >= 0.27)
    add('shield', 'Frontliner', 'violet', `Takes ${Math.round(tank * 100)}% of the team's damage.`);
  const bld = avg((s) => s.me.damageDealtToBuildings);
  if (role !== 'UTILITY' && bld != null && bld >= 6500)
    add('tower', 'Splitpusher', 'violet', `${Math.round(bld)} damage to buildings per game.`);
  const fb = avg((s) => (s.me.firstBloodKill || s.me.firstBloodAssist ? 1 : 0));
  if (fb != null && fb >= 0.35)
    add('kill', 'First blood hunter', 'violet', `Involved in first blood in ${Math.round(fb * 100)}% of games.`);

  const wr = (arr: MatchSummary[]) => arr.filter((s) => s.win).length / arr.length;
  const short = sr.filter((s) => s.minutes < 25);
  const long = sr.filter((s) => s.minutes >= 30);
  if (short.length >= 2 && long.length >= 2) {
    const a = wr(short);
    const b = wr(long);
    if (a - b >= 0.3)
      add(
        'sprout',
        'Early game player',
        'violet',
        `Wins ${Math.round(a * 100)}% of short games but ${Math.round(b * 100)}% of long ones.`,
      );
    else if (b - a >= 0.3)
      add(
        'crown',
        'Late game player',
        'violet',
        `Wins ${Math.round(b * 100)}% of long games but ${Math.round(a * 100)}% of short ones.`,
      );
  }
  const scores = sr.map((s) => s.score);
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const sd = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length);
  if (sr.length >= 5 && sd <= 9) add('scale', 'Consistent', 'good', 'Plays at the same level game after game.');
  else if (sr.length >= 5 && sd >= 20) add('dice', 'Coin flip', 'violet', 'Some games great, some games... not.');
  const last = sums.filter((s) => !s.remake).slice(0, 3);
  if (last.length === 3 && last.every((s) => s.win)) add('flame', 'On a win streak', 'good', 'Won the last 3 games.');
  else if (last.length === 3 && last.every((s) => !s.win)) add('catSad', 'Tilt alert', 'bad', 'Lost the last 3 games.');
  return { tags, n: sr.length, role };
}
