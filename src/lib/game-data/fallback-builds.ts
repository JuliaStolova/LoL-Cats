/**
 * Fallback builds, runes, spells and game plans per archetype.
 *
 * These are only shown when we have no better data: the Wiki prefers
 * (1) win-rate builds measured from real ranked games, then
 * (2) Riot's own in-game recommended item sets and rune pages.
 * Item names are matched against the live patch, so removed items simply disappear.
 */
import type { Archetype, Champion, Role } from './types';

export interface FallbackBuild {
  boots: string;
  core: string[];
  situational: string[];
  support?: string;
}
export interface FallbackRunes {
  keystone: string;
  primary: string[];
  secondary: string[];
  shards: string[];
}
export interface GamePlan {
  early: string;
  mid: string;
  late: string;
}

export const BUILDS: Record<Archetype, FallbackBuild> = {
  marksman: {
    boots: "Berserker's Greaves",
    core: ['Yun Tal Wildarrows', 'Infinity Edge', 'Phantom Dancer'],
    situational: [
      "Lord Dominik's Regards",
      'Bloodthirster',
      'Guardian Angel',
      'Mercurial Scimitar',
      "Runaan's Hurricane",
      'Immortal Shieldbow',
      'Mortal Reminder',
    ],
  },
  onhit: {
    boots: "Berserker's Greaves",
    core: ['Blade of The Ruined King', "Guinsoo's Rageblade", 'Kraken Slayer'],
    situational: [
      "Wit's End",
      'Terminus',
      "Runaan's Hurricane",
      'Guardian Angel',
      "Sterak's Gage",
      'Mercurial Scimitar',
    ],
  },
  mage: {
    boots: "Sorcerer's Shoes",
    core: ["Luden's Echo", 'Shadowflame', "Rabadon's Deathcap"],
    situational: [
      'Void Staff',
      "Zhonya's Hourglass",
      "Banshee's Veil",
      'Horizon Focus',
      'Morellonomicon',
      'Cryptbloom',
    ],
  },
  apburst: {
    boots: "Sorcerer's Shoes",
    core: ['Hextech Rocketbelt', 'Shadowflame', "Zhonya's Hourglass"],
    situational: ["Rabadon's Deathcap", 'Void Staff', "Banshee's Veil", 'Lich Bane', 'Stormsurge', 'Cosmic Drive'],
  },
  battlemage: {
    boots: "Mercury's Treads",
    core: ['Riftmaker', "Liandry's Torment", 'Cosmic Drive'],
    situational: [
      "Zhonya's Hourglass",
      "Rylai's Crystal Scepter",
      'Morellonomicon',
      "Banshee's Veil",
      "Rabadon's Deathcap",
      'Void Staff',
    ],
  },
  aponhit: {
    boots: "Berserker's Greaves",
    core: ["Nashor's Tooth", 'Riftmaker', "Rabadon's Deathcap"],
    situational: ['Lich Bane', "Zhonya's Hourglass", 'Void Staff', "Guinsoo's Rageblade", "Banshee's Veil"],
  },
  adassassin: {
    boots: 'Ionian Boots of Lucidity',
    core: ["Youmuu's Ghostblade", 'Profane Hydra', 'Edge of Night'],
    situational: [
      "Serylda's Grudge",
      'Axiom Arc',
      'Hubris',
      "Lord Dominik's Regards",
      'Guardian Angel',
      'The Collector',
    ],
  },
  bruiser: {
    boots: 'Plated Steelcaps',
    core: ['Trinity Force', "Sterak's Gage", "Death's Dance"],
    situational: [
      'Black Cleaver',
      'Maw of Malmortius',
      'Guardian Angel',
      'Spirit Visage',
      'Force of Nature',
      "Dead Man's Plate",
      'Sundered Sky',
      'Spear of Shojin',
    ],
  },
  critskirmisher: {
    boots: "Berserker's Greaves",
    core: ['Infinity Edge', 'Navori Flickerblade', 'Bloodthirster'],
    situational: [
      "Death's Dance",
      'Immortal Shieldbow',
      'Guardian Angel',
      'Mortal Reminder',
      "Wit's End",
      'Trinity Force',
    ],
  },
  tank: {
    boots: 'Plated Steelcaps',
    core: ['Sunfire Aegis', 'Heartsteel', "Jak'Sho, The Protean"],
    situational: [
      'Thornmail',
      "Randuin's Omen",
      "Warmog's Armor",
      'Spirit Visage',
      'Force of Nature',
      'Frozen Heart',
      'Gargoyle Stoneplate',
      'Kaenic Rookern',
    ],
  },
  engagesupport: {
    boots: 'Plated Steelcaps',
    support: 'Celestial Opposition',
    core: ['Locket of the Iron Solari', "Shurelya's Battlesong", "Knight's Vow"],
    situational: ['Thornmail', 'Redemption', 'Frozen Heart', "Zeke's Convergence", 'Force of Nature', "Randuin's Omen"],
  },
  enchanter: {
    boots: 'Ionian Boots of Lucidity',
    support: 'Dream Maker',
    core: ['Echoes of Helia', "Shurelya's Battlesong", 'Moonstone Renewer'],
    situational: ["Mikael's Blessing", 'Staff of Flowing Water', 'Ardent Censer', 'Redemption', 'Imperial Mandate'],
  },
};
export const SUPPORT_ITEM_BY_ARCH: Partial<Record<Archetype, string>> = {
  mage: "Zaz'Zak's Realmspike",
  battlemage: "Zaz'Zak's Realmspike",
  apburst: "Zaz'Zak's Realmspike",
  marksman: 'Bloodsong',
  adassassin: 'Bloodsong',
  tank: 'Celestial Opposition',
  bruiser: 'Celestial Opposition',
};
export const JUNGLE_PET_BY_ARCH: Partial<Record<Archetype, string>> = {
  tank: 'Mosstomper Seedling',
  engagesupport: 'Mosstomper Seedling',
  bruiser: 'Gustwalker Hatchling',
};

export const RUNES: Record<Archetype, FallbackRunes> = {
  marksman: {
    keystone: 'Lethal Tempo',
    primary: ['Presence of Mind', 'Legend: Alacrity', 'Cut Down'],
    secondary: ['Magical Footwear', 'Biscuit Delivery'],
    shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'],
  },
  onhit: {
    keystone: 'Lethal Tempo',
    primary: ['Triumph', 'Legend: Alacrity', 'Coup de Grace'],
    secondary: ['Taste of Blood', 'Treasure Hunter'],
    shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'],
  },
  mage: {
    keystone: 'Arcane Comet',
    primary: ['Manaflow Band', 'Transcendence', 'Scorch'],
    secondary: ['Magical Footwear', 'Biscuit Delivery'],
    shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'],
  },
  apburst: {
    keystone: 'Electrocute',
    primary: ['Taste of Blood', 'Grisly Mementos', 'Treasure Hunter'],
    secondary: ['Manaflow Band', 'Transcendence'],
    shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'],
  },
  battlemage: {
    keystone: 'Conqueror',
    primary: ['Triumph', 'Legend: Haste', 'Last Stand'],
    secondary: ['Second Wind', 'Revitalize'],
    shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'],
  },
  aponhit: {
    keystone: 'Press the Attack',
    primary: ['Presence of Mind', 'Legend: Alacrity', 'Last Stand'],
    secondary: ['Celerity', 'Gathering Storm'],
    shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'],
  },
  adassassin: {
    keystone: 'Electrocute',
    primary: ['Sudden Impact', 'Sixth Sense', 'Relentless Hunter'],
    secondary: ['Triumph', 'Coup de Grace'],
    shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'],
  },
  bruiser: {
    keystone: 'Conqueror',
    primary: ['Triumph', 'Legend: Haste', 'Last Stand'],
    secondary: ['Second Wind', 'Unflinching'],
    shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'],
  },
  critskirmisher: {
    keystone: 'Lethal Tempo',
    primary: ['Triumph', 'Legend: Alacrity', 'Last Stand'],
    secondary: ['Bone Plating', 'Overgrowth'],
    shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'],
  },
  tank: {
    keystone: 'Grasp of the Undying',
    primary: ['Demolish', 'Second Wind', 'Overgrowth'],
    secondary: ['Biscuit Delivery', 'Cosmic Insight'],
    shards: ['Ability Haste', 'Health', 'Health Scaling'],
  },
  engagesupport: {
    keystone: 'Aftershock',
    primary: ['Font of Life', 'Bone Plating', 'Unflinching'],
    secondary: ['Biscuit Delivery', 'Cosmic Insight'],
    shards: ['Ability Haste', 'Health', 'Health Scaling'],
  },
  enchanter: {
    keystone: 'Summon Aery',
    primary: ['Manaflow Band', 'Transcendence', 'Scorch'],
    secondary: ['Font of Life', 'Revitalize'],
    shards: ['Ability Haste', 'Adaptive Force', 'Health Scaling'],
  },
};

export const SPELLS: Record<Role, [string, string]> = {
  top: ['SummonerFlash', 'SummonerTeleport'],
  jungle: ['SummonerFlash', 'SummonerSmite'],
  mid: ['SummonerFlash', 'SummonerDot'],
  adc: ['SummonerFlash', 'SummonerHeal'],
  support: ['SummonerFlash', 'SummonerExhaust'],
};
export const SPELL_NAMES: Record<string, string> = {
  SummonerFlash: 'Flash',
  SummonerTeleport: 'Teleport',
  SummonerSmite: 'Smite',
  SummonerDot: 'Ignite',
  SummonerHeal: 'Heal',
  SummonerExhaust: 'Exhaust',
};

export const PLAN: Record<Archetype, GamePlan> = {
  marksman: {
    early:
      'Farm safely and trade with autos when the enemy goes for last hits. Your support decides all-ins — follow fast, never first. Respect level 2/3 spikes.',
    mid: 'Group with your support for dragons and towers. Your first two items are your spike: push side lanes only with vision and swap to mid when objectives come up.',
    late: 'You are the win condition. Stay at the edge of your max range, hit the closest safe target and let frontline/peel make space. Never face-check, ever.',
  },
  onhit: {
    early:
      'Survive the lane — your strength is stacking on-hit later. Take short trades with your passive and farm under tower if needed.',
    mid: 'After Rageblade/Kraken, you can duel most champions. Take fights around objectives where you can attack for several seconds uninterrupted.',
    late: 'Hyper-carry mode: you shred tanks. Ask for peel, play around your team and walk in only after crowd control is used.',
  },
  mage: {
    early:
      'Use the range of your abilities to poke and keep the wave in a good spot. Manage mana carefully and track the enemy jungler before using key spells.',
    mid: 'Shove mid, then rotate with your jungler to river and side-lanes. Zone objectives with long-range spells and control choke points.',
    late: 'Stay behind your frontline and wait for engage. One perfectly-placed ultimate wins the fight; flash forward only when cooldowns are down.',
  },
  apburst: {
    early:
      'Play for level 3 and 6 all-ins. Poke with your safe ability, then commit when the enemy uses a key cooldown.',
    mid: 'Roam with mobility: catch waves, then hunt side-lanes and isolated carries. Your first item is the moment to snowball.',
    late: "Flank, don't front. Wait for enemies to use crowd control, then dive the carry and get out (or Zhonya's).",
  },
  battlemage: {
    early:
      'Short trades and wave control. You win longer fights, so avoid bad early all-ins and scale into your first big item.',
    mid: 'Take extended skirmishes around objectives — you shine in chaos. Split-push if you out-duel your lane opponent.',
    late: "Walk into the middle of the fight once engage happens and keep casting. Zhonya's/defensive items keep you alive long enough to melt them.",
  },
  aponhit: {
    early: 'Weak early: farm, last-hit carefully and avoid long trades. Poke with your range when the enemy steps up.',
    mid: "Your power spike is Nashor's + second item. Split-push and force the enemy to answer you.",
    late: 'Late-game monster. Stay with the team, auto-attack from max range and let your scaling do the work.',
  },
  adassassin: {
    early:
      'Gank or poke the enemy laner down to an all-in range. Punish every mistake — you need an early lead to stay relevant.',
    mid: 'Roam and flank. Collect kills on squishy targets around river and side lanes; avoid grouped 5v5 frontal fights.',
    late: "Pick carries out of position with vision control. One kill on the enemy carry can decide the game — don't throw your life away for a tank.",
  },
  bruiser: {
    early:
      "Trade when your abilities are up and the enemy's are on cooldown. Control the wave to set up ganks or dives.",
    mid: 'Split-push with Teleport/mobility, or dive with your jungler. You win most 1v1s at your two-item spike.',
    late: 'Either side-lane pressure or dive the enemy backline in teamfights. Your sustain lets you stay in fights longer than squishies.',
  },
  critskirmisher: {
    early: "Wave control and short trades with your passive. Don't take bad fights before your first crit item.",
    mid: 'Your power spike is IE + second crit item. Look for flanks and skirmishes where you can kill carries.',
    late: 'Side-lane pressure and clean-up. Enter fights after crowd control has been used and finish off low-HP targets.',
  },
  tank: {
    early:
      "Survive and farm, or play for jungle ganks with your crowd control. Don't waste health on pointless trades.",
    mid: 'Be the frontline: start objectives, protect carries and set up picks with vision.',
    late: 'Engage when the enemy uses key spells, or peel for your carries. Your job: soak damage and CC, not kills.',
  },
  engagesupport: {
    early: 'Look for level 2/3 engages with your ADC. Watch enemy mid/jungle and ward river with your support item.',
    mid: 'Roam with your jungler for vision and objectives. Look for picks on isolated enemies.',
    late: 'Pick the right moment to engage — not too early, not too late. Use vision to set up fights around Baron/Elder.',
  },
  enchanter: {
    early: 'Poke the enemy when they last-hit, heal/shield your ADC during trades. Keep vision on the river.',
    mid: 'Stay with your strongest carry and amplify them. Ward around objectives and buff your team before fights.',
    late: "Peel, heal and shield. Your #1 rule: keep your hypercarry alive — that's how you win.",
  },
};

// role-specific plans: a jungle Lillia should not get lane advice
const JG: Record<'carry' | 'fighter' | 'tank' | 'mage', GamePlan> = {
  carry: {
    early:
      'Full-clear for a fast level 3–4 and farm efficiently — you scale with gold. Only gank lanes that have crowd control and a pushed-in enemy. Invade weak junglers when your lanes have priority.',
    mid: 'Take every camp you can, then show up for dragons and Grubs/Herald with your item spike. Counter-jungle the side where your laners are winning.',
    late: 'Flank or clean up after your team engages. Secure Baron/Elder with Smite, and never walk into unwarded fog alone — you are the one with the gold.',
  },
  fighter: {
    early:
      'Clear fast, then look for level 3 ganks on lanes with good crowd control. Track the enemy jungler and contest scuttle crabs when your mid/bot can follow.',
    mid: 'Group for objectives and dive with your laners. Your two-item spike wins most skirmishes — force fights around dragons and towers.',
    late: 'Dive the backline or peel your carries depending on the fight. Keep Smite for Baron/Elder and look for picks with vision.',
  },
  tank: {
    early:
      'Efficient clear, then gank lanes with your crowd control — tanks are strong gankers. Protect your scaling lanes from early dives.',
    mid: 'Start objectives and fights. Ward deep, set up picks, and always be close to dragon timers.',
    late: 'Engage when enemy key spells are down, or stay with your carry. Your job: crowd control, vision and Smite on objectives.',
  },
  mage: {
    early:
      'Your clear is your strength — farm efficiently and keep tempo. Gank when an enemy laner overextends and your burst can finish the job.',
    mid: 'Farm your item spike, then use your damage around objectives: zone with spells and look for multi-hit combos in river fights.',
    late: 'Play from the side of fights and cast as long as you can safely. Smite and hit large groups — your AoE wins teamfights.',
  },
};
const SUP: Record<'mage', GamePlan> = {
  mage: {
    early:
      'Poke the enemy bot lane whenever they walk up to last-hit, and zone with your abilities. Ward river at 2:30 for the enemy jungler.',
    mid: 'Rotate with your jungler for dragons. Your damage spells make you a threat in skirmishes — keep vision while you look for picks.',
    late: 'Stay behind the frontline and poke/zone. Land one big spell in a teamfight, and keep Control Wards on Baron/Elder.',
  },
};

export function planFor(c: Pick<Champion, 'arch'>, role: Role): GamePlan {
  if (role === 'jungle') {
    const g = ['marksman', 'onhit', 'critskirmisher', 'adassassin', 'apburst'].includes(c.arch)
      ? 'carry'
      : ['tank', 'engagesupport'].includes(c.arch)
        ? 'tank'
        : ['mage', 'battlemage', 'aponhit', 'enchanter'].includes(c.arch)
          ? 'mage'
          : 'fighter';
    return JG[g];
  }
  if (role === 'support') {
    if (['engagesupport', 'tank', 'bruiser'].includes(c.arch)) return PLAN.engagesupport;
    if (['enchanter'].includes(c.arch)) return PLAN.enchanter;
    return SUP.mage;
  }
  if (c.arch === 'enchanter' || c.arch === 'engagesupport') return PLAN.mage; // e.g. mid Karma / Lux
  return PLAN[c.arch];
}

export const ROLE_TIPS: Record<Role, string> = {
  top: 'Top: track the enemy jungler, use Teleport for bot-lane fights and Heralds.',
  jungle: 'Jungle: plan your path around which lanes are winning; take dragons when bot has priority.',
  mid: 'Mid: shove first and roam — mid priority decides who wins the river.',
  adc: 'Bot: farm is your lifeblood; group for dragons with your support.',
  support: 'Support: vision wins games — buy Control Wards every back.',
};
