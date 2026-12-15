/* LoL Cats – game data layer.
 * Live champion / item / rune data comes from Riot's public Data Dragon CDN (no API key needed).
 * Roles, archetypes, counters and synergies are hand-curated "kitty knowledge" + heuristics,
 * so the site works on static hosting (GitHub Pages / Netlify / Vercel) without any server.
 */
(function () {
  const LC = (window.LC = window.LC || {});
  const DD = 'https://ddragon.leagueoflegends.com';

  LC.ROLES = [
    { id: 'top', label: 'Top', short: 'TOP', emoji: '🗡️' },
    { id: 'jungle', label: 'Jungle', short: 'JGL', emoji: '🌿' },
    { id: 'mid', label: 'Mid', short: 'MID', emoji: '✨' },
    { id: 'adc', label: 'Bot', short: 'ADC', emoji: '🏹' },
    { id: 'support', label: 'Support', short: 'SUP', emoji: '💖' },
  ];
  const R = { T: 'top', J: 'jungle', M: 'mid', A: 'adc', S: 'support' };

  // Champion → roles (main role first). Champions missing here get roles from their class tags.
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
  const POSITIONS = {};
  POS.split(/\s+/).forEach((t) => {
    const [id, r] = t.split(':');
    if (id) POSITIONS[id] = r.split('').map((c) => R[c]);
  });

  const set = (s) => new Set(s.split(/\s+/).filter(Boolean));

  // Archetypes drive builds, runes, game plans and team-comp maths.
  const ARCH_LIST = {
    marksman: 'Aphelios Ashe Caitlyn Draven Ezreal Jhin Jinx Lucian MissFortune Nilah Samira Sivir Smolder Tristana Twitch Varus Xayah Yunara Zeri Kaisa Corki Akshan Quinn Kindred Senna',
    onhit: 'MasterYi KogMaw Kalista Vayne Belveth',
    mage: 'Anivia AurelionSol Azir Hwei Lissandra Lux Malzahar Mel Orianna Seraphine Syndra Taliyah TwistedFate Veigar Velkoz Viktor Xerath Ziggs Zoe Brand Zyra Karthus Heimerdinger Vex Neeko Annie Cassiopeia Ryze',
    apburst: 'Ahri Akali Aurora Diana Ekko Evelynn Fizz Katarina Kassadin Leblanc Elise Nidalee Sylas Kennen',
    battlemage: 'Mordekaiser Rumble Swain Vladimir Lillia Gwen Fiddlesticks',
    aponhit: 'Kayle Teemo',
    adassassin: 'Khazix Naafiri Qiyana Rengar Shaco Talon Zed Graves Pyke Locke',
    bruiser: 'Aatrox Ambessa Camille Darius Fiora Garen Gnar Hecarim Illaoi Irelia Jax Jayce JarvanIV Kled LeeSin Nasus Olaf Pantheon Renekton Riven Sett Trundle Urgot Vi Viego Volibear Warwick XinZhao Yorick MonkeyKing Udyr Briar Nocturne Zaahen Kayn Shyvana RekSai',
    critskirmisher: 'Yasuo Yone Tryndamere Gangplank',
    tank: 'Amumu Chogath DrMundo KSante Malphite Maokai Ornn Poppy Rammus Sejuani Shen Sion Skarner TahmKench Zac Nunu Gragas Galio Singed',
    engagesupport: 'Alistar Blitzcrank Braum Leona Nautilus Rakan Rell Thresh Taric',
    enchanter: 'Janna Karma Lulu Milio Nami Renata Sona Soraka Yuumi Zilean Bard Ivern Morgana',
  };
  const ARCH = {};
  Object.entries(ARCH_LIST).forEach(([a, s]) => s.split(' ').forEach((id) => (ARCH[id] = a)));

  const AP = set(`Ahri Akali Amumu Anivia Annie AurelionSol Aurora Azir Brand Cassiopeia Chogath Diana Ekko Elise Evelynn Fiddlesticks
  Fizz Galio Gragas Gwen Heimerdinger Hwei Ivern Janna Karma Karthus Kassadin Katarina Kayle Kennen Leblanc Lillia Lissandra Lulu Lux
  Malphite Malzahar Maokai Mel Milio Mordekaiser Morgana Nami Neeko Nidalee Nunu Orianna Rumble Ryze Seraphine Singed Sona Soraka Swain
  Sylas Syndra Taliyah Teemo TwistedFate Veigar Velkoz Vex Viktor Vladimir Xerath Yuumi Zac Ziggs Zilean Zoe Zyra Sejuani Amumu Rammus
  Bard Renata Taric Leona Nautilus Rell Alistar Braum Thresh Shen Sion Ornn Poppy Skarner TahmKench DrMundo KSante Elise Brand`);
  // tanks/supports deal little damage – they are counted as "utility" in comp damage maths
  const UTILITY_ARCH = new Set(['tank', 'engagesupport', 'enchanter']);

  LC.TRAITS = {
    early: set(`Renekton Draven LeeSin Elise Pantheon Lucian Darius Olaf XinZhao Rengar Nidalee Shaco Leblanc Talon Qiyana Kalista Caitlyn
      Blitzcrank Leona Pyke JarvanIV Graves Kled Jayce Volibear Udyr Sett Ambessa Briar Naafiri Lee Draven Tristana Samira Nautilus
      Rell Alistar Renata Kayn Khazix Evelynn Sylas Zed Irelia Riven Camille Trundle Warwick Rumble Gragas Taliyah Ekko Akshan Quinn Vi`),
    late: set(`Kayle Kassadin Vayne Jinx KogMaw Nasus Veigar Aphelios Twitch Smolder Senna Kaisa Zeri MasterYi Gwen Jax Azir Ryze
      Cassiopeia AurelionSol Viktor Vladimir Yunara Sivir Belveth Kindred Ornn Sion Chogath Karthus Anivia Tryndamere Fiora Gangplank
      Xayah Seraphine Hwei Mel Aurora Ezreal Orianna Kayn Viego Zilean Soraka Yuumi Sona Malphite Shyvana Udyr Yorick`),
    engage: set(`Malphite Amumu Leona Nautilus Rell Alistar Rakan Sejuani Zac JarvanIV Hecarim Ornn Sion Vi Diana MonkeyKing Kennen
      Galio Lissandra Rammus Maokai Gragas Skarner Nunu Orianna Thresh Blitzcrank Ashe Neeko Annie Fiddlesticks KSante Poppy Sett
      Briar Warwick Volibear XinZhao LeeSin Camille Shen Varus Zaahen Ambessa Pantheon Rengar Seraphine`),
    peel: set(`Janna Lulu Milio Nami Soraka Yuumi Karma Braum Taric Renata Zilean Sona Thresh Ivern TahmKench Bard Morgana Lux Alistar
      Rakan Seraphine Poppy Lissandra Anivia Gragas Shen Galio Rell Mel Senna`),
    poke: set(`Xerath Ziggs Jayce Velkoz Lux Ezreal Varus Hwei Zoe Nidalee Caitlyn Jhin Corki Karma Mel Brand Smolder Seraphine
      Heimerdinger Zyra Taliyah Syndra Viktor AurelionSol Kennen Gangplank Quinn Teemo Kogmaw Ashe Senna Sona Nami`),
    hypercarry: set(`Jinx KogMaw Vayne Twitch Aphelios Kaisa Zeri Smolder Yunara MasterYi Kayle Kassadin Jhin Xayah Sivir Jax
      Tryndamere Belveth Kindred Ezreal Draven Nilah Samira Veigar Azir`),
    followup: set(`Yasuo Yone Samira MissFortune Orianna Kennen Katarina Kaisa Brand Diana Viego Fiddlesticks Kayn Akali Ekko
      Malzahar Xayah Talon Zed Qiyana Sylas Hwei Neeko Seraphine Ziggs Jinx Draven Lillia Rumble Karthus Gwen`),
    knockup: set(`Malphite Alistar Gragas Yone Rell Rakan Gnar JarvanIV Ornn Sion Vi Zac Janna Kalista RekSai LeeSin MonkeyKing
      Blitzcrank Aatrox Poppy Nautilus Cassiopeia Qiyana Yasuo Chogath Diana Tristana Ziggs Skarner Volibear Kennen Sett Ambessa`),
  };
  // the same trait from a raw name list (typo-safe aliases)
  LC.TRAITS.poke.add('KogMaw');

  // champion → list of champions that counter it (curated)
  LC.COUNTERS = {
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

  // curated pair synergies [a, b, strength 1-10, why]
  LC.SYNERGY = [
    ['Yasuo', 'Malphite', 10, 'Unstoppable Force → Last Breath wombo'],
    ['Yasuo', 'Alistar', 8, 'Headbutt-Pulverize knockups feed Last Breath'],
    ['Yasuo', 'Gragas', 7, 'Body slam + barrel knockups for Yasuo'],
    ['Yasuo', 'Yone', 8, 'Brothers share knockups (and the blame)'],
    ['Yasuo', 'Gnar', 7, 'Mega Gnar ult sets up Last Breath'],
    ['Yasuo', 'Rakan', 7, 'Rakan knockups into Yasuo ult'],
    ['Yasuo', 'Diana', 6, 'Diana pulls everybody into a tornado'],
    ['Yone', 'Malphite', 8, 'Two AoE ults land in the same spot'],
    ['Xayah', 'Rakan', 10, 'Lovebirds: shared recall & doubled engage'],
    ['Kalista', 'Thresh', 8, 'Fate\'s Call into Death Sentence = double hooks'],
    ['Kalista', 'Alistar', 8, 'Throw Ali into the backline'],
    ['Kalista', 'Rell', 7, 'Rell crash-landing via Fate\'s Call'],
    ['Lucian', 'Nami', 9, 'Tidecaller\'s Blessing procs Lightslinger fast'],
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
    ['Aphelios', 'Thresh', 7, 'Thresh lantern covers Aphelios\'s lack of mobility'],
    ['Aphelios', 'Milio', 7, 'Range + cleanse for the weapon juggler'],
    ['Kaisa', 'Nautilus', 9, 'Naut CC → Plasma stacks → Killer Instinct'],
    ['Kaisa', 'Leona', 8, 'Plasma procs on Leona CC'],
    ['Kaisa', 'Rell', 8, 'Rell engage, Kai\'Sa follows with ult'],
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

  LC.ARCH_LABEL = {
    marksman: 'Crit marksman', onhit: 'On-hit carry', mage: 'Control mage', apburst: 'AP assassin',
    battlemage: 'Battle mage', aponhit: 'AP on-hit', adassassin: 'AD assassin', bruiser: 'Bruiser',
    critskirmisher: 'Crit skirmisher', tank: 'Tank', engagesupport: 'Engage support', enchanter: 'Enchanter',
  };

  // Item builds by archetype (item names → resolved to ids at runtime against the live patch)
  LC.BUILDS = {
    marksman: { boots: "Berserker's Greaves", core: ['Yun Tal Wildarrows', 'Infinity Edge', 'Phantom Dancer'], situational: ["Lord Dominik's Regards", 'Bloodthirster', 'Guardian Angel', 'Mercurial Scimitar', "Runaan's Hurricane", 'Immortal Shieldbow', 'Mortal Reminder'] },
    onhit: { boots: "Berserker's Greaves", core: ['Blade of The Ruined King', "Guinsoo's Rageblade", 'Kraken Slayer'], situational: ["Wit's End", 'Terminus', "Runaan's Hurricane", 'Guardian Angel', "Sterak's Gage", 'Mercurial Scimitar'] },
    mage: { boots: "Sorcerer's Shoes", core: ["Luden's Echo", 'Shadowflame', "Rabadon's Deathcap"], situational: ['Void Staff', "Zhonya's Hourglass", "Banshee's Veil", 'Horizon Focus', 'Morellonomicon', 'Cryptbloom'] },
    apburst: { boots: "Sorcerer's Shoes", core: ['Hextech Rocketbelt', 'Shadowflame', "Zhonya's Hourglass"], situational: ["Rabadon's Deathcap", 'Void Staff', "Banshee's Veil", 'Lich Bane', 'Stormsurge', 'Cosmic Drive'] },
    battlemage: { boots: "Mercury's Treads", core: ['Riftmaker', "Liandry's Torment", 'Cosmic Drive'], situational: ["Zhonya's Hourglass", "Rylai's Crystal Scepter", 'Morellonomicon', "Banshee's Veil", "Rabadon's Deathcap", 'Void Staff'] },
    aponhit: { boots: "Berserker's Greaves", core: ["Nashor's Tooth", 'Riftmaker', "Rabadon's Deathcap"], situational: ['Lich Bane', "Zhonya's Hourglass", 'Void Staff', "Guinsoo's Rageblade", "Banshee's Veil"] },
    adassassin: { boots: 'Ionian Boots of Lucidity', core: ["Youmuu's Ghostblade", 'Profane Hydra', 'Edge of Night'], situational: ["Serylda's Grudge", 'Axiom Arc', 'Hubris', "Lord Dominik's Regards", 'Guardian Angel', 'The Collector'] },
    bruiser: { boots: 'Plated Steelcaps', core: ['Trinity Force', "Sterak's Gage", "Death's Dance"], situational: ['Black Cleaver', 'Maw of Malmortius', 'Guardian Angel', 'Spirit Visage', 'Force of Nature', "Dead Man's Plate", 'Sundered Sky', 'Spear of Shojin'] },
    critskirmisher: { boots: "Berserker's Greaves", core: ['Infinity Edge', 'Navori Flickerblade', 'Bloodthirster'], situational: ["Death's Dance", 'Immortal Shieldbow', 'Guardian Angel', 'Mortal Reminder', "Wit's End", 'Trinity Force'] },
    tank: { boots: 'Plated Steelcaps', core: ['Sunfire Aegis', 'Heartsteel', "Jak'Sho, The Protean"], situational: ['Thornmail', "Randuin's Omen", "Warmog's Armor", 'Spirit Visage', 'Force of Nature', 'Frozen Heart', 'Gargoyle Stoneplate', 'Kaenic Rookern'] },
    engagesupport: { boots: 'Plated Steelcaps', support: 'Celestial Opposition', core: ['Locket of the Iron Solari', "Shurelya's Battlesong", "Knight's Vow"], situational: ['Thornmail', 'Redemption', 'Frozen Heart', "Zeke's Convergence", 'Force of Nature', "Randuin's Omen"] },
    enchanter: { boots: 'Ionian Boots of Lucidity', support: 'Dream Maker', core: ['Echoes of Helia', "Shurelya's Battlesong", 'Moonstone Renewer'], situational: ["Mikael's Blessing", 'Staff of Flowing Water', 'Ardent Censer', 'Redemption', 'Imperial Mandate'] },
  };
  LC.SUPPORT_ITEM_BY_ARCH = { mage: "Zaz'Zak's Realmspike", battlemage: "Zaz'Zak's Realmspike", apburst: "Zaz'Zak's Realmspike", marksman: 'Bloodsong', adassassin: 'Bloodsong', tank: 'Celestial Opposition', bruiser: 'Celestial Opposition' };
  LC.JUNGLE_PET_BY_ARCH = { tank: 'Mosstomper Seedling', engagesupport: 'Mosstomper Seedling', bruiser: 'Gustwalker Hatchling' };

  LC.RUNES = {
    marksman: { keystone: 'Lethal Tempo', primary: ['Presence of Mind', 'Legend: Alacrity', 'Cut Down'], secondary: ['Magical Footwear', 'Biscuit Delivery'], shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'] },
    onhit: { keystone: 'Lethal Tempo', primary: ['Triumph', 'Legend: Alacrity', 'Coup de Grace'], secondary: ['Taste of Blood', 'Treasure Hunter'], shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'] },
    mage: { keystone: 'Arcane Comet', primary: ['Manaflow Band', 'Transcendence', 'Scorch'], secondary: ['Magical Footwear', 'Biscuit Delivery'], shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'] },
    apburst: { keystone: 'Electrocute', primary: ['Taste of Blood', 'Grisly Mementos', 'Treasure Hunter'], secondary: ['Manaflow Band', 'Transcendence'], shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'] },
    battlemage: { keystone: 'Conqueror', primary: ['Triumph', 'Legend: Haste', 'Last Stand'], secondary: ['Second Wind', 'Revitalize'], shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'] },
    aponhit: { keystone: 'Press the Attack', primary: ['Presence of Mind', 'Legend: Alacrity', 'Last Stand'], secondary: ['Celerity', 'Gathering Storm'], shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'] },
    adassassin: { keystone: 'Electrocute', primary: ['Sudden Impact', 'Sixth Sense', 'Relentless Hunter'], secondary: ['Triumph', 'Coup de Grace'], shards: ['Adaptive Force', 'Adaptive Force', 'Health Scaling'] },
    bruiser: { keystone: 'Conqueror', primary: ['Triumph', 'Legend: Haste', 'Last Stand'], secondary: ['Second Wind', 'Unflinching'], shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'] },
    critskirmisher: { keystone: 'Lethal Tempo', primary: ['Triumph', 'Legend: Alacrity', 'Last Stand'], secondary: ['Bone Plating', 'Overgrowth'], shards: ['Attack Speed', 'Adaptive Force', 'Health Scaling'] },
    tank: { keystone: 'Grasp of the Undying', primary: ['Demolish', 'Second Wind', 'Overgrowth'], secondary: ['Biscuit Delivery', 'Cosmic Insight'], shards: ['Ability Haste', 'Health', 'Health Scaling'] },
    engagesupport: { keystone: 'Aftershock', primary: ['Font of Life', 'Bone Plating', 'Unflinching'], secondary: ['Biscuit Delivery', 'Cosmic Insight'], shards: ['Ability Haste', 'Health', 'Health Scaling'] },
    enchanter: { keystone: 'Summon Aery', primary: ['Manaflow Band', 'Transcendence', 'Scorch'], secondary: ['Font of Life', 'Revitalize'], shards: ['Ability Haste', 'Adaptive Force', 'Health Scaling'] },
  };

  LC.SPELLS = {
    top: ['SummonerFlash', 'SummonerTeleport'], jungle: ['SummonerFlash', 'SummonerSmite'], mid: ['SummonerFlash', 'SummonerDot'],
    adc: ['SummonerFlash', 'SummonerHeal'], support: ['SummonerFlash', 'SummonerExhaust'],
  };
  LC.SPELL_NAMES = { SummonerFlash: 'Flash', SummonerTeleport: 'Teleport', SummonerSmite: 'Smite', SummonerDot: 'Ignite', SummonerHeal: 'Heal', SummonerExhaust: 'Exhaust' };

  LC.PLAN = {
    marksman: {
      early: 'Farm safely and trade with autos when the enemy goes for last hits. Your support decides all-ins — follow fast, never first. Respect level 2/3 spikes.',
      mid: 'Group with your support for dragons and towers. Your first two items are your spike: push side lanes only with vision and swap to mid when objectives come up.',
      late: 'You are the win condition. Stay at the edge of your max range, hit the closest safe target and let frontline/peel make space. Never face-check, ever.',
    },
    onhit: {
      early: 'Survive the lane — your strength is stacking on-hit later. Take short trades with your passive and farm under tower if needed.',
      mid: 'After Rageblade/Kraken, you can duel most champions. Take fights around objectives where you can attack for several seconds uninterrupted.',
      late: 'Hyper-carry mode: you shred tanks. Ask for peel, play around your team and walk in only after crowd control is used.',
    },
    mage: {
      early: 'Use the range of your abilities to poke and keep the wave in a good spot. Manage mana carefully and track the enemy jungler before using key spells.',
      mid: 'Shove mid, then rotate with your jungler to river and side-lanes. Zone objectives with long-range spells and control choke points.',
      late: 'Stay behind your frontline and wait for engage. One perfectly-placed ultimate wins the fight; flash forward only when cooldowns are down.',
    },
    apburst: {
      early: 'Play for level 3 and 6 all-ins. Poke with your safe ability, then commit when the enemy uses a key cooldown.',
      mid: 'Roam with mobility: catch waves, then hunt side-lanes and isolated carries. Your first item is the moment to snowball.',
      late: 'Flank, don\'t front. Wait for enemies to use crowd control, then dive the carry and get out (or Zhonya\'s).',
    },
    battlemage: {
      early: 'Short trades and wave control. You win longer fights, so avoid bad early all-ins and scale into your first big item.',
      mid: 'Take extended skirmishes around objectives — you shine in chaos. Split-push if you out-duel your lane opponent.',
      late: 'Walk into the middle of the fight once engage happens and keep casting. Zhonya\'s/defensive items keep you alive long enough to melt them.',
    },
    aponhit: {
      early: 'Weak early: farm, last-hit carefully and avoid long trades. Poke with your range when the enemy steps up.',
      mid: 'Your power spike is Nashor\'s + second item. Split-push and force the enemy to answer you.',
      late: 'Late-game monster. Stay with the team, auto-attack from max range and let your scaling do the work.',
    },
    adassassin: {
      early: 'Gank or poke the enemy laner down to an all-in range. Punish every mistake — you need an early lead to stay relevant.',
      mid: 'Roam and flank. Collect kills on squishy targets around river and side lanes; avoid grouped 5v5 frontal fights.',
      late: 'Pick carries out of position with vision control. One kill on the enemy carry can decide the game — don\'t throw your life away for a tank.',
    },
    bruiser: {
      early: 'Trade when your abilities are up and the enemy\'s are on cooldown. Control the wave to set up ganks or dives.',
      mid: 'Split-push with Teleport/mobility, or dive with your jungler. You win most 1v1s at your two-item spike.',
      late: 'Either side-lane pressure or dive the enemy backline in teamfights. Your sustain lets you stay in fights longer than squishies.',
    },
    critskirmisher: {
      early: 'Wave control and short trades with your passive. Don\'t take bad fights before your first crit item.',
      mid: 'Your power spike is IE + second crit item. Look for flanks and skirmishes where you can kill carries.',
      late: 'Side-lane pressure and clean-up. Enter fights after crowd control has been used and finish off low-HP targets.',
    },
    tank: {
      early: 'Survive and farm, or play for jungle ganks with your crowd control. Don\'t waste health on pointless trades.',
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
      late: 'Peel, heal and shield. Your #1 rule: keep your hypercarry alive — that\'s how you win.',
    },
  };

  // role-specific plans: a jungle Lillia should not get lane advice
  const JG = {
    carry: {
      early: 'Full-clear for a fast level 3–4 and farm efficiently — you scale with gold. Only gank lanes that have crowd control and a pushed-in enemy. Invade weak junglers when your lanes have priority.',
      mid: 'Take every camp you can, then show up for dragons and Grubs/Herald with your item spike. Counter-jungle the side where your laners are winning.',
      late: 'Flank or clean up after your team engages. Secure Baron/Elder with Smite, and never walk into unwarded fog alone — you are the one with the gold.',
    },
    fighter: {
      early: 'Clear fast, then look for level 3 ganks on lanes with good crowd control. Track the enemy jungler and contest scuttle crabs when your mid/bot can follow.',
      mid: 'Group for objectives and dive with your laners. Your two-item spike wins most skirmishes — force fights around dragons and towers.',
      late: 'Dive the backline or peel your carries depending on the fight. Keep Smite for Baron/Elder and look for picks with vision.',
    },
    tank: {
      early: 'Efficient clear, then gank lanes with your crowd control — tanks are strong gankers. Protect your scaling lanes from early dives.',
      mid: 'Start objectives and fights. Ward deep, set up picks, and always be close to dragon timers.',
      late: 'Engage when enemy key spells are down, or stay with your carry. Your job: crowd control, vision and Smite on objectives.',
    },
    mage: {
      early: 'Your clear is your strength — farm efficiently and keep tempo. Gank when an enemy laner overextends and your burst can finish the job.',
      mid: 'Farm your item spike, then use your damage around objectives: zone with spells and look for multi-hit combos in river fights.',
      late: 'Play from the side of fights and cast as long as you can safely. Smite and hit large groups — your AoE wins teamfights.',
    },
  };
  const SUP = {
    mage: {
      early: 'Poke the enemy bot lane whenever they walk up to last-hit, and zone with your abilities. Ward river at 2:30 for the enemy jungler.',
      mid: 'Rotate with your jungler for dragons. Your damage spells make you a threat in skirmishes — keep vision while you look for picks.',
      late: 'Stay behind the frontline and poke/zone. Land one big spell in a teamfight, and keep Control Wards on Baron/Elder.',
    },
  };

  LC.planFor = function (c, role) {
    if (role === 'jungle') {
      const g = ['marksman', 'onhit', 'critskirmisher', 'adassassin', 'apburst'].includes(c.arch) ? 'carry'
        : ['tank', 'engagesupport'].includes(c.arch) ? 'tank' : ['mage', 'battlemage', 'aponhit', 'enchanter'].includes(c.arch) ? 'mage' : 'fighter';
      return JG[g];
    }
    if (role === 'support') {
      if (['engagesupport', 'tank', 'bruiser'].includes(c.arch)) return LC.PLAN.engagesupport;
      if (['enchanter'].includes(c.arch)) return LC.PLAN.enchanter;
      return SUP.mage;
    }
    if (c.arch === 'enchanter' || c.arch === 'engagesupport') return LC.PLAN.mage; // e.g. mid Karma / Lux
    return LC.PLAN[c.arch];
  };

  LC.ROLE_TIPS = {
    top: 'Top: track the enemy jungler, use Teleport for bot-lane fights and Heralds.',
    jungle: 'Jungle: plan your path around which lanes are winning; take dragons when bot has priority.',
    mid: 'Mid: shove first and roam — mid priority decides who wins the river.',
    adc: 'Bot: farm is your lifeblood; group for dragons with your support.',
    support: 'Support: vision wins games — buy Control Wards every back.',
  };

  // ------------ Data Dragon loader ------------
  const fetchJSON = async (url) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status + ' ' + url);
    return r.json();
  };

  function fallbackChampions() {
    // offline mode: derive champions from the role map (no images)
    return Object.keys(POSITIONS).map((id, i) => ({
      id, key: String(i), name: id.replace(/([a-z])([A-Z])/g, '$1 $2'), title: 'the Offline Kitty', tags: ['Fighter'],
      info: { attack: 5, defense: 5, magic: 5, difficulty: 5 }, partype: 'Mana', blurb: '',
    }));
  }

  function rolesFromTags(c) {
    const t = c.tags || [];
    if (t[0] === 'Marksman') return ['adc'];
    if (t[0] === 'Support') return ['support'];
    if (t[0] === 'Mage') return ['mid', 'support'];
    if (t[0] === 'Assassin') return ['mid', 'jungle'];
    if (t[0] === 'Tank') return ['top', 'support'];
    return ['top', 'jungle'];
  }
  function archFromTags(c, roles) {
    const t = c.tags || [];
    if (t[0] === 'Marksman') return 'marksman';
    if (t[0] === 'Support') return roles[0] === 'support' ? 'enchanter' : 'mage';
    if (t[0] === 'Mage') return 'mage';
    if (t[0] === 'Assassin') return c.info.magic > c.info.attack ? 'apburst' : 'adassassin';
    if (t[0] === 'Tank') return roles[0] === 'support' ? 'engagesupport' : 'tank';
    return 'bruiser';
  }

  LC.load = async function () {
    let version = null, champs, items = {}, runes = [], offline = false;
    try {
      const versions = await fetchJSON(DD + '/api/versions.json');
      version = versions[0];
      const base = `${DD}/cdn/${version}/data/en_US`;
      const [c, i, r] = await Promise.all([
        fetchJSON(base + '/champion.json'), fetchJSON(base + '/item.json'), fetchJSON(base + '/runesReforged.json'),
      ]);
      champs = Object.values(c.data);
      items = i.data;
      runes = r;
    } catch (e) {
      console.warn('Data Dragon unreachable – offline kitty mode', e);
      champs = fallbackChampions();
      offline = true;
    }
    LC.version = version;
    LC.offline = offline;

    LC.champions = champs
      .map((c) => {
        const roles = POSITIONS[c.id] || rolesFromTags(c);
        const arch = ARCH[c.id] || archFromTags(c, roles);
        const dmg = UTILITY_ARCH.has(arch) ? (AP.has(c.id) ? 'AP' : 'AD') : AP.has(c.id) || ['mage', 'apburst', 'battlemage', 'aponhit'].includes(arch) ? 'AP' : 'AD';
        return {
          ...c, roles, arch, dmg,
          img: version ? `${DD}/cdn/${version}/img/champion/${c.id}.png` : null,
          splash: version ? `${DD}/cdn/img/champion/splash/${c.id}_0.jpg` : null,
          frontline: ['tank', 'engagesupport', 'bruiser'].includes(arch) || (c.tags || []).includes('Tank'),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
    LC.byId = Object.fromEntries(LC.champions.map((c) => [c.id, c]));

    // items: only Summoner's Rift, purchasable or upgraded support items; resolve duplicate names to lowest id
    const byName = {};
    const list = [];
    Object.entries(items).forEach(([id, it]) => {
      if (!it.maps || !it.maps['11']) return;
      if (it.gold && !it.gold.purchasable && !(it.from || []).includes('3867')) return;
      if ((it.tags || []).includes('Trinket') && it.gold.total === 0) return;
      if (Number(id) > 100000) return; // arena/mode variants
      const item = { id, ...it, img: `${DD}/cdn/${version}/img/item/${id}.png` };
      if (!byName[it.name] || Number(id) < Number(byName[it.name].id)) byName[it.name] = item;
    });
    Object.values(byName).forEach((x) => list.push(x));
    LC.items = list.sort((a, b) => a.name.localeCompare(b.name));
    LC.itemByName = byName;
    LC.itemById = Object.fromEntries(list.map((x) => [x.id, x]));

    LC.runeByName = {};
    LC.runeTrees = runes;
    runes.forEach((tree) => {
      LC.runeByName[tree.name] = { ...tree, img: `${DD}/cdn/img/${tree.icon}`, tree: tree.name };
      tree.slots.forEach((s) => s.runes.forEach((rn) => (LC.runeByName[rn.name] = { ...rn, img: `${DD}/cdn/img/${rn.icon}`, tree: tree.name })));
    });
    return LC;
  };

  LC.spellImg = (id) => (LC.version ? `${DD}/cdn/${LC.version}/img/spell/${id}.png` : null);
  LC.loadChampionDetail = async (id) => {
    if (!LC.version) return null;
    const d = await fetchJSON(`${DD}/cdn/${LC.version}/data/en_US/champion/${id}.json`);
    return d.data[id];
  };
  LC.abilityImg = (group, file) => `${DD}/cdn/${LC.version}/img/${group}/${file}`;
  LC.yuumiSplash = `${DD}/cdn/img/champion/splash/Yuumi_0.jpg`;
})();
