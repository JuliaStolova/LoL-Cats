/**
 * How each champion's cat looks.
 *
 * One line per champion:  Id: color=value ... ; part part part
 *   colors: fur (cat), hair, out (outfit/armour), acc (hats, weapons, magic), eye
 *   parts:  hair styles, headwear, face bits, back bits and held items (see cat-parts.tsx)
 * Color values are names from PALETTE (or any CSS color).
 * Champions without a line get a look derived from their class.
 */

export interface CatLookSpec {
  fur?: string;
  hair?: string;
  out?: string;
  acc?: string;
  eye?: string;
  parts: string[];
}

export const PALETTE: Record<string, string> = {
  white: '#f7f3f2',
  snow: '#ffffff',
  cream: '#f2e1c0',
  tan: '#d9b48f',
  skin: '#f1c7a8',
  brown: '#8b5a3c',
  dkbrown: '#5b3a26',
  black: '#2d2633',
  grey: '#9aa0b4',
  dkgrey: '#5b5f73',
  silver: '#cfd5e3',
  blonde: '#f5d36b',
  gold: '#f2b632',
  orange: '#f08a3c',
  red: '#e0413f',
  crimson: '#9f1d2e',
  pink: '#f49ac1',
  hotpink: '#ec4899',
  rose: '#f9b4c8',
  purple: '#8b5cf6',
  violet: '#6d28d9',
  lilac: '#c4b5fd',
  blue: '#3b82f6',
  navy: '#1e3a8a',
  sky: '#7dd3fc',
  cyan: '#22d3ee',
  teal: '#14b8a6',
  green: '#22c55e',
  dkgreen: '#166534',
  lime: '#a3e635',
  mint: '#86efac',
  ice: '#c7ecff',
  void: '#5b21b6',
  shadow: '#3b2f4a',
  fire: '#f97316',
  yellow: '#facc15',
  stone: '#8a8f98',
  bronze: '#b4793b',
  ocean: '#0e7490',
  jade: '#10b981',
  plum: '#7e2553',
};

const LOOK_LINES = `
Aatrox: fur=crimson eye=red out=crimson acc=crimson ; demonwings horns greatsword
Ahri: fur=white hair=black out=crimson acc=pink eye=gold ; tails9 long orb
Akali: fur=tan hair=black out=teal acc=teal eye=green ; pony mask blades
Akshan: fur=tan hair=dkbrown out=sky acc=sky eye=gold ; bangs gun
Alistar: fur=brown acc=gold eye=red ; horns
Ambessa: fur=dkbrown hair=white out=crimson acc=gold eye=gold ; pony scar blades
Amumu: fur=tan acc=green eye=sky ; bandages
Anivia: fur=ice acc=sky eye=sky ; wings ice
Annie: fur=pink hair=red out=pink acc=purple eye=green ; bob bow teddy
Aphelios: fur=silver hair=navy out=navy acc=cyan eye=sky ; bangs rifle
Ashe: fur=white hair=silver out=sky acc=sky eye=sky ; hood bow
AurelionSol: fur=navy acc=gold eye=gold ; stars crown
Aurora: fur=white hair=sky out=sky acc=lilac eye=sky ; bunnyears long staff
Azir: fur=gold acc=gold out=gold eye=gold ; spartan cape spear
Bard: fur=cream out=white acc=gold eye=gold ; hood staff stars
Belveth: fur=void hair=lilac acc=void eye=pink ; demonwings long voidspikes
Blitzcrank: fur=gold acc=gold eye=cyan ; antenna gauntlet
Brand: fur=fire acc=fire eye=yellow ; fire flame
Braum: fur=skin hair=dkbrown out=sky acc=sky eye=sky ; mustache shield
Briar: fur=rose hair=crimson out=dkgrey acc=dkgrey eye=red ; bob scar
Caitlyn: fur=cream hair=dkbrown out=purple acc=purple eye=sky ; long tophat rifle
Camille: fur=silver hair=white out=navy acc=gold eye=sky ; bob blades
Cassiopeia: fur=green hair=dkgreen out=dkgreen acc=gold eye=yellow ; long tiara
Chogath: fur=void acc=void eye=red ; voidspikes
Corki: fur=tan hair=white acc=gold eye=sky ; goggles mustache gun
Darius: fur=dkgrey hair=black out=crimson acc=crimson eye=red ; beard cape axe
Diana: fur=lilac hair=white out=navy acc=silver eye=sky ; long tiara scythe
DrMundo: fur=purple acc=sky eye=yellow ; scar axe
Draven: fur=skin hair=black out=crimson acc=crimson eye=red ; mohawk mustache axe
Ekko: fur=dkbrown hair=white out=teal acc=teal eye=cyan ; mohawk goggles sword
Elise: fur=black hair=black out=crimson acc=crimson eye=red ; spiderlegs long tiara
Evelynn: fur=violet hair=white out=hotpink acc=hotpink eye=yellow ; shadow long whip
Ezreal: fur=skin hair=blonde out=blue acc=gold eye=sky ; spiky goggles
Fiddlesticks: fur=brown acc=dkbrown eye=yellow ; witch scythe
Fiora: fur=skin hair=black out=navy acc=gold eye=sky ; bob sword
Fizz: fur=teal acc=gold eye=yellow ; spear
Galio: fur=stone acc=sky eye=sky ; wings horns
Gangplank: fur=skin hair=red out=crimson acc=dkbrown eye=sky ; tricorn beard gun
Garen: fur=cream hair=dkbrown out=blue acc=silver eye=sky ; bangs cape greatsword
Gnar: fur=orange acc=dkbrown eye=gold ; boomerang
Gragas: fur=tan hair=orange out=brown acc=brown eye=yellow ; beard
Graves: fur=skin hair=dkgrey out=brown acc=dkbrown eye=sky ; beard rifle
Gwen: fur=white hair=sky out=sky acc=navy eye=sky ; twin bow blades
Hecarim: fur=dkgrey acc=cyan eye=cyan ; spikehelm spear ice
Heimerdinger: fur=cream hair=blonde acc=dkbrown eye=sky ; spiky goggles mustache wand
Hwei: fur=dkgrey hair=black out=purple acc=gold eye=lilac ; long staff
Illaoi: fur=dkbrown hair=black out=gold acc=gold eye=green ; twin orb
Irelia: fur=skin hair=black out=crimson acc=gold eye=sky ; pony blades
Ivern: fur=brown acc=green eye=green ; leaves beard
Janna: fur=sky hair=sky out=sky acc=white eye=sky ; long staff
JarvanIV: fur=skin hair=dkbrown out=gold acc=gold eye=sky ; spartan cape spear
Jax: fur=lilac out=purple acc=purple eye=yellow ; hood mask staff
Jayce: fur=skin hair=dkbrown out=blue acc=gold eye=sky ; bangs hammer
Jhin: fur=white out=crimson acc=gold eye=red ; mask cape gun
Jinx: fur=white hair=blue out=hotpink acc=hotpink eye=pink ; twin rifle
KSante: fur=dkbrown hair=black out=gold acc=gold eye=gold ; mohawk shield
Kaisa: fur=void hair=black out=void acc=violet eye=pink ; demonwings long
Kalista: fur=mint hair=teal acc=teal eye=sky ; pony spear
Karma: fur=skin hair=black out=purple acc=gold eye=green ; long tiara orb
Karthus: fur=dkgrey acc=green eye=green ; crown staff
Kassadin: fur=void acc=void eye=pink ; hood mask sword
Katarina: fur=skin hair=red out=black acc=crimson eye=green ; long scar blades
Kayle: fur=gold hair=blonde out=gold acc=gold eye=sky ; wings halo sword
Kayn: fur=dkgrey hair=black out=crimson acc=crimson eye=red ; long scythe
Kennen: fur=navy acc=purple eye=yellow ; mask chakram
Khazix: fur=void acc=void eye=yellow ; demonwings voidspikes
Kindred: fur=white acc=sky eye=sky ; mask bow
Kled: fur=tan hair=orange acc=silver eye=yellow ; helmet mustache axe
KogMaw: fur=void acc=lime eye=lime ; voidspikes
Leblanc: fur=skin hair=black out=purple acc=gold eye=yellow ; long horns staff
LeeSin: fur=skin out=crimson acc=red eye=sky ; blindfold
Leona: fur=skin hair=orange out=gold acc=gold eye=gold ; long tiara shield
Lillia: fur=rose hair=pink out=lilac acc=rose eye=purple ; antlers flowers staff
Lissandra: fur=sky hair=white out=navy acc=ice eye=sky ; icecrown ice
Locke: fur=dkgrey hair=white out=shadow acc=fire eye=fire ; hood dagger
Lucian: fur=dkbrown hair=black out=dkgrey acc=sky eye=sky ; bangs gun
Lulu: fur=lilac hair=hotpink out=purple acc=purple eye=yellow ; witch wand
Lux: fur=cream hair=blonde out=white acc=gold eye=sky ; long tiara wand
Malphite: fur=stone acc=orange eye=orange ; crystals
Malzahar: fur=dkgrey acc=void eye=yellow ; hood staff
Maokai: fur=brown acc=green eye=green ; leaves antlers
MasterYi: fur=cream hair=dkbrown out=gold acc=yellow eye=green ; goggles katana
Mel: fur=dkbrown hair=black out=white acc=gold eye=gold ; long tiara orb
Milio: fur=skin hair=dkbrown out=orange acc=fire eye=gold ; bangs orb
MissFortune: fur=cream hair=red out=crimson acc=dkbrown eye=sky ; long tricorn gun
MonkeyKing: fur=brown acc=gold eye=gold ; circlet staff
Mordekaiser: fur=dkgrey acc=green eye=green ; spikehelm cape hammer
Morgana: fur=lilac hair=black out=purple acc=void eye=yellow ; demonwings long
Naafiri: fur=dkbrown acc=crimson eye=red ; horns dagger
Nami: fur=teal hair=red out=teal acc=gold eye=yellow ; long staff
Nasus: fur=brown acc=gold eye=gold ; tiara staff
Nautilus: fur=stone acc=ocean eye=yellow ; helmet anchor
Neeko: fur=jade hair=teal acc=pink eye=yellow ; flowers
Nidalee: fur=tan hair=black out=green acc=green eye=green ; pony spear
Nilah: fur=sky hair=blue out=navy acc=cyan eye=sky ; long whip
Nocturne: fur=shadow acc=void eye=yellow ; shadow horns blades
Nunu: fur=white acc=blue eye=sky ; scout
Olaf: fur=tan hair=blonde out=brown acc=silver eye=sky ; beard horns axe
Orianna: fur=white hair=black out=gold acc=gold eye=cyan ; bob ball
Ornn: fur=dkbrown hair=orange acc=gold eye=yellow ; horns beard hammer
Pantheon: fur=skin hair=black out=crimson acc=gold eye=sky ; spartan shield spear
Poppy: fur=sky hair=blonde out=sky acc=silver eye=sky ; twin hammer
Pyke: fur=mint out=navy acc=crimson eye=yellow ; hood mask spear
Qiyana: fur=tan hair=black out=gold acc=gold eye=green ; long tiara chakram
Quinn: fur=skin hair=dkbrown out=blue acc=gold eye=sky ; pony crossbow
Rakan: fur=gold hair=gold out=red acc=gold eye=gold ; wings long
Rammus: fur=tan acc=dkbrown eye=yellow ; spikehelm
RekSai: fur=void acc=void eye=yellow ; voidspikes
Rell: fur=dkbrown hair=white out=silver acc=silver eye=gold ; long helmet spear
Renata: fur=skin hair=black out=purple acc=teal eye=teal ; long glasses
Renekton: fur=green acc=gold eye=red ; tiara axe
Rengar: fur=tan hair=dkbrown acc=dkbrown eye=gold ; scar pony blades
Riven: fur=skin hair=white out=jade acc=jade eye=sky ; bob greatsword
Rumble: fur=sky acc=orange eye=yellow ; goggles wand
Ryze: fur=sky out=purple acc=gold eye=sky ; beard book
Samira: fur=skin hair=black out=crimson acc=gold eye=gold ; pony gun
Sejuani: fur=cream hair=white out=sky acc=silver eye=sky ; long helmet hammer
Senna: fur=dkbrown hair=white out=dkgrey acc=green eye=green ; long rifle
Seraphine: fur=pink hair=hotpink out=sky acc=pink eye=sky ; long mic
Sett: fur=tan hair=red out=white acc=gold eye=gold ; bangs gauntlet
Shaco: fur=white out=crimson acc=crimson eye=red ; jester dagger
Shen: fur=skin hair=black out=navy acc=navy eye=sky ; mask katana
Shyvana: fur=crimson hair=crimson out=crimson acc=fire eye=gold ; demonwings horns long
Singed: fur=green acc=dkbrown eye=yellow ; goggles orb
Sion: fur=dkgrey acc=crimson eye=red ; spikehelm axe
Sivir: fur=tan hair=black out=gold acc=gold eye=gold ; pony tiara chakram
Skarner: fur=lilac acc=cyan eye=cyan ; crystals
Smolder: fur=orange acc=gold eye=gold ; demonwings horns fire
Sona: fur=skin hair=sky out=sky acc=gold eye=sky ; twin harp
Soraka: fur=lilac hair=white out=white acc=gold eye=green ; long unicorn staff
Swain: fur=dkgrey hair=black out=crimson acc=black eye=red ; wings beard cape
Sylas: fur=skin hair=dkbrown out=blue acc=silver eye=sky ; long whip
Syndra: fur=lilac hair=white out=purple acc=void eye=purple ; long tiara orb
TahmKench: fur=teal acc=dkbrown eye=yellow ; tophat mustache
Taliyah: fur=dkbrown hair=black out=orange acc=stone eye=green ; long crystals
Talon: fur=skin hair=dkbrown out=navy acc=navy eye=sky ; hood mask dagger
Taric: fur=skin hair=dkbrown out=lilac acc=cyan eye=sky ; pony crystals hammer
Teemo: fur=tan acc=dkgreen eye=sky ; scout wand
Thresh: fur=dkgrey out=shadow acc=green eye=green ; hood lantern
Tristana: fur=sky hair=white acc=gold eye=green ; goggles bob gun
Trundle: fur=sky hair=white acc=ice eye=sky ; crown hammer
Tryndamere: fur=skin hair=black out=crimson acc=crimson eye=red ; long scar greatsword
TwistedFate: fur=skin hair=dkbrown out=crimson acc=dkbrown eye=gold ; cowboy mustache cards
Twitch: fur=green acc=dkgrey eye=yellow ; crossbow
Udyr: fur=tan acc=dkbrown eye=sky ; beard
Urgot: fur=stone acc=green eye=green ; spikehelm gun
Varus: fur=lilac hair=black out=purple acc=hotpink eye=pink ; long bow
Vayne: fur=skin hair=black out=black acc=crimson eye=red ; bob glasses crossbow
Veigar: fur=navy acc=purple eye=yellow ; wizard staff
Velkoz: fur=void acc=void eye=pink ; voidspikes
Vex: fur=dkgrey hair=black out=shadow acc=shadow eye=sky ; hood shadow
Vi: fur=skin hair=hotpink out=dkgrey acc=sky eye=sky ; bob goggles gauntlet
Viego: fur=silver hair=black out=teal acc=mint eye=mint ; crown greatsword
Viktor: fur=dkgrey out=dkgrey acc=gold eye=fire ; hood staff
Vladimir: fur=white hair=white out=crimson acc=crimson eye=red ; bangs cape orb
Volibear: fur=white acc=cyan eye=cyan ; spikehelm
Warwick: fur=grey acc=crimson eye=red ; scar gauntlet
Xayah: fur=lilac hair=hotpink out=purple acc=purple eye=gold ; wings long blades
Xerath: fur=sky acc=gold eye=cyan ; crown orb
XinZhao: fur=skin hair=black out=crimson acc=gold eye=sky ; helmet spear
Yasuo: fur=tan hair=dkbrown out=sky acc=sky eye=sky ; topknot katana
Yone: fur=tan hair=dkbrown out=crimson acc=crimson eye=red ; topknot mask katana
Yorick: fur=stone hair=white acc=dkgreen eye=green ; hood beard staff
Yunara: fur=skin hair=dkbrown out=crimson acc=gold eye=gold ; long bow
Yuumi: fur=white acc=purple eye=sky ; book
Zaahen: fur=gold acc=gold out=gold eye=red ; horns demonwings spear
Zac: fur=green acc=lime eye=lime ;
Zed: fur=dkgrey hair=black out=dkgrey acc=crimson eye=red ; shadow mask blades
Zeri: fur=skin hair=green out=lime acc=yellow eye=green ; pony rifle
Ziggs: fur=tan hair=white acc=orange eye=yellow ; goggles beard bomb
Zilean: fur=cream hair=white out=gold acc=gold eye=sky ; beard staff
Zoe: fur=skin hair=orange out=purple acc=pink eye=sky ; long stars
Zyra: fur=green hair=red acc=green eye=yellow ; long leaves`;

export const LOOKS: Record<string, CatLookSpec> = {};
for (const line of LOOK_LINES.trim().split('\n')) {
  const m = line.match(/^(\w+):\s*(.*)$/);
  if (!m) continue;
  const [colorPart, partPart = ''] = m[2].split(';');
  const look: CatLookSpec = { parts: partPart.trim().split(/\s+/).filter(Boolean) };
  for (const kv of colorPart.trim().split(/\s+/).filter(Boolean)) {
    const [k, v] = kv.split('=') as [keyof Omit<CatLookSpec, 'parts'>, string];
    look[k] = PALETTE[v] ?? v;
  }
  LOOKS[m[1]] = look;
}
