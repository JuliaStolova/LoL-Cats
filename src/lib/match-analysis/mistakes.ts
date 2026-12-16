/**
 * "What to work on" and "What went well" for one game.
 *
 * Each rule:
 *  - looks at the game's own data (match + timeline from Riot's API),
 *  - compares with the MEASURED average player of the same rank & role when a threshold is needed
 *    (rules that need a benchmark are skipped while it is still being collected),
 *  - links to coaching sources that explain why the habit matters (`sources`).
 *
 * Thresholds are written as named constants below so they're easy to find, test and discuss.
 */
import type { IconName } from '@/components/ui/Icon';
import { POSITION_LABEL } from '@/lib/game-data/roles';
import type { Timeline } from '@/lib/riot/types';
import { mmss } from '@/lib/utils';
import type { SourceId } from './sources';
import type { MatchSummary } from './summarize';
import type { TimelineAnalysis } from './timeline';

export interface Finding {
  icon: IconName;
  title: string;
  detail: string;
  /** Coaching / official sources for this rule ("Why?" links). */
  sources: SourceId[];
  /** True when the rule compared you with the measured rank average. */
  usesBenchmark?: boolean;
}

// ---- thresholds ----
/** Deaths before 14:00 that count as "dying early" (supports roam more, so allow one more). */
export const EARLY_DEATHS = { default: 2, support: 3 };
/** An enemy objective within this long after your death counts as "your death gave it away". */
export const OBJECTIVE_WINDOW_MS = 60_000;
/** Gold on hand at death that counts as "unspent" (roughly an item component). */
export const UNSPENT_GOLD_AT_DEATH = 1300;
/** Ratios against the measured rank average. */
export const LOW_CS = 0.82;
export const HIGH_CS = 1.12;
export const LOW_VISION = 0.7;
export const HIGH_VISION = 1.25;
export const LOW_KP_GAP = 0.15;
export const HIGH_KP_GAP = 0.12;
export const MANY_DEATHS_RATIO = 1.6;
export const LOW_DAMAGE_SHARE = 0.7;
export const HIGH_DAMAGE_SHARE = 1.3;
/** Average gold of one minion, used to explain what missed CS cost (source: csMatters). */
export const GOLD_PER_MINION = 21;
/** Stealth Ward (yellow trinket) item id. */
const STEALTH_WARD = 3340;

const OBJ_NAME: Record<string, string> = {
  DRAGON: 'a dragon',
  BARON_NASHOR: 'Baron',
  RIFTHERALD: 'Rift Herald',
  HORDE: 'Voidgrubs',
  ELDER_DRAGON: 'Elder Dragon',
};

/** Roughly which half of Summoner's Rift a point is on (map is ~15000×15000, blue base bottom-left). */
const onEnemySide = (teamId: number, pos: { x: number; y: number }) =>
  teamId === 100 ? pos.x + pos.y > 16300 : pos.x + pos.y < 13300;

export function findMistakes(
  s: MatchSummary,
  tl: Timeline | null,
  analysis: TimelineAnalysis | null | undefined,
): { bad: Finding[]; good: Finding[] } {
  const bad: Finding[] = [];
  const good: Finding[] = [];
  if (!s.sr || s.remake) return { bad, good };
  const me = s.me;
  const min = s.minutes;
  const role = s.role;
  const v = s.v;
  const b = s.bench?.values ?? null;
  const add = (arr: Finding[], f: Finding) => arr.push(f);

  // ---------- rules that read the timeline ----------
  if (tl) {
    const meId = tl.info.participants.find((x) => x.puuid === me.puuid)?.participantId;
    const myTeam = me.teamId;
    const events = tl.info.frames.flatMap((f) => f.events ?? []);
    const deaths = events.filter((e) => e.type === 'CHAMPION_KILL' && e.victimId === meId);

    const early = deaths.filter((e) => e.timestamp < 14 * 60_000);
    if (early.length >= (role === 'UTILITY' ? EARLY_DEATHS.support : EARLY_DEATHS.default))
      add(bad, {
        icon: 'skull',
        title: `Died ${early.length} times before 14 minutes`,
        detail: `At ${early.map((e) => mmss(e.timestamp)).join(', ')}. Every early death gives the enemy kill gold and free time on the map. Track the enemy jungler and back off when your lane can't follow.`,
        sources: ['deathsAnalysis', 'bounties', 'junglerTracking'],
      });

    const enemyObjectives = events.filter(
      (e) =>
        (e.type === 'ELITE_MONSTER_KILL' && e.killerTeamId && e.killerTeamId !== myTeam) ||
        (e.type === 'BUILDING_KILL' && e.teamId === myTeam),
    );
    const costly = deaths
      .map((d) => ({
        d,
        o: enemyObjectives.find((o) => o.timestamp > d.timestamp && o.timestamp - d.timestamp <= OBJECTIVE_WINDOW_MS),
      }))
      .filter((x): x is { d: (typeof deaths)[number]; o: (typeof enemyObjectives)[number] } => !!x.o);
    if (costly.length)
      add(bad, {
        icon: 'baron',
        title: `${costly.length} death${costly.length > 1 ? 's' : ''} right before the enemy took an objective`,
        detail:
          costly
            .slice(0, 3)
            .map(
              ({ d, o }) =>
                `died at ${mmss(d.timestamp)}, enemy took ${o.type === 'BUILDING_KILL' ? (o.buildingType === 'INHIBITOR_BUILDING' ? 'an inhibitor' : 'a tower') : (OBJ_NAME[o.monsterType ?? ''] ?? 'an objective')} at ${mmss(o.timestamp)}`,
            )
            .join('; ') + '. Stay alive and grouped when an objective is about to spawn.',
        sources: ['baronSafely', 'timers'],
      });

    const rich = deaths
      .map((d) => ({
        d,
        g:
          meId != null
            ? tl.info.frames[Math.floor(d.timestamp / 60_000)]?.participantFrames?.[meId]?.currentGold
            : undefined,
      }))
      .filter((x): x is { d: (typeof deaths)[number]; g: number } => (x.g ?? 0) >= UNSPENT_GOLD_AT_DEATH);
    if (rich.length)
      add(bad, {
        icon: 'gold',
        title: `Died holding unspent gold${rich.length > 1 ? ' ' + rich.length + ' times' : ''}`,
        detail:
          rich
            .slice(0, 3)
            .map((x) => `${mmss(x.d.timestamp)} with about ${Math.round(x.g / 100) * 100} gold`)
            .join(', ') + '. Gold only helps once it is spent: recall and buy before you fight.',
        sources: ['spendLead', 'recallTimers'],
      });

    const far = deaths.filter((e) => e.timestamp < 20 * 60_000 && e.position && onEnemySide(myTeam, e.position));
    if (far.length >= 2)
      add(bad, {
        icon: 'compass',
        title: `Died ${far.length} times on the enemy side of the map before 20 minutes`,
        detail:
          role === 'JUNGLE'
            ? 'Invading is great when you know where the enemy jungler is. Without vision it usually ends badly.'
            : 'That usually means overextending without vision. Push when you know where the enemy jungler is, or ward first.',
        sources: ['junglerTracking', 'junglePressure'],
      });

    if (s.d === 0 && min >= 20)
      add(good, {
        icon: 'shield',
        title: 'Never died',
        detail: `A full ${Math.round(min)}-minute game without a single death.`,
        sources: ['deathsAnalysis'],
      });
  }

  if (analysis?.lostLead)
    add(bad, {
      icon: 'trendDown',
      title: `Lost your lane lead around minute ${analysis.lostLead}`,
      detail: `You were ahead of your lane opponent by up to ${analysis.lostLeadPeak} gold, then fell behind. After getting a lead, play safer, take towers and plates, and don't give shutdown gold.`,
      sources: ['stopThrowing', 'varianceAhead', 'bounties'],
    });

  // ---------- rules that compare with the measured rank average ----------
  if (b) {
    if (role !== 'UTILITY' && v.csm != null && v.csm < b.csm * LOW_CS && min >= 15) {
      const missed = Math.round((b.csm - v.csm) * min);
      add(bad, {
        icon: 'wheat',
        title: `Low farm: ${v.csm.toFixed(1)} CS/min`,
        detail: `The average player of your rank and role gets ${b.csm.toFixed(1)}. That's about ${missed} minions (roughly ${Math.round((missed * GOLD_PER_MINION) / 100) * 100} gold) behind. Catch side waves between objectives.`,
        sources: ['measured', 'csMatters', 'csBetter'],
        usesBenchmark: true,
      });
    } else if (role !== 'UTILITY' && v.csm != null && v.csm >= b.csm * HIGH_CS)
      add(good, {
        icon: 'wheat',
        title: `Great farm: ${v.csm.toFixed(1)} CS/min`,
        detail: `Above the ${b.csm.toFixed(1)} average for your rank and role.`,
        sources: ['measured'],
        usesBenchmark: true,
      });

    if (v.vism != null && v.vism < b.vism * LOW_VISION && min >= 15)
      add(bad, {
        icon: 'eye',
        title: `Low vision score (${v.vism.toFixed(2)}/min)`,
        detail: `The average for your rank and role is ${b.vism.toFixed(2)}. Use your trinket on cooldown and ward before objectives.`,
        sources: ['measured', 'wardingGuide', 'visionScore'],
        usesBenchmark: true,
      });
    else if (v.vism != null && v.vism >= b.vism * HIGH_VISION)
      add(good, {
        icon: 'eye',
        title: 'Great vision',
        detail: `${v.vism.toFixed(2)} vision score per minute, above the ${b.vism.toFixed(2)} average.`,
        sources: ['measured'],
        usesBenchmark: true,
      });

    if (v.kp != null && v.kp < b.kp - LOW_KP_GAP && min >= 15)
      add(bad, {
        icon: 'users',
        title: `Low kill participation (${Math.round(v.kp * 100)}%)`,
        detail: `The average for your rank and role is ${Math.round(b.kp * 100)}%. Your team was fighting without you. Move with them for objectives.`,
        sources: ['measured', 'teamfighting'],
        usesBenchmark: true,
      });
    else if (v.kp != null && v.kp >= b.kp + HIGH_KP_GAP)
      add(good, {
        icon: 'users',
        title: `In on ${Math.round(v.kp * 100)}% of your team's kills`,
        detail: 'Always where the action is.',
        sources: ['measured'],
        usesBenchmark: true,
      });

    if (v.deaths != null && v.deaths >= Math.max(7, b.deaths * MANY_DEATHS_RATIO))
      add(bad, {
        icon: 'skull',
        title: `${v.deaths} deaths`,
        detail: `About ${b.deaths.toFixed(0)} is normal for your rank and role. Each death gives the enemy gold and map time.`,
        sources: ['measured', 'deathsAnalysis'],
        usesBenchmark: true,
      });

    if (
      (role === 'MIDDLE' || role === 'BOTTOM') &&
      v.share != null &&
      v.share < b.share * LOW_DAMAGE_SHARE &&
      min >= 15
    )
      add(bad, {
        icon: 'burst',
        title: `Only ${Math.round(v.share * 100)}% of your team's damage`,
        detail: `${POSITION_LABEL[role]} players at your rank deal about ${Math.round(b.share * 100)}% on average. Stay in fights longer from a safe position.`,
        sources: ['measured', 'performanceStats'],
        usesBenchmark: true,
      });
    else if (role !== 'UTILITY' && v.share != null && v.share >= b.share * HIGH_DAMAGE_SHARE)
      add(good, {
        icon: 'burst',
        title: `${Math.round(v.share * 100)}% of your team's damage`,
        detail: 'You carried the damage.',
        sources: ['measured'],
        usesBenchmark: true,
      });
  }

  // ---------- rules that need no benchmark ----------
  if ((v.cw ?? 0) === 0 && min >= 20)
    add(bad, {
      icon: 'eye',
      title: 'No Control Wards',
      detail: 'Not a single Control Ward in a 20+ minute game. Buying one on every recall makes objectives much safer.',
      sources: ['wardingGuide', 'supportBasics'],
    });
  if (role === 'UTILITY' && me.item6 === STEALTH_WARD && min >= 15)
    add(bad, {
      icon: 'search',
      title: 'Kept the yellow trinket as a support',
      detail: 'Supports usually swap to Oracle Lens once their support item gives them wards, to clear enemy vision.',
      sources: ['supportBasics', 'wardingGuide'],
    });
  if (!s.win && me.goldEarned - me.goldSpent >= 1500)
    add(bad, {
      icon: 'coin',
      title: `Ended the game with ${me.goldEarned - me.goldSpent} unspent gold`,
      detail: 'Spend your gold before the last fights. Even a component or an Elixir helps.',
      sources: ['spendLead'],
    });
  if (me.challenges?.epicMonsterSteals)
    add(good, { icon: 'hand', title: 'Stole an epic monster', detail: 'Big smite energy.', sources: ['riotMatchApi'] });

  return { bad, good };
}
