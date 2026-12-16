/**
 * Long "how to play" guides (early / mid / late game) for every champion and lane.
 *
 * Each guide is assembled from short paragraphs about: the lane, the champion's archetype,
 * its traits (early/late game, engage, poke…), its own abilities (names from Data Dragon),
 * its current build and its matchups/synergies. Objective timers follow the current
 * Summoner's Rift rules (see docs/analytics-methodology.md for sources).
 */
import { TRAITS, type Trait } from '@/lib/game-data/champion-knowledge';
import { planFor } from '@/lib/game-data/fallback-builds';
import type { Archetype, Champion, ChampionDetail, DamageType, GameData, Role } from '@/lib/game-data/types';
import type { SkillStats } from '@/lib/stats/types';
import { countersOf, goodVs, synergyList, type RelatedChampion } from './relations';

type Phase = 'early' | 'mid' | 'late';
type Line = (name: string) => string;

/** "a, b and c" */
const list = (a: string[]) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const pickN = (arr: (string | undefined)[], n: number) => arr.filter((x): x is string => !!x).slice(0, n);

// ---------------- lane text ----------------
const ROLE: Record<Role, Record<Phase, Line>> = {
  top: {
    early: (n) =>
      `Top lane is a long, lonely lane, so ${n}'s early game is about the wave first and the enemy second. Use the first two minions waves to find out how strong your opponent is at level 1–3, then decide whether to push, freeze or slow push. Keep the wave on your side of the river when you are weaker, because a jungler has much more ground to cover to gank you there. Ward the tri-bush and the river entrance before the 3:00 mark, track where the enemy jungler started and be careful between 3:00 and 4:00, when the first gank usually arrives. Every death in top lane costs more than in other lanes because the lane is so far from help, so trade on your terms and walk away when the trade isn't yours.`,
    mid: (n) =>
      `After the laning phase, ${n} still has to decide between two jobs: holding a side lane or joining the team. Look at the map before every wave. If your team is grouping for a dragon, Baron or Voidgrubs, push your wave first and Teleport or walk to help, so you don't lose both the wave and the objective. If the other team is grouping, catch the side wave safely and force them to send someone to answer you. Always keep vision in the river and the side jungle when you push past the middle of the map, and know where the enemy top laner is before you walk forward.`,
    late: (n) =>
      `Late in the game, top lane becomes a decision about split pushing or grouping. A single death now gives the enemy a full Baron or an inhibitor, so ${n} should only side lane when your team can hold the middle without you and when the enemy has no hard engage waiting. When Baron or Elder Dragon is up, arrive early, place deep wards and be next to your team when the fight starts, not 20 seconds later.`,
  },
  jungle: {
    early: (n) =>
      `${n}'s early game in the jungle starts before minions spawn: plan your first clear around where you want to be at 3:15. If your strongest lane has priority, clear toward it and look for a gank when the enemy laner has used a key spell or is pushed up without vision. If no lane can be ganked, clear efficiently, take the Scuttle Crab on the side where your mid and bot can help you, and track the enemy jungler from what you see. A jungler who knows where the enemy jungler is can counter-gank, invade or take objectives for free. Don't force bad ganks: a failed gank costs you a whole camp cycle.`,
    mid: (n) =>
      `In the mid game, ${n} controls the map through objectives. Dragons, Voidgrubs, Rift Herald and later Baron decide games far more than kills do. About 60–90 seconds before an objective spawns, push the nearby lanes with your laners, clear the enemy wards with a sweeper and place your own. Fight for objectives when your lanes have priority and you have more champions nearby. If the enemy is stronger, trade instead: take the objective on the other side of the map or a tower while they take theirs. Keep farming your camps between objectives, because junglers who fall behind in gold become useless in fights.`,
    late: (n) =>
      `Late game, ${n} decides who gets Baron and Elder Dragon. Keep your Smite ready, stay close to the pit when it's up and don't face-check bushes alone: being caught as the jungler before an objective usually loses it. Ward the enemy jungle entrances so your team sees engages coming. If the enemy starts Baron, decide quickly whether you can contest, steal with Smite or trade for towers on the other side.`,
  },
  mid: {
    early: (n) =>
      `Mid lane is the shortest lane, so ${n} trades and roams more than anyone else. Control the wave: a pushed wave lets you move first to the river, help your jungler with Scuttle Crab, or roam to a side lane. Before every roam, push the wave into the enemy tower so you lose as little gold as possible, and ping your team before you go. Keep a ward in one of the side bushes or the river, because mid is the easiest lane to gank from both sides. Watch the enemy mid laner: if they disappear, ping it and follow or push their tower.`,
    mid: (n) =>
      `During the mid game ${n} is the link between the side lanes and the jungle. Push the middle wave, then move to the next objective with your jungler. Your tower is the last one standing in the center, so protect it but don't stand under it for minutes. Rotate to side lanes when the middle wave is safe and look for picks with vision. The team that gets mid priority before an objective usually wins it.`,
    late: (n) =>
      `Late in the game ${n} has to stay with the team for objectives but keep the middle wave pushed, because a big wave pushing into your base gives the enemy free pressure. Never walk into the fog alone. Use your waves and vision to choose where the next fight happens instead of reacting to the enemy.`,
  },
  adc: {
    early: (n) =>
      `${n} in bot lane plays a 2v2, so everything depends on your support and theirs. Last hit every minion you can: early gold is what turns a bot laner into a carry. Trade when the enemy support has used their key spell or walks up to last hit, and back off when your support can't follow. Respect level 2: the duo that hits level 2 first (after the first wave and three minions of the second) can force a big trade. Keep track of the enemy jungler, because bot lane is the most ganked lane in the game, especially around dragon. Since the 2026 role quests, your boots go into the extra role-quest slot (a 7th slot), so all six normal slots stay free for damage items.`,
    mid: (n) =>
      `After the first towers fall, ${n} usually moves to mid or plays near the next dragon with the support. Farm side waves only when you can see the enemies, because a carry caught alone loses the game. Group with your team for objectives and stay behind your frontline. Your gold lead matters more than kills: a bot laner with two items before the enemy carry can win every fight.`,
    late: (n) =>
      `Late game, ${n} is the biggest damage threat on the team and the enemy will try to catch you first. Stay with your team, walk with your support, and don't face-check bushes. In fights, hit whoever is closest and safe to hit. Staying alive and hitting for ten more seconds is worth more than one risky kill.`,
  },
  support: {
    early: (n) =>
      `${n}'s early game as a support is about protecting your bot laner's farm and winning trades together. Use your support item quests to keep up in gold, and place wards in the river and tri-bush so your lane sees ganks coming. Look for good engages or trades when the enemy bot laner walks up to last hit, and stay next to your carry when the enemy jungler might be nearby. After the first back, buy a Control Ward and your boots, and start moving with your jungler for vision and Scuttle Crab fights.`,
    mid: (n) =>
      `In the mid game ${n} becomes the team's eyes. Walk with your jungler to ward around the next objective, sweep enemy wards, and help win the river before dragons and Voidgrubs spawn. Don't ward alone in dark areas of the map. Ward with your jungler or mid laner nearby. When your team groups, stay next to the carries you protect, or next to the targets you want to catch.`,
    late: (n) =>
      `Late game, ${n}'s vision and positioning win fights. Light up Baron and Elder Dragon a minute before they spawn, clear enemy wards and keep your carries alive. A support who is caught before an objective often loses it, so ward together with your team. Know your role in the teamfight before it starts: engage, peel or follow up.`,
  },
};

// second paragraphs per lane (wave, vision and objective habits)
const ROLE2: Record<Role, Record<Phase, Line>> = {
  top: {
    early: (n) =>
      `A simple rule for ${n}: if you can't see the enemy jungler, assume they are near you. When you recall, try to do it after pushing a full wave into the enemy tower, so you don't lose minions while you shop.`,
    mid: (n) =>
      `The best time for ${n} to Teleport into a fight is when the enemy is already committed: they have used their crowd control and can't walk away. Ward the flank where you plan to land, so a Teleport becomes a surprise engage instead of a slow arrival. When you split push, watch the minimap every few seconds. When three or more enemies are missing, back off toward your tower or your team.`,
    late: (n) =>
      `${n} can also pull the enemy apart: push a side lane until two enemies come to stop you, then back off and let your team fight 4v3 or take an objective. This only works when your team knows the plan, so ping it and agree on the timing.`,
  },
  jungle: {
    early: (n) =>
      `Plan your recalls so you come back with an item component when your camps respawn, and so you're near the next dragon or Voidgrubs spawn on time. ${n} gets a lot from the Voidgrubs at 8:00: two or three grubs help your team take towers faster.`,
    mid: (n) =>
      `Track enemy timers too: if the enemy jungler showed up bot, they can't be top for a while, so that's the moment for ${n} to invade their camps or help a side lane. Talk with your laners: a ping 30 seconds before you arrive gives them time to push or set up crowd control. After every fight, decide quickly whether to take the next objective, push a tower or go back to farm.`,
    late: (n) =>
      `Late game, ${n}'s camps are worth less than vision and safety. Walk with your team, clear jungle only on the safe side of the map, and keep track of enemy summoner spells and ultimates before you start Baron.`,
  },
  mid: {
    early: (n) =>
      `${n} should recall when the wave is pushed into the enemy tower, and come back before the next big wave reaches your tower. When the enemy mid roams, you can follow them or punish by taking plates. A turret plate is worth as much as a kill early on.`,
    mid: (n) =>
      `Mid laners are often the first to arrive at fights, so ${n} decides the order of events: push, then move. When your jungler is on the other side of the map, play safe and keep vision near your lane. When your jungler is close, look for a 2v1 on the enemy mid or jungler. Use side waves to get gold between objectives, but leave before the enemy can collapse on you.`,
    late: (n) =>
      `Before every Baron or Elder Dragon, ${n} should push the middle wave so the enemy can't use it to put pressure on your base. If you are the main damage dealer, play at the back of the fight. If you're an assassin, look for the flank.`,
  },
  adc: {
    early: (n) =>
      `Plan your recalls with your support, so you leave and come back together and don't fight 1v2. ${n}'s first back is very important: try to have enough gold for a real item component, not just potions.`,
    mid: (n) =>
      `Bot laners should take every safe wave: mid lane and side lanes near your team. ${n} needs gold more than anyone else, so ask your team for farm when it doesn't cost anything. In fights around dragons, stand on the side of the pit your team controls and hit the closest target, not the one that looks most tempting.`,
    late: (n) =>
      `Positioning is everything for ${n} late game. Before the fight starts, know which enemies can reach you (assassins, divers, hooks) and stay out of their range. If you die first, your team usually loses the fight.`,
  },
  support: {
    early: (n) =>
      `The best support players watch the whole map, not just bot lane. ${n} should look at the minimap after every trade. When the enemy jungler shows up top, you can play more aggressively bot. Use your support item's gold and your Control Wards to give your lane safe vision.`,
    mid: (n) =>
      `As ${n}, buy a Control Ward on every recall and place it in the river or jungle near the next objective. Clearing the enemy's vision before a fight is often more useful than your own damage. When your team is behind, place deep wards to see enemy rotations and avoid surprise fights.`,
    late: (n) =>
      `${n} should keep track of the enemy summoner spells and ultimates. If the enemy engager has used Flash, that's a good moment for your team to force a fight. Talk to your team: ping where enemies are and when key spells are down.`,
  },
};
const PHASE: Record<Phase, Line> = {
  early: () =>
    `Track your recall timing: a good back has enough gold for an item component and doesn't miss a big wave. Respect the 3:00–4:00 window, when most junglers finish their first clear and look for the first gank.`,
  mid: (n) =>
    `Objective timers decide the mid game: the first dragon spawns at 5:00 and the next one five minutes after each kill, the Voidgrubs come at 8:00, the Rift Herald arrives at 15:00, and Baron Nashor spawns at 20:00. ${n}'s team should be ready for each of them a minute before it spawns: waves pushed, vision placed, and no one recalling at the wrong time. When you can't take an objective, trade it for something on the other side of the map.`,
  late: (n) =>
    `Death timers are very long late in the game, close to a minute, so every death is a chance for the enemy to take Baron, Elder Dragon or an inhibitor. ${n} should play patiently: fight when your team has more champions near the objective, and back off when you are missing allies. A win in a late-game teamfight is often enough to end the game, so push the advantage straight after.`,
};
const ENDGAME: Line = (n) =>
  `How ${n}'s team closes the game: after a won fight or a Baron, push two lanes at once instead of walking down one lane together, so the enemy can't defend everything. Take inhibitors before the Nexus towers, back off when your minions run out, and never chase into the fog when the enemy respawns soon. If you are behind, defend under your towers, clear waves with your team and wait for the enemy to make a mistake: one good fight can turn even a lost late game.`;
const DMG: Record<DamageType, Line> = {
  AP: (n) =>
    `${n} deals mostly magic damage. Watch the enemy's magic resist: when they buy a lot of it, add magic penetration to keep your damage up.`,
  AD: (n) =>
    `${n} deals mostly physical damage. When the enemy stacks armor, add armor penetration or lethality to keep your damage up.`,
};

// ---------------- archetype text ----------------
const ARCH: Partial<Record<Archetype, Record<Phase, Line>>> = {
  marksman: {
    early: (n) =>
      `${n} is a crit marksman, so your early game is about safe farm and good spacing. Auto-attack trades are strongest right after the enemy has used a skillshot, and you should always be ready to step back when the enemy support walks forward.`,
    mid: (n) =>
      `With two items ${n} hits a big power spike. Play around it: show up for objectives with your team and stand where the enemy frontline can't reach you without using everything.`,
    late: (n) =>
      `In late teamfights ${n} wins by staying alive. Kite back, hit the closest target, use your movement spell only to dodge or reposition, and let your frontline take the first hits.`,
  },
  onhit: {
    early: (n) =>
      `${n} scales with attack speed and on-hit effects, so the early game is about surviving and farming. Short trades with a few auto-attacks are fine, but long fights before your items are risky.`,
    mid: (n) =>
      `Once ${n} has the first on-hit items, your damage over time becomes huge, especially against tanks. Take long fights and objectives where you can keep hitting.`,
    late: (n) =>
      `Late game, ${n} is one of the best tank killers. Stand behind your frontline, keep attacking and let the fight go long. The longer you stay alive and hitting, the more you win.`,
  },
  mage: {
    early: (n) =>
      `${n} is a control mage. Use your range to poke the enemy when they last hit and keep the wave under control with your abilities. Manage your mana: don't spend it all on the wave when you need it to trade or defend yourself.`,
    mid: (n) =>
      `In the mid game ${n} controls the space around objectives. Use your area spells to zone the enemy before a fight, and keep your best crowd control for the enemies who dive into your team.`,
    late: (n) =>
      `Late game ${n}'s job is to stand at max range and hit as many enemies as possible with your big spells. One well-placed ability can decide the fight, so be patient and don't waste it on the first target you see.`,
  },
  apburst: {
    early: (n) =>
      `${n} is an AP assassin, so the early game is about getting to level 6 healthy and with a small lead. Trade with short combos when your spells are up, then back off. Push the wave before you roam so you don't lose gold.`,
    mid: (n) =>
      `In the mid game ${n} looks for picks: enemies who walk alone in the side lanes or into the fog. Burst them down with your full combo, then leave before their team arrives.`,
    late: (n) =>
      `Late game, ${n} wants to delete one enemy carry at the start of a fight or on their flank. Wait for key enemy crowd control and escapes to be used, then jump on the target. Going in first usually means dying first.`,
  },
  battlemage: {
    early: (n) =>
      `${n} is a battle mage who does a lot of damage up close, often over time. In lane, look for extended trades when the enemy is low on mana or has used an escape, and use the wave to stay healthy.`,
    mid: (n) =>
      `With the first items ${n} becomes a strong frontline damage dealer. Group with your team and walk into fights where you can keep dealing damage while being tanky.`,
    late: (n) =>
      `Late game, ${n} should sit in the middle of the fight, dealing damage over time while surviving. You win long fights, so avoid quick, decisive skirmishes where you get burst down.`,
  },
  aponhit: {
    early: (n) =>
      `${n} mixes ability power with attacks. Early on, trade with short attack combos and farm safely, because your power comes from items and levels.`,
    mid: (n) =>
      `After the first items ${n}'s damage ramps up quickly. Look for fights where you can attack for several seconds and use your spells to stay safe.`,
    late: (n) =>
      `Late game, ${n} deals damage to everyone near you. Let your frontline take the first hits, then walk in and attack anything you can reach.`,
  },
  adassassin: {
    early: (n) =>
      `${n} is an AD assassin. The early game is all about tempo: win your lane, take priority and roam or invade with your jungler when the wave is pushed. Short burst trades with your combo work best.`,
    mid: (n) =>
      `In the mid game ${n} looks for picks and plays around vision. Lethality items let you kill squishy targets in one rotation, so catch enemies in side lanes and jungle paths.`,
    late: (n) =>
      `Late game, ${n} wants to find the enemy carry out of position. Flank from the side, wait for enemy crowd control to be used, then delete your target and leave.`,
  },
  bruiser: {
    early: (n) =>
      `${n} is a bruiser who wins extended trades. Use the first levels to find out whether you or the enemy wins longer fights, then take the trades that suit you. Sustain from runes and items helps you stay in lane.`,
    mid: (n) =>
      `With the first items ${n} can 1v1 most champions in a side lane. Push side waves, force enemies to answer you, and join your team for objectives when needed.`,
    late: (n) =>
      `Late game, ${n} should dive the enemy backline or split push. In teamfights, focus the carries who come close or run through the frontline when your team follows.`,
  },
  critskirmisher: {
    early: (n) =>
      `${n} is a crit skirmisher. Early on you trade in short bursts with your mobility. Pick your fights carefully, because you are strong with gold and weak without it.`,
    mid: (n) =>
      `Once ${n} has crit items, you become a dangerous duelist. Look for fights in the side lanes and around objectives where you can use your mobility.`,
    late: (n) =>
      `Late game ${n} should dive in once crowd control has been used. Your crits can kill squishy targets very fast, but you need to pick the right moment.`,
  },
  tank: {
    early: (n) =>
      `${n} is a tank, so you don't need kills to be useful. Farm safely, trade when you win, and help your jungler or support with crowd control when the enemy overextends.`,
    mid: (n) =>
      `With the first tank items ${n} becomes the team's frontline. Stand in front, engage when your team is ready and take the hits that would kill your carries.`,
    late: (n) =>
      `Late game, ${n} starts or blocks fights. Find the best engage on the enemy carries, or stand between them and your carries if your team wants to fight longer.`,
  },
  engagesupport: {
    early: (n) =>
      `${n} is an engage support. Look for engages when the enemy bot laner walks up to last hit or uses their escape. Level 2 is a big power spike: try to reach it first.`,
    mid: (n) =>
      `In the mid game ${n} looks for picks with vision and engage. Walk with your jungler, find enemies out of position and start fights your team can follow.`,
    late: (n) =>
      `Late game, ${n} decides when the fight starts. Wait for the enemy to make a mistake, then go in with your crowd control on the most important target.`,
  },
  enchanter: {
    early: (n) =>
      `${n} is an enchanter. Poke the enemy when they last hit, keep your bot laner healthy with your shields and heals, and avoid long fights you can't win.`,
    mid: (n) =>
      `In the mid game ${n} makes your carries stronger. Stay next to them, use your buffs at the right moment, and place vision so they can play safely.`,
    late: (n) =>
      `Late game, ${n} keeps your carries alive. Don't spend your shields and heals before the enemy commits, and stay behind your frontline.`,
  },
};

// ---------------- trait text ----------------
const TRAIT: Partial<Record<Trait, Partial<Record<Phase, Line>>>> = {
  early: {
    early: (n) =>
      `${n} is one of the stronger early-game champions, so use that window. Look for kills, take the first tower and help your jungler with early objectives.`,
    late: (n) =>
      `${n} is stronger early than late, so end the game before the enemy carries catch up. Group up, force objectives and push your lead.`,
  },
  late: {
    early: (n) =>
      `${n} scales into the late game. Don't force fights you can't win early. Farm, stay healthy and wait for your item spikes.`,
    late: (n) =>
      `This is ${n}'s time to shine. With full items you outscale most of the enemy team, so take fights around Baron and Elder Dragon with confidence.`,
  },
  engage: {
    mid: (n) =>
      `${n} has strong engage tools, so pick the moment to start fights. Engage when your team is close enough to follow and the enemy has used key spells.`,
  },
  peel: {
    mid: (n) =>
      `${n} is great at protecting allies. Keep your crowd control for enemies who jump on your carries instead of using it first.`,
  },
  poke: {
    mid: (n) =>
      `${n} has strong poke. Before objectives, chip the enemy team from range so they can't fight you at full health.`,
  },
  hypercarry: {
    late: (n) =>
      `${n} is a hypercarry: with full items you can win fights by yourself. Your team should play around protecting you.`,
  },
  followup: {
    mid: (n) =>
      `${n} has strong follow-up. Stay close to your engagers and add your damage and crowd control once they start a fight.`,
  },
};

// ---------------- champion-specific text ----------------
function kitText(c: Champion, d: ChampionDetail | null | false, phase: Phase, skills?: SkillStats | null): string {
  if (!d)
    return phase === 'early'
      ? `Load ${c.name}'s abilities below to see their details. Learn when each spell is up, because trading is about using cooldowns at the right time.`
      : '';
  const [Q, W, E, R] = d.spells.map((s) => s.name);
  const P = d.passive.name;
  if (phase === 'early') {
    const names: Record<string, string> = { Q, W, E };
    const first = skills?.first ? skills.first.split('').map((k) => names[k] || k) : null;
    const order = skills?.order ? skills.order.split('>').map((k) => names[k] || k) : null;
    return `Know ${c.name}'s kit: the passive ${P} shapes how you trade, while ${Q} (Q), ${W} (W) and ${E} (E) are your main tools in lane.${first ? ` The highest win-rate players start with ${list(first)} on levels 1–3` : ''}${order ? ` and max ${list(order)} in that order.` : first ? '.' : ''} At level 6, ${R} (R) changes what you can do. Look for a kill or a big trade right after you learn it, especially if the enemy doesn't know your damage yet.`;
  }
  if (phase === 'mid')
    return `In mid-game skirmishes, ${R} is your biggest tool. Know its cooldown and play more aggressively when it's ready. ${Q} and ${E} usually start the trade, while ${W} keeps you safe or adds damage.`;
  return `In late teamfights, ${c.name}'s ${R} should be used on the right target at the right time. Keep ${E} or ${W} to dodge the biggest enemy threats, and remember that ${P} can turn a fight if you use it well.`;
}
function resourceText(c: Champion): string {
  const melee = (c.stats?.attackrange ?? 500) <= 250;
  const res = c.partype || 'Mana';
  const r =
    res === 'Mana'
      ? `${c.name} uses mana, so buy a few potions and don't spend everything on the wave.`
      : res === 'Energy'
        ? `${c.name} uses energy, which refills quickly, so trade often in short bursts.`
        : res === 'None' || res === ''
          ? `${c.name} has no mana, so you can trade as much as your health allows.`
          : `${c.name} uses ${res.toLowerCase()}, so learn how it works and when it peaks.`;
  return `${melee ? `As a melee champion, ${c.name} takes damage when last hitting, so pick your moments to walk up.` : `As a ranged champion, ${c.name} can poke the enemy while farming.`} ${r}`;
}
function matchupText(c: Champion, counters: RelatedChampion[], good: RelatedChampion[]): string {
  const bad = pickN(
      counters.map((x) => x.c.name),
      3,
    ),
    win = pickN(
      good.map((x) => x.c.name),
      3,
    );
  if (!bad.length && !win.length) return '';
  return `${bad.length ? `Respect champions like ${list(bad)}, who can punish ${c.name} early.` : ''}${win.length ? ` Against ${list(win)}, play aggressively: these matchups favour you.` : ''}`;
}
function itemText(data: GameData, phase: Phase, b?: GuideBuild): string {
  if (!b) return '';
  const N = (id: string | number) => data.itemByName[String(id)]?.name ?? data.itemById[String(id)]?.name ?? String(id);
  if (phase === 'early') {
    const start = b.start?.length ? list(b.start.map(N)) : null;
    return `${start ? `Start with ${start}. ` : ''}${b.core?.[0] ? `Your first big goal is ${N(b.core[0])}, so plan your recalls to buy its components.` : ''}`;
  }
  if (phase === 'mid')
    return (b.core?.length ?? 0) > 1
      ? `Your core build is ${list(b.core!.slice(0, 3).map(N))}. Each completed item is a power spike, so fight right after you finish one.`
      : '';
  return b.late?.length
    ? `For your last slots, good options are ${list(b.late.slice(0, 4).map(N))}. Pick them based on what the enemy team has.`
    : '';
}
function synergyText(c: Champion, syn: RelatedChampion[]): string {
  const s = pickN(
    syn.map((x) => x.c.name),
    3,
  );
  return s.length
    ? `${c.name} plays especially well with ${list(s)}. When you have them on your team, play around their strengths.`
    : '';
}
const MISTAKES: Record<Role, string> = {
  top: 'Common mistakes: pushing without vision, Teleporting too late, and fighting 1v2 when the jungler shows up.',
  jungle: 'Common mistakes: forcing bad ganks, missing objective timers, and being caught alone while warding.',
  mid: 'Common mistakes: roaming without pushing the wave, walking into the fog alone, and ignoring side waves.',
  adc: 'Common mistakes: farming side lanes without vision, standing too far forward in fights, and missing last hits.',
  support:
    'Common mistakes: warding alone in dangerous areas, using your crowd control too early, and leaving your carry alone.',
};

/** Items to mention in the guide: ids (from win-rate stats) or names (from the fallback build). */
export interface GuideBuild {
  start?: (string | number)[];
  core?: (string | number)[];
  late?: (string | number)[];
}

export type Guide = Record<Phase, string[]>;

/** Builds a guide: { early: [paragraphs], mid: [...], late: [...] } */
export function guideFor(
  data: GameData,
  c: Champion,
  role: Role,
  {
    d = null,
    build,
    skills,
  }: { d?: ChampionDetail | null | false; build?: GuideBuild; skills?: SkillStats | null } = {},
): Guide {
  const n = c.name;
  const counters = countersOf(data, c);
  const good = goodVs(data, c);
  const syn = synergyList(data, c);
  const A = ARCH[c.arch] ?? ARCH.bruiser!;
  const R = ROLE[role];
  const R2 = ROLE2[role];
  const trait = (phase: Phase) =>
    (Object.entries(TRAIT) as [Trait, Partial<Record<Phase, Line>>][])
      .filter(([k]) => TRAITS[k]?.has(c.id))
      .map(([, v]) => v[phase]?.(n))
      .filter((x): x is string => !!x);
  const plan = planFor(c, role);
  const out: Guide = {
    early: [
      R.early(n),
      A.early(n),
      plan.early,
      kitText(c, d, 'early', skills),
      resourceText(c),
      matchupText(c, counters, good),
      ...trait('early'),
      R2.early(n),
      PHASE.early(n),
      itemText(data, 'early', build),
    ],
    mid: [
      R.mid(n),
      A.mid(n),
      plan.mid,
      kitText(c, d, 'mid'),
      ...trait('mid'),
      R2.mid(n),
      PHASE.mid(n),
      itemText(data, 'mid', build),
      DMG[c.dmg](n),
      synergyText(c, syn),
    ],
    late: [
      R.late(n),
      A.late(n),
      plan.late,
      kitText(c, d, 'late'),
      ...trait('late'),
      R2.late(n),
      PHASE.late(n),
      ENDGAME(n),
      itemText(data, 'late', build),
      MISTAKES[role],
    ],
  };
  for (const k of Object.keys(out) as Phase[]) out[k] = out[k].filter((x) => x && x.trim());
  return out;
}

export const wordCount = (paras: string[]) => paras.join(' ').split(/\s+/).filter(Boolean).length;
