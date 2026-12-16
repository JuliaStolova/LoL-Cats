/**
 * The Magic 8-Ball Kitty's answers. Pure fun: none of this is analytics.
 * {c} = the oracle cat's champion name, {m} = a random enemy champion.
 */
export type PredictionKind = 'win' | 'lose' | 'int' | 'feed' | 'troll';

export interface Prediction {
  k: PredictionKind;
  t: string;
}

export const PREDICTIONS: Prediction[] = [
  { k: 'win', t: 'You win. Not because of you — your jungler is simply that good. Say thank you.' },
  {
    k: 'win',
    t: "Victory. Enemy team has four people on their first ranked game ever. Even you can't throw this. Probably.",
  },
  { k: 'win', t: 'You win in 22 minutes after the enemy top types "ff15 jungle diff". Don\'t get cocky.' },
  { k: 'win', t: 'Win. You will do nothing, get carried, and still talk about it like a pentakill.' },
  { k: 'win', t: "You'll win. {c} believes in you. {c} has been wrong before." },
  { k: 'win', t: 'Victory screen incoming. Screenshot it, it might not happen again this season.' },
  { k: 'win', t: 'You win because the enemy {m} disconnects. Skill? Never heard of her.' },
  { k: 'win', t: "Win, and you get honored. By yourself. Wait, you can't do that. Exactly." },
  { k: 'lose', t: "Loss. Your team will flame you and for once they'll be right." },
  { k: 'lose', t: 'You lose a 45-minute game at Elder because someone (you) face-checked the bush.' },
  { k: 'lose', t: 'Defeat. Enemy {m} is a smurf on a 900-day win streak. Dodge? Too late, nerd.' },
  { k: 'lose', t: 'Loss. Your support will roam mid at 2:30 and never return. Like your LP.' },
  { k: 'lose', t: 'You lose, and the surrender vote fails 4–1. Guess who voted no. Yeah.' },
  { k: 'lose', t: 'L. But hey, at least your KDA looks okay if you squint and ignore the deaths.' },
  { k: 'lose', t: 'Defeat. The kitty saw your champ select. The kitty is not optimistic.' },
  { k: 'lose', t: 'You lose because you took a "quick" Baron with 3 enemies missing. Classic.' },
  { k: 'int', t: "You will int. Not on purpose. That's the sad part." },
  { k: 'int', t: 'You\'ll flash into the enemy fountain to "bait". Nobody will understand. Including you.' },
  { k: 'int', t: 'Prediction: you dive a full-HP tower at level 2 and blame the jungler. Iconic.' },
  { k: 'int', t: "You will steal your own team's dragon with Smite. You are not the jungler." },
  { k: 'int', t: 'You will fight 1v5 because "they\'re all low". They\'re not. They never are.' },
  { k: 'int', t: 'Expect a 0/0/0 ult on a cannon minion. Peak gameplay.' },
  { k: 'feed', t: 'You go 0/10 by minute 15. The enemy {m} will name their firstborn after you.' },
  { k: 'feed', t: 'Feeding forecast: 100% chance of gold showers for the enemy laner.' },
  { k: 'feed', t: 'You will die to the same gank three times. Wards exist. Just saying.' },
  { k: 'feed', t: "You're about to become the enemy's favourite ATM. No PIN required." },
  { k: 'feed', t: 'Shutdown bounty on the enemy {m}: 1000g. Contributor: you. Sole contributor.' },
  { k: 'feed', t: 'You will die before minions spawn. Invade "just to check". Gray screen speedrun.' },
  { k: 'troll', t: '{c} says: ask again after you learn to last-hit.' },
  { k: 'troll', t: 'Reply hazy. Try again after uninstalling and reinstalling. Your skills, not the game.' },
  { k: 'troll', t: 'The cat refuses to answer. The cat has standards.' },
  { k: 'troll', t: '{c} looked at your match history and needs a moment. Please hold.' },
  { k: 'troll', t: "Outlook: you'll type more than you farm. 3.1 CS per minute, 400 words per minute." },
  { k: 'troll', t: 'Signs point to "mute all" in the first 30 seconds. Wise.' },
  { k: 'troll', t: 'You will spend the game pinging "?" on the jungler instead of playing. 10/10 support.' },
  { k: 'troll', t: 'Prediction unclear — Yuumi attached to the wrong player again.' },
  { k: 'troll', t: "The 8-ball sees… a remake. Even fate didn't want to watch you play." },
  { k: 'troll', t: 'You\'ll be "just one more game" for the next 4 hours. Go drink water.' },
  { k: 'troll', t: 'You will blame lag. Your ping is 12.' },
  { k: 'troll', t: 'Your teammates will be fine. You, on the other hand… meow.' },
  { k: 'win', t: "It is certain: the enemy jungler is autofilled and crying. Free win, don't mess it up." },
  { k: 'lose', t: 'Very doubtful. Your mid laner just locked in a champion they first played 3 minutes ago.' },
  { k: 'feed', t: 'Outlook: grey. Your screen, mostly. For about half the game.' },
  { k: 'int', t: 'You will "go even" in lane and lose every teamfight by walking in first as the ADC.' },
];
