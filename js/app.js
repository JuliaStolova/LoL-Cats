/* LoL Cats – app shell: nav, theme, router, mascot */
(function () {
  const LC = window.LC;
  const { useState, useEffect } = React;
  const html = LC.html;
  const { CatAvatar, cx } = LC;

  LC.Hero = function Hero({ eyebrow, title, text, img, champ }) {
    return html`<header className="anim-rise relative mb-5 overflow-hidden rounded-[2rem] border border-violet-200/60 bg-gradient-to-br from-violet-600 via-[#7a2a7a] to-wine-700 text-white shadow-xl shadow-violet-900/20 dark:border-violet-400/15">
      ${img && html`<img src=${img} alt="Yuumi, the Magical Cat" className="absolute inset-0 h-full w-full object-cover object-[70%_30%] opacity-90"/>`}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2b0d33]/95 via-[#4c1460]/75 to-transparent"></div>
      <div className="relative flex items-center gap-4 p-5 sm:p-8">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold uppercase tracking-[.2em] text-violet-200">${eyebrow}</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-5xl">${title}</h1>
          <p className="mt-2 max-w-xl text-sm text-violet-50/90 sm:text-base">${text}</p>
        </div>
        ${champ && html`<div className="hidden shrink-0 drop-shadow-2xl sm:block"><${CatAvatar} champ=${champ} size=${120} animated/></div>`}
      </div>
    </header>`;
  };

  function ThemeToggle({ theme, setTheme }) {
    const dark = theme === 'dark';
    return html`<button onClick=${() => setTheme(dark ? 'light' : 'dark')} aria-label=${dark ? 'Switch to light mode' : 'Switch to dark mode'} title=${dark ? 'Light mode' : 'Dark mode'}
      className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-2xl bg-violet-100 text-lg transition hover:scale-105 active:scale-95 dark:bg-white/10">
      <span className=${cx('absolute transition duration-500', dark ? 'translate-y-0 rotate-0 opacity-100' : 'translate-y-6 rotate-90 opacity-0')}><${LC.Icon} name="moon" className="h-5 w-5"/></span>
      <span className=${cx('absolute transition duration-500', dark ? '-translate-y-6 -rotate-90 opacity-0' : 'translate-y-0 rotate-0 opacity-100')}><${LC.Icon} name="sun" className="h-5 w-5"/></span>
    </button>`;
  }

  const PAGES = [
    { id: 'draft', label: 'Draft', glyph: 'draft', color: '#8b5cf6' },
    { id: 'wiki', label: 'Wiki', glyph: 'wiki', color: '#c83e6e' },
    { id: 'players', label: 'Players', glyph: 'players', color: '#a855f7' },
  ];

  function Nav({ page, theme, setTheme }) {
    const yuumi = LC.byId.Yuumi;
    return html`<nav className="sticky top-0 z-40 border-b border-violet-200/50 bg-[#fbf6ff]/80 backdrop-blur-lg dark:border-violet-400/10 dark:bg-[#150a1c]/80">
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2 sm:gap-4 sm:px-6">
        <a href="#/draft" className="group flex items-center gap-2" aria-label="LoL Cats home">
          <${LC.Img} src=${yuumi?.img} alt="Yuumi" className="h-10 w-10 rounded-2xl border-2 border-violet-400 transition group-hover:rotate-[-8deg]"/>
          <span className="hidden font-display text-xl font-bold leading-none text-violet-900 sm:block dark:text-violet-50">LoL<span className="text-wine-500"> Cats</span></span>
        </a>
        <div className="mx-auto flex items-center gap-1 rounded-2xl bg-violet-100/70 p-1 dark:bg-white/5">
          ${PAGES.map((p) => html`<a key=${p.id} href=${'#/' + p.id} aria-current=${page === p.id || (p.id === 'players' && page === 'oracle') ? 'page' : undefined}
            className=${cx('navlink flex items-center gap-1 whitespace-nowrap rounded-xl px-2 py-1.5 text-sm font-bold transition duration-200 sm:px-4',
              page === p.id || (p.id === 'players' && page === 'oracle') ? 'bg-white text-violet-900 shadow-sm dark:bg-violet-600 dark:text-white' : 'text-violet-800/80 hover:bg-white/60 dark:text-violet-200 dark:hover:bg-white/5')}>
            <span className="navcat"><${LC.NavCatIcon} glyph=${p.glyph} color=${p.color}/></span><span className="hidden xs:inline">${p.label}</span></a>`)}
        </div>
        <${ThemeToggle} theme=${theme} setTheme=${setTheme}/>
      </div>
    </nav>`;
  }

  const QUIPS = [
    'Meow! Need a pick? Try the Draft Lab.', 'I counter your jungler. Probably.', 'Pet me for +5% win rate (not guaranteed).',
    'Ward your bushes, human.', 'Have you tried NOT facechecking?', 'I\'d attach to you… if you weren\'t feeding.',
    'Bravery mode is my favourite. Chaos!', 'Ask the 8-ball. It\'s honest. Too honest.', 'Purr… that comp has no frontline.',
    'Did you buy a Control Ward this back?', '/mute all and vibe.', 'Feed me, not the enemy.',
  ];

  function Mascot({ main }) {
    const [champ, setChamp] = useState(() => (main && LC.byId[main]) || LC.pick(LC.champions));
    const [quip, setQuip] = useState(QUIPS[0]);
    const [open, setOpen] = useState(() => window.innerWidth >= 768);
    const [hearts, setHearts] = useState([]);
    useEffect(() => { if (main && LC.byId[main]) setChamp(LC.byId[main]); }, [main]);
    useEffect(() => { const t = setInterval(() => setQuip(LC.pick(QUIPS)), 14000); const h = setTimeout(() => window.innerWidth < 768 && setOpen(false), 6000); return () => { clearInterval(t); clearTimeout(h); }; }, []);
    const pet = () => {
      setOpen(true);
      setQuip(LC.pick(QUIPS));
      const id = Date.now();
      setHearts((h) => [...h, id]);
      setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 1100);
    };
    return html`<div className="fixed bottom-16 right-3 z-30 flex items-end gap-1 sm:bottom-20 sm:right-5">
      ${open && html`<div key=${quip} className="anim-pop mb-12 max-w-[190px] rounded-2xl rounded-br-sm border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-900 shadow-lg dark:border-violet-400/20 dark:bg-[#2a1736] dark:text-violet-50">
        <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-wine-500">${champ.name} cat
          <button onClick=${() => setOpen(false)} aria-label="Hide speech bubble" className="opacity-50 hover:opacity-100"><${LC.Icon} name="x" className="h-3.5 w-3.5"/></button></div>${quip}</div>`}
      <button onClick=${pet} aria-label=${'Pet the ' + champ.name + ' cat'} className="relative transition hover:-translate-y-1 active:scale-95">
        ${hearts.map((h) => html`<span key=${h} className="heart pointer-events-none absolute left-1/2 top-0 text-xl text-wine-500"><${LC.Icon} name="heart" className="h-5 w-5"/></span>`)}
        <${CatAvatar} champ=${champ} size=${window.innerWidth < 640 ? 54 : 70} animated/>
      </button>
    </div>`;
  }

  function useRoute() {
    const get = () => (location.hash.replace(/^#\/?/, '') || 'draft').split('/').map(decodeURIComponent);
    const [parts, setParts] = useState(get);
    useEffect(() => { const f = () => setParts(get()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
    return parts;
  }

  function Loading({ error }) {
    return html`<div className="grid min-h-screen place-items-center p-6 text-center">
      <div><div className="loader-cat mx-auto mb-4 grid place-items-center text-violet-600 dark:text-violet-300"><${LC.Icon} name="cat" className="h-16 w-16"/></div>
        <p className="font-display text-xl font-bold text-violet-800 dark:text-violet-100">${error ? 'The kitties got lost' : 'Herding kitties from the Rift…'}</p>
        ${error && html`<p className="mt-2 text-sm opacity-70">${String(error)}</p>`}</div>
    </div>`;
  }

  function App() {
    const [ready, setReady] = useState(false);
    const [err, setErr] = useState(null);
    const [theme, setTheme] = LC.useLocalState('theme', () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    const [main, setMain] = LC.useLocalState('main', null);
    const parts = useRoute();
    const page = ['draft', 'wiki', 'oracle', 'players'].includes(parts[0]) ? parts[0] : 'draft';
    useEffect(() => { document.documentElement.classList.toggle('dark', theme === 'dark'); }, [theme]);
    useEffect(() => { LC.load().then(() => setReady(true)).catch(setErr); }, []);
    useEffect(() => { document.title = { draft: 'Draft Lab', wiki: 'Kitty Wiki', oracle: '8-Ball Kitty', players: 'Players' }[page] + ' · LoL Cats'; }, [page]);
    if (!ready) return html`<${Loading} error=${err}/>`;
    return html`<div className="min-h-screen">
      <${Nav} page=${page} theme=${theme} setTheme=${setTheme}/>
      ${LC.offline && html`<div className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">Offline kitty mode: Riot's Data Dragon could not be reached, so images and item data are missing.</div>`}
      <main key=${page === 'oracle' ? 'players' : page} className="page-enter mx-auto max-w-7xl px-3 pb-28 pt-5 sm:px-6">
        ${page === 'draft' && html`<${LC.DraftPage}/>`}
        ${page === 'wiki' && html`<${LC.WikiPage} parts=${parts}/>`}
        ${(page === 'oracle' || page === 'players') && html`<${LC.PlayersPage} parts=${parts} main=${main} setMain=${setMain}/>`}
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-24 text-center text-xs text-violet-900/50 dark:text-violet-100/40">
        Made with <${LC.Icon} name="heart" className="h-3 w-3 align-[-1px] text-wine-400"/> and catnip · Data from Riot Data Dragon ${LC.version ? '(patch ' + LC.version + ')' : ''}<br/>
        LoL Cats isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and League of Legends are trademarks or registered trademarks of Riot Games, Inc.
      </footer>
      <${Mascot} main=${main}/>
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
})();
