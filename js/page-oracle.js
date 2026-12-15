/* LoL Cats – Page 3: The Magic 8-Ball Kitty (match prediction troll oracle).
 * Real match history needs a Riot API key + a server-side proxy (and DPM.lol has no public API),
 * which a static GitHub Pages site cannot provide — so, as planned, this page is the cat oracle instead.
 */
(function () {
  const LC = window.LC;
  const { useState, useEffect } = React;
  const html = LC.html;
  const { Card, Btn, Pill, CatAvatar, SectionTitle, cx } = LC;

  // {c} = the oracle cat's champion name, {m} = random enemy champion
  LC.PREDICTIONS = [
    { k: 'win', t: 'You win. Not because of you — your jungler is simply that good. Say thank you.' },
    { k: 'win', t: 'Victory. Enemy team has four people on their first ranked game ever. Even you can\'t throw this. Probably.' },
    { k: 'win', t: 'You win in 22 minutes after the enemy top types "ff15 jungle diff". Don\'t get cocky.' },
    { k: 'win', t: 'Win. You will do nothing, get carried, and still talk about it like a pentakill.' },
    { k: 'win', t: 'You\'ll win. {c} believes in you. {c} has been wrong before.' },
    { k: 'win', t: 'Victory screen incoming. Screenshot it, it might not happen again this season.' },
    { k: 'win', t: 'You win because the enemy {m} disconnects. Skill? Never heard of her.' },
    { k: 'win', t: 'Win, and you get honored. By yourself. Wait, you can\'t do that. Exactly.' },
    { k: 'lose', t: 'Loss. Your team will flame you and for once they\'ll be right.' },
    { k: 'lose', t: 'You lose a 45-minute game at Elder because someone (you) face-checked the bush.' },
    { k: 'lose', t: 'Defeat. Enemy {m} is a smurf on a 900-day win streak. Dodge? Too late, nerd.' },
    { k: 'lose', t: 'Loss. Your support will roam mid at 2:30 and never return. Like your LP.' },
    { k: 'lose', t: 'You lose, and the surrender vote fails 4–1. Guess who voted no. Yeah.' },
    { k: 'lose', t: 'L. But hey, at least your KDA looks okay if you squint and ignore the deaths.' },
    { k: 'lose', t: 'Defeat. The kitty saw your champ select. The kitty is not optimistic.' },
    { k: 'lose', t: 'You lose because you took a "quick" Baron with 3 enemies missing. Classic.' },
    { k: 'int', t: 'You will int. Not on purpose. That\'s the sad part.' },
    { k: 'int', t: 'You\'ll flash into the enemy fountain to "bait". Nobody will understand. Including you.' },
    { k: 'int', t: 'Prediction: you dive a full-HP tower at level 2 and blame the jungler. Iconic.' },
    { k: 'int', t: 'You will steal your own team\'s dragon with Smite. You are not the jungler.' },
    { k: 'int', t: 'You will fight 1v5 because "they\'re all low". They\'re not. They never are.' },
    { k: 'int', t: 'Expect a 0/0/0 ult on a cannon minion. Peak gameplay.' },
    { k: 'feed', t: 'You go 0/10 by minute 15. The enemy {m} will name their firstborn after you.' },
    { k: 'feed', t: 'Feeding forecast: 100% chance of gold showers for the enemy laner.' },
    { k: 'feed', t: 'You will die to the same gank three times. Wards exist. Just saying.' },
    { k: 'feed', t: 'You\'re about to become the enemy\'s favourite ATM. No PIN required.' },
    { k: 'feed', t: 'Shutdown bounty on the enemy {m}: 1000g. Contributor: you. Sole contributor.' },
    { k: 'feed', t: 'You will die before minions spawn. Invade "just to check". Gray screen speedrun.' },
    { k: 'troll', t: '{c} says: ask again after you learn to last-hit.' },
    { k: 'troll', t: 'Reply hazy. Try again after uninstalling and reinstalling. Your skills, not the game.' },
    { k: 'troll', t: 'The cat refuses to answer. The cat has standards.' },
    { k: 'troll', t: '{c} looked at your match history and needs a moment. Please hold.' },
    { k: 'troll', t: 'Outlook: you\'ll type more than you farm. 3.1 CS per minute, 400 words per minute.' },
    { k: 'troll', t: 'Signs point to "mute all" in the first 30 seconds. Wise.' },
    { k: 'troll', t: 'You will spend the game pinging "?" on the jungler instead of playing. 10/10 support.' },
    { k: 'troll', t: 'Prediction unclear — Yuumi attached to the wrong player again.' },
    { k: 'troll', t: 'The 8-ball sees… a remake. Even fate didn\'t want to watch you play.' },
    { k: 'troll', t: 'You\'ll be "just one more game" for the next 4 hours. Go drink water.' },
    { k: 'troll', t: 'You will blame lag. Your ping is 12.' },
    { k: 'troll', t: 'Your teammates will be fine. You, on the other hand… meow.' },
    { k: 'win', t: 'It is certain: the enemy jungler is autofilled and crying. Free win, don\'t mess it up.' },
    { k: 'lose', t: 'Very doubtful. Your mid laner just locked in a champion they first played 3 minutes ago.' },
    { k: 'feed', t: 'Outlook: grey. Your screen, mostly. For about half the game.' },
    { k: 'int', t: 'You will "go even" in lane and lose every teamfight by walking in first as the ADC.' },
  ];
  const KIND = {
    win: { label: 'WIN', tone: 'good', icon: 'trophy' }, lose: { label: 'LOSS', tone: 'bad', icon: 'skull' },
    int: { label: 'INT', tone: 'amber', icon: 'clown' }, feed: { label: 'FEED', tone: 'wine', icon: 'drumstick' }, troll: { label: '???', tone: 'violet', icon: 'catSmirk' },
  };

  LC.OraclePage = function OraclePage({ main, setMain, noHero }) {
    const [champId, setChampId] = useState(() => main || LC.pick(LC.champions).id);
    const [state, setState] = useState('idle'); // idle | shaking | shown
    const [pred, setPred] = useState(null);
    const [name, setName] = LC.useLocalState('oracleName', '');
    const [history, setHistory] = LC.useLocalState('oracleHistory', []);
    const [pickerOpen, setPickerOpen] = useState(false);
    const c = LC.byId[champId] || LC.champions[0];

    const ask = () => {
      if (state === 'shaking') return;
      setState('shaking');
      setTimeout(() => {
        let p;
        do { p = LC.pick(LC.PREDICTIONS); } while (pred && p.t === pred.t);
        const m = LC.pick(LC.champions).name;
        const text = p.t.replace(/\{c\}/g, c.name).replace(/\{m\}/g, m);
        const full = { ...p, text, who: name.trim(), champ: c.id, at: Date.now() };
        setPred(full); setState('shown');
        setHistory((h) => [full, ...h].slice(0, 8));
      }, 1000);
    };
    useEffect(() => { const k = (e) => e.code === 'Space' && e.target === document.body && (e.preventDefault(), ask()); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
    const K = pred && KIND[pred.k];

    return html`<div>
      ${!noHero && html`<${LC.Hero} eyebrow="Page 3 · Oracle" title="Magic 8-Ball Kitty" champ=${c}
        text="Ask the cat whether you'll win your next game. The cat is honest. Brutally. Painfully. Rudely."/>`}
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <${Card} className="anim-rise relative overflow-hidden">
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-violet-400/20 blur-3xl"></div>
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-wine-400/20 blur-3xl"></div>
          <div className="relative flex flex-col items-center text-center">
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <${Pill}><${LC.Icon} name="orb" className="h-3.5 w-3.5"/>Your oracle: <b>${c.name}</b> cat</${Pill}>
              <div className="flex gap-1.5">
                <${Btn} variant="ghost" className="!px-2.5 !py-1.5 text-xs" onClick=${() => { setChampId(LC.pick(LC.champions).id); setState('idle'); }}><${LC.Icon} name="dice" className="h-3.5 w-3.5"/>Random cat</${Btn}>
                <${Btn} variant="ghost" className="!px-2.5 !py-1.5 text-xs" onClick=${() => setPickerOpen(true)}><${LC.Icon} name="paw" className="h-3.5 w-3.5"/>Choose</${Btn}>
              </div>
            </div>
            <div className="my-2"><${CatAvatar} key=${c.id} champ=${c} size=${150} animated mood=${pred && state === 'shown' && pred.k === 'win' ? 'happy' : state === 'shown' ? 'smug' : 'happy'} className="anim-pop"/></div>
            <button onClick=${ask} aria-label="Shake the magic 8-ball"
              className=${cx('eightball relative -mt-6 grid h-56 w-56 place-items-center rounded-full sm:h-64 sm:w-64', state === 'shaking' && 'anim-shake')}>
              <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,#5b3a6e_0%,#24112e_45%,#0d0612_100%)] shadow-[0_25px_60px_-15px_rgba(91,26,58,.7),inset_-10px_-20px_40px_rgba(0,0,0,.6)]"></span>
              <span className="absolute left-[22%] top-[14%] h-10 w-16 -rotate-[25deg] rounded-full bg-white/15 blur-[2px]"></span>
              <span className="relative grid h-[62%] w-[62%] place-items-center rounded-full bg-[radial-gradient(circle,#2c1a63_0%,#120a2c_75%)] p-4 shadow-[inset_0_0_20px_rgba(139,92,246,.6)]">
                ${state === 'idle' && html`<span className="font-display text-7xl font-bold text-white">8</span>`}
                ${state === 'shaking' && html`<span className="animate-pulse font-display text-sm font-bold uppercase tracking-widest text-violet-200">The cat is thinking…</span>`}
                ${state === 'shown' && pred && html`<span key=${pred.at} className="anim-reveal flex flex-col items-center">
                  
                  <span className="text-violet-200"><${LC.Icon} name=${K.icon} className="h-9 w-9"/></span>
                  <span className="font-display text-2xl font-bold tracking-wider text-violet-100">${K.label}</span>
                </span>`}
              </span>
            </button>
            <div className="mt-5 w-full max-w-md">
              <input value=${name} onInput=${(e) => setName(e.target.value)} placeholder="Summoner name (optional, for extra shame)" aria-label="Summoner name"
                className="w-full rounded-2xl border border-violet-200 bg-white px-4 py-2.5 text-center text-sm outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"/>
            </div>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <${Btn} variant="primary" className="!px-6 !py-3 !text-base" onClick=${ask} disabled=${state === 'shaking'}><${LC.Icon} name="orb" className="h-5 w-5"/>Ask the kitty</${Btn}>
              <${Btn} onClick=${() => setMain(main === c.id ? null : c.id)}>${main === c.id ? html`<${LC.Icon} name="brokenHeart" className="h-4 w-4"/>Unset main` : html`<${LC.Icon} name="heart" className="h-4 w-4"/>Set as my main`}</${Btn}>
            </div>
            <div className="mt-4 min-h-[5.5rem] w-full max-w-xl" aria-live="polite">
              ${state === 'shown' && pred && html`<div key=${pred.at} className="anim-rise relative rounded-3xl bg-gradient-to-br from-violet-600 to-wine-600 p-4 text-left text-white shadow-lg">
                <span className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-violet-600"></span>
                <div className="mb-1 text-xs font-bold uppercase tracking-widest text-white/70">${c.name} cat says${pred.who ? ' to ' + pred.who : ''}:</div>
                <p className="font-semibold leading-snug">${pred.text}</p>
              </div>`}
            </div>
            <p className="text-xs opacity-50">Tip: press Space to shake. For entertainment only — the cat is never responsible for your LP.</p>
          </div>
        <//>
        <div className="space-y-4">
          <${Card} className="anim-rise">
            <${SectionTitle} icon="scroll">Prophecy log</${SectionTitle}>
            ${history.length ? html`<ul className="space-y-2">${history.map((h, i) => html`<li key=${h.at} className="flex items-start gap-2 text-sm">
              <${Pill} tone=${KIND[h.k].tone} className="mt-0.5 shrink-0"><${LC.Icon} name=${KIND[h.k].icon} className="h-3.5 w-3.5"/>${KIND[h.k].label}</${Pill}>
              <span className="opacity-80">${h.text}</span></li>`)}</ul>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="opacity-60">Kitty win rate: ${Math.round((history.filter((h) => h.k === 'win').length / history.length) * 100)}% (sounds about right)</span>
                <button className="font-bold text-wine-600 hover:underline dark:text-wine-300" onClick=${() => setHistory([])}>clear</button></div>`
              : html`<p className="text-sm opacity-60">No prophecies yet. Be brave.</p>`}
          <//>
          <${Card} className="anim-rise">
            <${SectionTitle} icon="search">Want real stats?</${SectionTitle}>
            <p className="text-sm leading-relaxed opacity-80">The cat guesses. For real match history with scores, lead timelines and rank comparison, open the <a href="#/players" className="font-bold underline">Players</a> tab. Your most played champion becomes the site mascot.</p>
          <//>
        </div>
      </div>
      <${LC.ChampionPicker} open=${pickerOpen} onClose=${() => setPickerOpen(false)} title="Choose your oracle cat" onPick=${(id) => { setChampId(id); setState('idle'); }}/>
    </div>`;
  };
})();
