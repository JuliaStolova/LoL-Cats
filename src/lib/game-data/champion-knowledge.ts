/**
 * "Kitty knowledge": hand-curated champion facts that Riot's data doesn't include.
 *
 * - main roles, archetypes and damage type
 * - traits used by the Draft Lab (early/late game, engage, peel, poke …)
 * - counters and pair synergies
 *
 * To add a new champion: add it to POS (roles) and to one ARCH_LIST group.
 * Champions missing here still work: roles and archetype are guessed from their Riot class tags.
 */
import type { Archetype, Role } from './types';

const R: Record<string, Role> = { T: 'top', J: 'jungle', M: 'mid', A: 'adc', S: 'support' };

/** Champion → roles, main role first (T=top J=jungle M=mid A=adc S=support). */
const POS = `Aatrox:T Ahri:M Akali:MT Akshan:MT Alistar:S Ambessa:TJ Amumu:JS Anivia:M Annie:MS Aphelios:A Ashe:AS
AurelionSol:M Aurora:MT Azir:M Bard:S Belveth:J Blitzcrank:S Brand:SMJ Braum:S Briar:J Caitlyn:A Camille:T Cassiopeia:MT
Chogath:TM Corki:MA Darius:T Diana:JM DrMundo:TJ Draven:A Ekko:JM Elise:J Evelynn:J Ezreal:A Fiddlesticks:JS Fiora:T Fizz:M
Galio:MS Gangplank:T Garen:T Gnar:T Gragas:JT Graves:J Gwen:TJ Hecarim:J Heimerdinger:MTS Hwei:MS Illaoi:T Irelia:TM Ivern:J
Janna:S JarvanIV:J Jax:TJ Jayce:TM Jhin:A Jinx:A KSante:T Kaisa:A Kalista:A Karma:SM Karthus:JM Kassadin:M Katarina:M Kayle:TM
Kayn:J Kennen:T Khazix:J Kindred:J Kled:T KogMaw:A Leblanc:M LeeSin:J Leona:S Lillia:J Lissandra:M Lucian:AM Lulu:S Lux:SM
Malphite:TS Malzahar:M Maokai:SJT MasterYi:J Mel:MS Milio:S MissFortune:A MonkeyKing:TJ Mordekaiser:T Morgana:SJ Naafiri:MJ
Nami:S Nasus:T Nautilus:S Neeko:MS Nidalee:J Nilah:A Nocturne:J Nunu:J Olaf:TJ Orianna:M Ornn:T Pantheon:STJM Poppy:JST Pyke:S
Qiyana:JM Quinn:T Rakan:S Rammus:J RekSai:J Rell:S Renata:S Renekton:T Rengar:JT Riven:T Rumble:TJ Ryze:MT Samira:A Sejuani:J
Senna:SA Seraphine:SAM Sett:TS Shaco:JS Shen:TS Shyvana:J Singed:T Sion:T Sivir:A Skarner:JT Smolder:AM Sona:S Soraka:S Swain:SMA
Sylas:MJ Syndra:M TahmKench:TS Taliyah:JM Talon:JM Taric:S Teemo:T Thresh:S Tristana:AM Trundle:JT Tryndamere:T TwistedFate:M
Twitch:AJ Udyr:JT Urgot:T Varus:AM Vayne:AT Veigar:M Velkoz:SM Vex:M Vi:J Viego:J Viktor:M Vladimir:MT Volibear:TJ Warwick:JT
Xayah:A Xerath:MS XinZhao:J Yasuo:MTA Yone:MT Yorick:T Yunara:A Yuumi:S Zaahen:TJ Zac:JT Zed:MJ Zeri:A Ziggs:AM Zilean:SM Zoe:M
Zyra:SJ Locke:MJ`;

export const POSITIONS: Record<string, Role[]> = {};
POS.split(/\s+/).forEach((t) => {
  const [id, r] = t.split(':');
  if (id && r) POSITIONS[id] = r.split('').map((c) => R[c]);
});

const set = (s: string) => new Set(s.split(/\s+/).filter(Boolean));

/** Archetypes drive fallback builds, runes, game plans and team-comp maths. */
const ARCH_LIST: Record<Archetype, string> = {
  marksman:
    'Aphelios Ashe Caitlyn Draven Ezreal Jhin Jinx Lucian MissFortune Nilah Samira Sivir Smolder Tristana Twitch Varus Xayah Yunara Zeri Kaisa Corki Akshan Quinn Kindred Senna',
  onhit: 'MasterYi KogMaw Kalista Vayne Belveth',
  mage: 'Anivia AurelionSol Azir Hwei Lissandra Lux Malzahar Mel Orianna Seraphine Syndra Taliyah TwistedFate Veigar Velkoz Viktor Xerath Ziggs Zoe Brand Zyra Karthus Heimerdinger Vex Neeko Annie Cassiopeia Ryze',
  apburst: 'Ahri Akali Aurora Diana Ekko Evelynn Fizz Katarina Kassadin Leblanc Elise Nidalee Sylas Kennen',
  battlemage: 'Mordekaiser Rumble Swain Vladimir Lillia Gwen Fiddlesticks',
  aponhit: 'Kayle Teemo',
  adassassin: 'Khazix Naafiri Qiyana Rengar Shaco Talon Zed Graves Pyke Locke',
  bruiser:
    'Aatrox Ambessa Camille Darius Fiora Garen Gnar Hecarim Illaoi Irelia Jax Jayce JarvanIV Kled LeeSin Nasus Olaf Pantheon Renekton Riven Sett Trundle Urgot Vi Viego Volibear Warwick XinZhao Yorick MonkeyKing Udyr Briar Nocturne Zaahen Kayn Shyvana RekSai',
  critskirmisher: 'Yasuo Yone Tryndamere Gangplank',
  tank: 'Amumu Chogath DrMundo KSante Malphite Maokai Ornn Poppy Rammus Sejuani Shen Sion Skarner TahmKench Zac Nunu Gragas Galio Singed',
  engagesupport: 'Alistar Blitzcrank Braum Leona Nautilus Rakan Rell Thresh Taric',
  enchanter: 'Janna Karma Lulu Milio Nami Renata Sona Soraka Yuumi Zilean Bard Ivern Morgana',
};

export const ARCH: Record<string, Archetype> = {};
(Object.entries(ARCH_LIST) as [Archetype, string][]).forEach(([a, s]) => s.split(' ').forEach((id) => (ARCH[id] = a)));

/** Champions that deal mostly magic damage. */
export const AP =
  set(`Ahri Akali Amumu Anivia Annie AurelionSol Aurora Azir Brand Cassiopeia Chogath Diana Ekko Elise Evelynn Fiddlesticks
Fizz Galio Gragas Gwen Heimerdinger Hwei Ivern Janna Karma Karthus Kassadin Katarina Kayle Kennen Leblanc Lillia Lissandra Lulu Lux
Malphite Malzahar Maokai Mel Milio Mordekaiser Morgana Nami Neeko Nidalee Nunu Orianna Rumble Ryze Seraphine Singed Sona Soraka Swain
Sylas Syndra Taliyah Teemo TwistedFate Veigar Velkoz Vex Viktor Vladimir Xerath Yuumi Zac Ziggs Zilean Zoe Zyra Sejuani Amumu Rammus
Bard Renata Taric Leona Nautilus Rell Alistar Braum Thresh Shen Sion Ornn Poppy Skarner TahmKench DrMundo KSante Elise Brand`);

/** Tanks and supports deal little damage: they count as "utility" in damage maths. */
export const UTILITY_ARCH = new Set<Archetype>(['tank', 'engagesupport', 'enchanter']);

export type Trait = 'early' | 'late' | 'engage' | 'peel' | 'poke' | 'hypercarry' | 'followup' | 'knockup';

export const TRAITS: Record<Trait, Set<string>> = {
  early:
    set(`Renekton Draven LeeSin Elise Pantheon Lucian Darius Olaf XinZhao Rengar Nidalee Shaco Leblanc Talon Qiyana Kalista Caitlyn
    Blitzcrank Leona Pyke JarvanIV Graves Kled Jayce Volibear Udyr Sett Ambessa Briar Naafiri Lee Draven Tristana Samira Nautilus
    Rell Alistar Renata Kayn Khazix Evelynn Sylas Zed Irelia Riven Camille Trundle Warwick Rumble Gragas Taliyah Ekko Akshan Quinn Vi`),
  late: set(`Kayle Kassadin Vayne Jinx KogMaw Nasus Veigar Aphelios Twitch Smolder Senna Kaisa Zeri MasterYi Gwen Jax Azir Ryze
    Cassiopeia AurelionSol Viktor Vladimir Yunara Sivir Belveth Kindred Ornn Sion Chogath Karthus Anivia Tryndamere Fiora Gangplank
    Xayah Seraphine Hwei Mel Aurora Ezreal Orianna Kayn Viego Zilean Soraka Yuumi Sona Malphite Shyvana Udyr Yorick`),
  engage:
    set(`Malphite Amumu Leona Nautilus Rell Alistar Rakan Sejuani Zac JarvanIV Hecarim Ornn Sion Vi Diana MonkeyKing Kennen
    Galio Lissandra Rammus Maokai Gragas Skarner Nunu Orianna Thresh Blitzcrank Ashe Neeko Annie Fiddlesticks KSante Poppy Sett
    Briar Warwick Volibear XinZhao LeeSin Camille Shen Varus Zaahen Ambessa Pantheon Rengar Seraphine`),
  peel: set(`Janna Lulu Milio Nami Soraka Yuumi Karma Braum Taric Renata Zilean Sona Thresh Ivern TahmKench Bard Morgana Lux Alistar
    Rakan Seraphine Poppy Lissandra Anivia Gragas Shen Galio Rell Mel Senna`),
  poke: set(`Xerath Ziggs Jayce Velkoz Lux Ezreal Varus Hwei Zoe Nidalee Caitlyn Jhin Corki Karma Mel Brand Smolder Seraphine
    Heimerdinger Zyra Taliyah Syndra Viktor AurelionSol Kennen Gangplank Quinn Teemo Kogmaw Ashe Senna Sona Nami`),
  hypercarry:
    set(`Jinx KogMaw Vayne Twitch Aphelios Kaisa Zeri Smolder Yunara MasterYi Kayle Kassadin Jhin Xayah Sivir Jax
    Tryndamere Belveth Kindred Ezreal Draven Nilah Samira Veigar Azir`),
  followup:
    set(`Yasuo Yone Samira MissFortune Orianna Kennen Katarina Kaisa Brand Diana Viego Fiddlesticks Kayn Akali Ekko
    Malzahar Xayah Talon Zed Qiyana Sylas Hwei Neeko Seraphine Ziggs Jinx Draven Lillia Rumble Karthus Gwen`),
  knockup:
    set(`Malphite Alistar Gragas Yone Rell Rakan Gnar JarvanIV Ornn Sion Vi Zac Janna Kalista RekSai LeeSin MonkeyKing
    Blitzcrank Aatrox Poppy Nautilus Cassiopeia Qiyana Yasuo Chogath Diana Tristana Ziggs Skarner Volibear Kennen Sett Ambessa`),
};
TRAITS.poke.add('KogMaw');

/** Champion → champions that counter it (curated). */
export const COUNTERS: Record<string, string[]> = {
  Yasuo: ['Annie', 'Malzahar', 'Renekton', 'Pantheon', 'Vex'],
  Yone: ['Renekton', 'Pantheon', 'Vex', 'Malzahar', 'Akali'],
  Zed: ['Lissandra', 'Malzahar', 'Galio', 'Vex', 'Annie'],
  Akali: ['Galio', 'Malzahar', 'Vex', 'Lissandra', 'Renekton'],
  Katarina: ['Galio', 'Diana', 'Lissandra', 'Vex', 'Kassadin'],
  Fizz: ['Lissandra', 'Galio', 'Vex', 'Malzahar'],
  Leblanc: ['Galio', 'Kassadin', 'Lissandra', 'Malzahar'],
  Ahri: ['Kassadin', 'Galio', 'Fizz', 'Yasuo'],
  Syndra: ['Fizz', 'Kassadin', 'Zed', 'Yasuo'],
  Xerath: ['Fizz', 'Zed', 'Kassadin', 'Katarina'],
  Lux: ['Fizz', 'Zed', 'Kassadin', 'Yasuo'],
  Veigar: ['Kassadin', 'Xerath', 'Fizz', 'Malzahar'],
  Kassadin: ['Pantheon', 'Talon', 'Zed', 'Tristana'],
  Darius: ['Vayne', 'Quinn', 'Kayle', 'Gnar', 'Teemo'],
  Garen: ['Vayne', 'Kayle', 'Teemo', 'Quinn'],
  Fiora: ['Malphite', 'Poppy', 'Teemo', 'Pantheon'],
  Riven: ['Renekton', 'Poppy', 'Malphite', 'Jax'],
  Irelia: ['Volibear', 'Sett', 'Poppy', 'Warwick'],
  Jax: ['Malphite', 'Teemo', 'Kennen', 'Poppy'],
  Teemo: ['Pantheon', 'Malphite', 'Kayle', 'Irelia'],
  Malphite: ['Mordekaiser', 'Cassiopeia', 'Gwen', 'Sylas'],
  Nasus: ['Darius', 'Teemo', 'Vayne', 'Quinn', 'Renekton'],
  Mordekaiser: ['Fiora', 'Vayne', 'Olaf', 'Gwen'],
  Renekton: ['Quinn', 'Vayne', 'Illaoi', 'Teemo'],
  Sett: ['Vayne', 'Quinn', 'Teemo', 'Fiora'],
  Yorick: ['Jax', 'Irelia', 'Fiora', 'Sett'],
  Camille: ['Renekton', 'Jax', 'Poppy'],
  Gwen: ['Mordekaiser', 'Darius', 'Pantheon'],
  KSante: ['Vayne', 'Fiora', 'Gwen'],
  Tryndamere: ['Malphite', 'Teemo', 'Kennen', 'Poppy'],
  Kayle: ['Pantheon', 'Darius', 'Renekton', 'Irelia'],
  Gangplank: ['Irelia', 'Pantheon', 'Renekton'],
  Vladimir: ['Irelia', 'Pantheon', 'Kassadin', 'Fizz'],
  Cassiopeia: ['Fizz', 'Zed', 'Kassadin'],
  Viktor: ['Fizz', 'Kassadin', 'Zed', 'Yasuo'],
  Orianna: ['Fizz', 'Kassadin', 'Zed'],
  TwistedFate: ['Talon', 'Kassadin', 'Zed', 'Yasuo'],
  Talon: ['Malzahar', 'Lissandra', 'Galio', 'Vex'],
  Qiyana: ['Galio', 'Lissandra', 'Malzahar', 'Vex'],
  Diana: ['Kassadin', 'Vex', 'Galio'],
  Ekko: ['Galio', 'Malzahar', 'Vex'],
  Zoe: ['Fizz', 'Kassadin', 'Yasuo'],
  Hwei: ['Fizz', 'Zed', 'Kassadin'],
  Azir: ['Fizz', 'Zed', 'Kassadin', 'Yasuo'],
  Vayne: ['Caitlyn', 'Draven', 'Lucian'],
  Jinx: ['Draven', 'Caitlyn', 'Lucian', 'Kalista'],
  KogMaw: ['Draven', 'Caitlyn', 'Lucian'],
  Aphelios: ['Draven', 'Lucian', 'Kalista'],
  Ezreal: ['Draven', 'Caitlyn', 'Samira'],
  Kaisa: ['Caitlyn', 'Draven', 'Ziggs'],
  Caitlyn: ['Samira', 'Draven', 'Nilah'],
  Draven: ['Caitlyn', 'Varus', 'Ezreal'],
  Samira: ['Caitlyn', 'Ashe', 'Ziggs', 'Varus'],
  Twitch: ['Draven', 'Caitlyn', 'Lucian'],
  Yuumi: ['Leona', 'Nautilus', 'Blitzcrank', 'Pyke', 'Brand'],
  Soraka: ['Leona', 'Nautilus', 'Blitzcrank', 'Pyke'],
  Janna: ['Brand', 'Zyra', 'Xerath', 'Velkoz'],
  Lulu: ['Blitzcrank', 'Pyke', 'Brand', 'Zyra'],
  Nami: ['Leona', 'Pyke', 'Blitzcrank'],
  Thresh: ['Morgana', 'Braum', 'Janna', 'Taric'],
  Blitzcrank: ['Morgana', 'Braum', 'Alistar', 'Janna'],
  Leona: ['Morgana', 'Janna', 'Braum', 'Zyra'],
  Nautilus: ['Morgana', 'Braum', 'Janna'],
  Pyke: ['Braum', 'Leona', 'Alistar', 'Taric'],
  Rakan: ['Morgana', 'Braum', 'Janna'],
  Senna: ['Blitzcrank', 'Leona', 'Nautilus', 'Pyke'],
  MasterYi: ['Rammus', 'Poppy', 'Elise', 'JarvanIV'],
  LeeSin: ['Rammus', 'Udyr', 'Warwick'],
  Khazix: ['Rengar', 'Elise', 'LeeSin', 'Vi'],
  Evelynn: ['Rammus', 'LeeSin', 'Elise'],
  Graves: ['Rammus', 'Poppy', 'Kindred'],
  Kayn: ['Rammus', 'Poppy', 'Elise'],
  Viego: ['Rammus', 'Poppy', 'LeeSin'],
  Amumu: ['Olaf', 'Kindred', 'Graves'],
  Hecarim: ['Rammus', 'Poppy', 'Nunu'],
  Shaco: ['Warwick', 'Rammus', 'Rengar'],
  Nidalee: ['Rammus', 'Rengar', 'Kindred'],
};

/** Curated pair synergies: [championA, championB, strength 1–10, why]. */
export const SYNERGY: [string, string, number, string][] = [
  ['Yasuo', 'Malphite', 10, 'Unstoppable Force → Last Breath wombo'],
  ['Yasuo', 'Alistar', 8, 'Headbutt-Pulverize knockups feed Last Breath'],
  ['Yasuo', 'Gragas', 7, 'Body slam + barrel knockups for Yasuo'],
  ['Yasuo', 'Yone', 8, 'Brothers share knockups (and the blame)'],
  ['Yasuo', 'Gnar', 7, 'Mega Gnar ult sets up Last Breath'],
  ['Yasuo', 'Rakan', 7, 'Rakan knockups into Yasuo ult'],
  ['Yasuo', 'Diana', 6, 'Diana pulls everybody into a tornado'],
  ['Yone', 'Malphite', 8, 'Two AoE ults land in the same spot'],
  ['Xayah', 'Rakan', 10, 'Lovebirds: shared recall & doubled engage'],
  ['Kalista', 'Thresh', 8, "Fate's Call into Death Sentence = double hooks"],
  ['Kalista', 'Alistar', 8, 'Throw Ali into the backline'],
  ['Kalista', 'Rell', 7, "Rell crash-landing via Fate's Call"],
  ['Lucian', 'Nami', 9, "Tidecaller's Blessing procs Lightslinger fast"],
  ['Lucian', 'Braum', 8, 'Lucian procs Concussive Blows in one rotation'],
  ['Samira', 'Nautilus', 9, 'Point-and-click CC for Samira all-ins'],
  ['Samira', 'Rell', 9, 'Rell magnetizes the team, Samira styles on them'],
  ['Samira', 'Leona', 8, 'Leona lock-down = S-rank Samira'],
  ['Samira', 'Alistar', 8, 'Knockups extend Wild Rush'],
  ['Jinx', 'Lulu', 8, 'Polymorph peel + Wild Growth hypercarry'],
  ['Jinx', 'Janna', 8, 'Monsoon keeps Get Excited! going'],
  ['Jinx', 'Thresh', 7, 'Lantern safety for an immobile carry'],
  ['Jinx', 'Milio', 8, 'Milio range bonus = rockets from orbit'],
  ['KogMaw', 'Lulu', 10, 'Classic protect-the-Kog purr-fection'],
  ['KogMaw', 'Yuumi', 9, 'Attach to the artillery and purr'],
  ['KogMaw', 'Janna', 8, 'Peel the slow tower of acid'],
  ['KogMaw', 'Braum', 8, 'Braum shield in front of the Kog'],
  ['Twitch', 'Lulu', 9, 'Invisible rat + Whimsy = surprise'],
  ['Twitch', 'Yuumi', 8, 'Stealthy kitty ambushes'],
  ['Zeri', 'Yuumi', 9, 'The infamous Zeri-Yuumi zoomies'],
  ['Zeri', 'Lulu', 8, 'Speed stacking for days'],
  ['Vayne', 'Lulu', 8, 'Lulu keeps the glass cannon alive'],
  ['Aphelios', 'Thresh', 7, "Thresh lantern covers Aphelios's lack of mobility"],
  ['Aphelios', 'Milio', 7, 'Range + cleanse for the weapon juggler'],
  ['Kaisa', 'Nautilus', 9, 'Naut CC → Plasma stacks → Killer Instinct'],
  ['Kaisa', 'Leona', 8, 'Plasma procs on Leona CC'],
  ['Kaisa', 'Rell', 8, "Rell engage, Kai'Sa follows with ult"],
  ['Ezreal', 'Karma', 7, 'Poke-lane wins with shields and Qs'],
  ['Ezreal', 'Yuumi', 7, 'Long-range poke with a cat on top'],
  ['MissFortune', 'Leona', 8, 'Leona stuns, Bullet Time finishes'],
  ['MissFortune', 'Amumu', 9, 'Curse of the Sad Mummy into Bullet Time'],
  ['MissFortune', 'Sona', 7, 'Crescendo + Bullet Time = wombo'],
  ['Sona', 'Taric', 8, 'Sona+Taric kitty-cuddle synergy'],
  ['Jhin', 'Zyra', 8, 'Roots for 4th-shot guaranteed'],
  ['Jhin', 'Xerath', 6, 'Artillery couple'],
  ['Caitlyn', 'Lux', 8, 'Snared targets = free headshots'],
  ['Caitlyn', 'Morgana', 8, 'Dark Binding → traps → headshot'],
  ['Draven', 'Thresh', 8, 'Hook into spinning axes'],
  ['Draven', 'Leona', 8, 'Level 2 all-in kitty'],
  ['Orianna', 'Malphite', 9, 'Ball on Malphite = Shockwave wombo'],
  ['Orianna', 'JarvanIV', 8, 'Cataclysm cage + Shockwave'],
  ['Orianna', 'Nocturne', 7, 'Ball delivered via Paranoia'],
  ['Orianna', 'Rakan', 7, 'Ball-on-Rakan engage'],
  ['Kennen', 'JarvanIV', 8, 'Trap them in a cage of lightning'],
  ['Galio', 'JarvanIV', 7, 'Global ult + cage'],
  ['Katarina', 'Amumu', 8, 'Mummy holds them, Kat resets'],
  ['TwistedFate', 'Nocturne', 9, 'Double global gank pressure'],
  ['TwistedFate', 'Shen', 8, 'Destiny + Stand United = map control'],
  ['Shen', 'Nocturne', 7, 'Global dive duo'],
  ['Taric', 'MasterYi', 8, 'Invulnerable Highlander'],
  ['Rumble', 'JarvanIV', 7, 'Equalizer the cage'],
  ['Senna', 'TahmKench', 8, 'Bot lane soul-collecting buddies'],
  ['Nilah', 'Taric', 8, 'Shared heals & shields'],
  ['Nilah', 'Yuumi', 7, 'Nilah amplifies kitty heals'],
  ['Varus', 'Ashe', 7, 'Chain CC from range'],
  ['Ashe', 'Sejuani', 7, 'Frost synergy for permafreeze'],
  ['Neeko', 'MissFortune', 7, 'Pop Blossom + Bullet Time'],
  ['Zac', 'Yasuo', 7, 'Elastic Slingshot knockup'],
  ['MonkeyKing', 'Yasuo', 8, 'Cyclone knockups'],
  ['Milio', 'Zeri', 7, 'Range-boosted Zeri'],
  ['Lillia', 'Kennen', 6, 'Sleepy AoE teamfights'],
];

export const ARCH_LABEL: Record<Archetype, string> = {
  marksman: 'Crit marksman',
  onhit: 'On-hit carry',
  mage: 'Control mage',
  apburst: 'AP assassin',
  battlemage: 'Battle mage',
  aponhit: 'AP on-hit',
  adassassin: 'AD assassin',
  bruiser: 'Bruiser',
  critskirmisher: 'Crit skirmisher',
  tank: 'Tank',
  engagesupport: 'Engage support',
  enchanter: 'Enchanter',
};
