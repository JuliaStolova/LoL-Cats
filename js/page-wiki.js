/* LoL Cats – Page 2: Kitty Wiki (champions & items) */
(function () {
  const LC = window.LC;
  const { useState, useEffect, useMemo } = React;
  const html = LC.html;
  const { Card, Btn, Pill, CatAvatar, SectionTitle, cx } = LC;

  const clean = (s = '') => s.replace(/<br\s*\/?>/gi, '\n').replace(/<li>/gi, '\n• ').replace(/<[^>]+>/g, '').replace(/\{\{[^}]*\}\}/g, '…').replace(/\n{3,}/g, '\n\n').trim();
  LC.cleanText = clean;
  const tie = (a, b) => (LC.hash(a + b) % 1000) / 10000;

  LC.countersOf = (c) => {
    const cur = (LC.COUNTERS[c.id] || []).map((id) => LC.byId[id]).filter(Boolean);
    const heur = LC.champions.filter((e) => e.id !== c.id && e.roles[0] === c.roles[0] && !cur.includes(e))
      .map((e) => ({ e, s: LC.matchup(e, c, true).s + tie(e.id, c.id) })).filter((x) => x.s > 0.5).sort((a, b) => b.s - a.s).map((x) => x.e);
    return [...cur.map((e) => ({ c: e, curated: true })), ...heur.map((e) => ({ c: e }))].slice(0, 6);
  };
  LC.goodVs = (c) => {
    const cur = LC.goodAgainst(c.id).map((id) => LC.byId[id]).filter(Boolean);
    const heur = LC.champions.filter((e) => e.id !== c.id && e.roles[0] === c.roles[0] && !cur.includes(e))
      .map((e) => ({ e, s: LC.matchup(c, e, true).s + tie(c.id, e.id) })).filter((x) => x.s > 0.05).sort((a, b) => b.s - a.s).map((x) => x.e);
    return [...cur.map((e) => ({ c: e, curated: true })), ...heur.map((e) => ({ c: e }))].slice(0, 6);
  };
  LC.synergyList = (c) => {
    const cur = LC.synergiesOf(c.id).map((x) => ({ c: LC.byId[x.id], why: x.why, s: x.s + 5 })).filter((x) => x.c);
    const ids = new Set(cur.map((x) => x.c.id));
    const heur = LC.champions.filter((e) => e.id !== c.id && !ids.has(e.id) && e.roles[0] !== c.roles[0])
      .map((e) => ({ c: e, ...(LC.pairSynergy(c, e) || { s: 0 }) })).filter((x) => x.s > 0).map((x) => ({ ...x, s: x.s + tie(c.id, x.c.id) * 10 }));
    let all = [...cur, ...heur].sort((a, b) => b.s - a.s);
    if (all.length < 6) {
      // complementary fallback: damage dealers love engage & peel, engagers love follow-up damage
      const T = LC.TRAITS, have = new Set([c.id, ...all.map((x) => x.c.id)]);
      const want = T.engage.has(c.id) ? (e) => T.followup.has(e.id) || T.hypercarry.has(e.id)
        : ['enchanter'].includes(c.arch) ? (e) => T.hypercarry.has(e.id) : (e) => T.engage.has(e.id) || T.peel.has(e.id);
      const why = (e) => (T.engage.has(e.id) ? `${e.name} engages, ${c.name} cashes in` : T.peel.has(e.id) ? `${e.name} keeps ${c.name} safe` : `${c.name} sets up ${e.name}`);
      const extra = LC.champions.filter((e) => !have.has(e.id) && e.roles[0] !== c.roles[0] && want(e))
        .sort((a, b) => LC.hash(c.id + a.id) - LC.hash(c.id + b.id)).slice(0, 6 - all.length).map((e) => ({ c: e, why: why(e), s: 1 }));
      all = all.concat(extra);
    }
    return all.slice(0, 6);
  };

  LC.buildFor = (c, role = c.roles[0]) => {
    const b = LC.BUILDS[c.arch];
    const start = role === 'support' ? 'World Atlas' : role === 'jungle' ? LC.JUNGLE_PET_BY_ARCH[c.arch] || 'Scorchclaw Pup'
      : ['marksman', 'onhit', 'critskirmisher', 'adassassin'].includes(c.arch) ? "Doran's Blade"
      : ['mage', 'apburst', 'aponhit', 'battlemage', 'enchanter'].includes(c.arch) ? "Doran's Ring" : "Doran's Shield";
    const supItem = role === 'support' ? b.support || LC.SUPPORT_ITEM_BY_ARCH[c.arch] || 'Celestial Opposition' : null;
    return { start, support: supItem, boots: c.id === 'Cassiopeia' ? null : b.boots, core: b.core, situational: b.situational };
  };

  function Hero2({ c }) {
    return html`<div className="anim-rise relative mb-4 overflow-hidden rounded-[2rem] border border-violet-200/60 dark:border-violet-400/15">
      ${c.splash && html`<img src=${c.splash} alt="" className="absolute inset-0 h-full w-full object-cover object-[center_20%]"/>`}
      <div className="absolute inset-0 bg-gradient-to-r from-[#2a0f2a]/95 via-[#3b1150]/80 to-[#5b1a3a]/40"></div>
      <div className="relative flex flex-col items-center gap-4 p-5 text-white sm:flex-row sm:p-8">
        <div className="drop-shadow-xl"><${CatAvatar} champ=${c} size=${130} animated/></div>
        <div className="text-center sm:text-left">
          <button onClick=${() => (location.hash = '#/wiki')} className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-violet-200 hover:text-white"><${LC.Icon} name="arrowLeft" className="h-3.5 w-3.5"/>back to the Kitty Wiki</button>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">${c.name}</h1>
          <p className="text-lg capitalize text-violet-100/90">${c.title}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:justify-start">
            ${c.roles.map((r) => html`<span key=${r} className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur inline-flex items-center gap-1"><${LC.RoleIcon} role=${r} className="h-3.5 w-3.5"/>${LC.ROLES.find((x) => x.id === r).label}</span>`)}
            <span className="rounded-full bg-wine-500/70 px-3 py-1 text-xs font-bold">${LC.ARCH_LABEL[c.arch]}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/70 px-3 py-1 text-xs font-bold"><${LC.Icon} name=${c.dmg === 'AP' ? 'wand' : 'sword'} className="h-3.5 w-3.5"/>${c.dmg === 'AP' ? 'Magic damage' : 'Physical damage'}</span>
            <${Difficulty} value=${c.info?.difficulty || 5}/>
          </div>
        </div>
      </div>
    </div>`;
  }

  /** Readable difficulty meter: 3 bars + a word, based on Riot's 1–10 difficulty. */
  function Difficulty({ value }) {
    const lvl = value <= 3 ? 1 : value <= 7 ? 2 : 3;
    const word = ['Easy', 'Medium', 'Hard'][lvl - 1];
    return html`<span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold" title=${`Riot difficulty ${value}/10`}>
      Difficulty
      <svg viewBox="0 0 34 12" className="h-3.5 w-11" aria-hidden="true">${[0, 1, 2].map((i) => html`<rect key=${i} x=${i * 12} y=${8 - i * 4} width="9" height=${4 + i * 4} rx="1.5"
        fill=${i < lvl ? ['#6ee7b7', '#fcd34d', '#fb7185'][lvl - 1] : 'rgba(255,255,255,.28)'}/>`)}</svg>
      <span>${word}</span></span>`;
  }

  function RuneChip({ name, big }) {
    const r = LC.runeByName?.[name];
    return html`<div className="flex items-center gap-2" title=${r ? clean(r.shortDesc) : name}>
      ${r ? html`<img src=${r.img} alt="" className=${cx('rounded-full bg-[#1d0f26] p-0.5', big ? 'h-12 w-12' : 'h-8 w-8')}/>` : html`<span className="grid h-8 w-8 place-items-center rounded-full bg-violet-200 text-violet-700 dark:bg-white/10 dark:text-violet-200"><${LC.Icon} name="sparkles" className="h-4 w-4"/></span>`}
      <span className=${cx('font-bold', big ? 'text-base' : 'text-sm')}>${name}</span></div>`;
  }

  function ChampList({ title, list, empty, showWhy, icon }) {
    return html`<div>
      ${title && html`<div className="mb-2 flex items-center gap-1.5 text-sm font-bold">${icon && html`<${LC.Icon} name=${icon} className="h-4 w-4 text-violet-600 dark:text-violet-300"/>`}${title}</div>`}
      ${list.length ? html`<ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">${list.map((x) => html`<li key=${x.c.id}>
        <a href=${'#/wiki/champion/' + x.c.id} className="flex items-center gap-2 rounded-2xl p-1.5 transition hover:bg-violet-100 dark:hover:bg-white/5" title=${x.why || ''}>
          <${CatAvatar} champ=${x.c} size=${36}/><span className="min-w-0"><span className="block truncate text-sm font-bold">${x.c.name}</span>
          ${showWhy && x.why ? html`<span className="block truncate text-[11px] opacity-60">${x.why}</span>` : x.curated ? html`<span className="block text-[11px] opacity-60">kitty-verified</span>` : null}</span>
        </a></li>`)}</ul>` : html`<p className="text-sm opacity-60">${empty}</p>`}
    </div>`;
  }


  function useRiotData(c) {
    const [recs, setRecs] = useState(() => (LC.riot && c ? LC.runePagesFor(c) : undefined));
    const [sets, setSets] = useState(undefined);
    const [play, setPlay] = useState(null);
    useEffect(() => {
      if (!c) return;
      let alive = true;
      setSets(undefined); setPlay(null);
      LC.loadRiotRecs().then(() => alive && setRecs(LC.runePagesFor(c))).catch(() => alive && setRecs(null));
      LC.loadItemSets(c).then((x) => alive && setSets(x));
      LC.loadPlaystyle(c).then((x) => alive && setPlay(x));
      return () => { alive = false; };
    }, [c?.id]);
    return { recs, sets, play };
  }

  const Label = ({ children }) => html`<div className="mb-1 text-[11px] font-bold uppercase tracking-wider opacity-60">${children}</div>`;
  const Skeleton = () => html`<div className="h-24 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5"></div>`;

  /** Lane + rank + player pickers. Every lane can be chosen; the champion's usual lanes get a dot. */
  function Filters({ c, role, setRole, bracket, setBracket, who, setWho, cov }) {
    const counts = cov && (bracket === 'ALL' ? Object.values(cov).reduce((acc, x) => { Object.entries(x).forEach(([k, v]) => (acc[k] = (acc[k] || 0) + v[who])); return acc; }, {})
      : Object.fromEntries(Object.entries(cov[bracket] || {}).map(([k, v]) => [k, v[who]])));
    const chip = (on) => cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition', on ? 'bg-violet-600 text-white shadow' : 'bg-white/70 hover:bg-violet-100 dark:bg-white/5');
    return html`<${Card} className="anim-rise space-y-3 !p-3 sm:!p-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 w-14 text-xs font-bold uppercase tracking-wider opacity-60">Lane</span>
        ${LC.ROLE_IDS.map((r) => { const R = LC.ROLES.find((x) => x.id === r); const n = counts?.[LC.POS[r]]; return html`<button key=${r} onClick=${() => setRole(r)} className=${chip(role === r)}
          title=${(c.roles.includes(r) ? `${c.name} is usually played here` : `Off-lane for ${c.name}`) + (n ? ` · ${n.toLocaleString()} games collected this patch` : '')}>
          <${LC.RoleIcon} role=${r} className="h-4 w-4"/>${R.label}${c.roles.includes(r) && html`<span className=${'h-1.5 w-1.5 rounded-full ' + (role === r ? 'bg-white' : 'bg-violet-500')}></span>`}
          ${n ? html`<span className="text-[10px] opacity-60">${n.toLocaleString()}</span>` : null}</button>`; })}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 w-14 text-xs font-bold uppercase tracking-wider opacity-60">Rank</span>
        ${LC.BRACKETS.map((b) => html`<button key=${b.id} onClick=${() => setBracket(b.id)} className=${chip(bracket === b.id) + ' !px-2.5 !py-1 !text-xs'}>
          ${b.color && html`<span className="h-2.5 w-2.5 rounded-full" style=${{ background: b.color }}></span>`}${b.label}</button>`)}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 w-14 text-xs font-bold uppercase tracking-wider opacity-60">Players</span>
        <button onClick=${() => setWho('all')} className=${chip(who === 'all') + ' !px-2.5 !py-1 !text-xs'} title="Every player of every collected game in this rank">All players</button>
        <button onClick=${() => setWho('best')} className=${chip(who === 'best') + ' !px-2.5 !py-1 !text-xs'} title="Only the top-of-rank players the kitties start from (highest LP, winning record): fewer games, stronger players">Best players only</button>
      </div>
    <//>`;
  }

  const pickTxt = (x) => x && x.pick != null ? (x.pick < 0.01 ? '<1%' : LC.pct(x.pick)) : '';
  const ItemWR = ({ id, wr, g, pick, big }) => { const it = LC.itemById[String(id)]; return it ? html`<div className="flex flex-col items-center gap-0.5">
    <${LC.ItemIcon} item=${it} size=${big ? 'h-12 w-12' : 'h-10 w-10'}/>${wr != null && html`<span className="flex flex-col items-center leading-tight"><${LC.WinRate} wr=${wr} g=${g}/>
      ${pick != null && html`<span className="text-[10px] font-semibold opacity-60">picked ${pickTxt({ pick })}</span>`}</span>`}</div>` : null; };
  /** Small "also picked" row: icon + win rate + how many games. */
  const AltItems = ({ list, label = 'also picked' }) => list?.length ? html`<div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]"><span className="font-bold opacity-50">${label}</span>
    ${list.map((a) => html`<span key=${a.id} className="flex items-center gap-1" title=${`${LC.itemById[String(a.id)]?.name || ''}: ${LC.pct(a.wr)} WR in ${a.g.toLocaleString()} games`}>
      <${LC.ItemIcon} item=${LC.itemById[String(a.id)]} size="h-7 w-7"/><${LC.WinRate} wr=${a.wr} g=${a.g} pick=${a.pick}/></span>`)}</div>` : null;

  function StatsSource({ rec, bracket }) {
    const b = LC.BRACKETS.find((x) => x.id === bracket);
    const low = rec.games < LC.SOLID_STATS_GAMES;
    return html`<p className="text-sm text-violet-900/60 dark:text-violet-100/60">
      ${rec.games.toLocaleString()} ${bracket === 'ALL' ? '' : b.label + ' '}ranked games${rec.who === 'best' ? ' by the best players of the rank' : ' (all players)'} ·
      ${rec.patch === 'previous' ? 'previous patch (this one is still filling)' : 'patch ' + rec.patch} · overall <${LC.WinRate} wr=${rec.wr} g=${rec.games}/>
      ${low ? html`<span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800" title=${`Under ${LC.SOLID_STATS_GAMES} games: win rates can still move a lot`}>low confidence</span>`
        : html`<span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">solid sample</span>`}</p>`;
  }

  function StatsBuildCard({ c, role, bracket, stats }) {
    const r = stats.data.rec;
    const st = r.start.best[0], boots = r.boots.best;
    const pp = r.popularPath, coreKey = r.core.map((x) => x.id).join('-');
    return html`<${Card} className="anim-rise">
      <${SectionTitle} icon="bag">Build by win rate</${SectionTitle}>
      <div className="-mt-2 mb-3"><${StatsSource} rec=${r} bracket=${bracket}/></div>
      <p className="-mt-1 mb-3 text-xs opacity-60">Each option shows its win rate, the number of games it was picked in, and (in brackets) the share of all ${c.name} games that picked it. Options picked too rarely are left out so a lucky handful of games can't win.</p>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-6">
          ${st && html`<div><${Label}>Start</${Label}><div className="flex items-start gap-1">${st.id.map((id, i) => html`<${LC.ItemIcon} key=${i} item=${LC.itemById[String(id)]}/>`)}</div>
            <${LC.WinRate} wr=${st.wr} g=${st.g} pick=${st.pick}/></div>`}
          ${boots.length > 0 && html`<div><${Label}>Boots</${Label}>
            <div className="flex flex-wrap items-start gap-3">${boots.map((x, i) => x.id ? html`<div key=${i} className=${i ? 'opacity-75' : ''}><${ItemWR} ...${x}/></div>`
              : html`<p key=${i} className="text-sm opacity-70">No boots <${LC.WinRate} wr=${x.wr} g=${x.g} pick=${x.pick}/></p>`)}</div></div>`}
        </div>
        ${r.core.length > 0 && html`<div><${Label}>Core build, in order</${Label}>
          <div className="flex flex-wrap items-start gap-2">${r.core.map((x, i) => html`<${React.Fragment} key=${i}>${i > 0 && html`<span className="mt-3 opacity-40"><${LC.Icon} name="arrowRight" className="h-4 w-4"/></span>`}
            <div className="rounded-2xl bg-violet-50 p-2 dark:bg-white/5"><div className="mb-1 text-center text-[10px] font-black uppercase opacity-50">Item ${i + 1}</div><${ItemWR} ...${x} big/>
              ${x.alts?.length > 0 && html`<div className="mt-1.5 border-t border-violet-200/60 pt-1.5 dark:border-white/10"><${AltItems} list=${x.alts} label="or"/></div>`}
            </div></${React.Fragment}>`)}</div>
          ${pp && pp.ids.join('-') !== coreKey && html`<div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className="font-bold opacity-60">Most popular order:</span>
            ${pp.ids.map((id, i) => html`<${LC.ItemIcon} key=${i} item=${LC.itemById[String(id)]} size="h-7 w-7"/>`)}<${LC.WinRate} wr=${pp.wr} g=${pp.g} pick=${pp.pick}/></div>`}
        </div>`}
        ${r.late.length > 0 && html`<div><${Label}>Best other items (4th–6th)</${Label}><div className="flex flex-wrap gap-3">${r.late.map((x) => html`<${ItemWR} key=${x.id} ...${x}/>`)}</div></div>`}
        ${r.skills && html`<div><${Label}>Skill order</${Label}>
          <div className="mb-2 flex flex-wrap items-center gap-2"><span className="font-display text-lg font-bold">${r.skills.order.replace(/>/g, ' › ')}</span><${LC.WinRate} wr=${r.skills.wr} g=${r.skills.g} pick=${r.skills.pick}/>
            ${r.skills.first && html`<span className="text-xs opacity-60">first levels: ${r.skills.first.split('').join(' › ')}</span>`}</div>
          ${(r.skills.alt || r.skills.popular) && html`<p className="mb-2 text-xs opacity-70">${[r.skills.popular && ['Most picked', r.skills.popular], r.skills.alt && (!r.skills.popular || r.skills.alt.order !== r.skills.popular.order) && ['Also good', r.skills.alt]].filter(Boolean).map(([l, x]) =>
            html`<span key=${l} className="mr-3">${l}: <b>${x.order.replace(/>/g, ' › ')}</b> <${LC.WinRate} wr=${x.wr} g=${x.g}/></span>`)}</p>`}
          <${LC.SkillGrid} seq=${r.skills.seq} icons=${stats.icons}/>
          <p className="mt-1 text-[11px] opacity-50">Starting items and skill orders come from the ${r.timelineGames.toLocaleString()} games whose timelines were read.</p></div>`}
      </div>
      <${StatLinks} c=${c} role=${role}/>
    <//>`;
  }

  function StatLinks({ c, role }) {
    return html`<div className="mt-4 flex flex-wrap items-center gap-2 border-t border-violet-100 pt-3 text-sm dark:border-white/5">
      <span className="text-xs font-bold opacity-60">Compare on:</span>
      ${LC.statLinks(c, role).map(([n, u]) => html`<a key=${n} href=${u} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200">${n}<${LC.Icon} name="external" className="h-3 w-3"/></a>`)}
    </div>`;
  }

  function StatsNote({ stats, bracket, role, c, who }) {
    const b = LC.BRACKETS.find((x) => x.id === bracket);
    const R = LC.ROLES.find((x) => x.id === role);
    const n = stats.data?.rec?.games || 0;
    const msg = stats.status === 'unavailable' ? "Win-rate stats aren't available on this copy of the site (they're collected on the Netlify version), so this is Riot's recommendation."
      : `Not enough ${b.id === 'ALL' ? '' : b.label + ' '}${R.label} ${c.name} games${who === 'best' ? ' from the best players' : ''} collected yet (${n.toLocaleString()} so far, need ${LC.MIN_STATS_GAMES}).${who === 'best' ? ' Try "All players" – it fills about ten times faster.' : ''} The kitties collect new games every few minutes; until then this is Riot's recommendation.`;
    return html`<p className="anim-rise flex gap-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100"><${LC.Icon} name="info" className="mt-0.5 h-4 w-4"/><span>${msg}</span></p>`;
  }

  function BuildCard({ c, role, sets }) {
    const set = sets && LC.pickItemSet(sets, role);
    const b = LC.buildFor(c, role);
    const links = LC.statLinks(c, role);
    return html`<${Card} className="anim-rise">
      <${SectionTitle} icon="bag" sub=${set ? `Riot's in-game recommended build · patch ${LC.version} · items removed from the game are filtered out`
        : sets === undefined ? 'Loading Riot’s recommended build…' : `Riot has no in-game set for ${c.name}, so this is a kitty build made from current-patch ${LC.ARCH_LABEL[c.arch].toLowerCase()} items`}>Build</${SectionTitle}>
      ${sets === undefined ? html`<${Skeleton}/>` : set ? html`<div className="space-y-3">
          ${set.start.length > 0 && html`<div><${Label}>Start</${Label}><div className="flex flex-wrap items-center gap-3">
            ${set.start.slice(0, 3).map((bundle, i) => html`<${React.Fragment} key=${i}>${i > 0 && html`<span className="text-xs font-bold opacity-40">or</span>`}
              <div className="flex gap-1">${bundle.map((it, j) => html`<${LC.ItemIcon} key=${j} item=${it}/>`)}</div></${React.Fragment}>`)}</div></div>`}
          ${set.ranges.map((r, i) => html`<div key=${i}><${Label}>${LC.labelRange(r, i, set.ranges)}</${Label}>
            <div className="flex flex-wrap gap-1.5">${r.map((it) => html`<${LC.ItemIcon} key=${it.id} item=${it} size=${i <= 2 ? 'h-11 w-11' : 'h-10 w-10'}/>`)}</div></div>`)}
        </div>`
        : html`<div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4">
            <div><${Label}>Start</${Label}><div className="flex gap-1.5"><${LC.ItemIcon} name=${b.start}/>${b.support && html`<span className="self-center opacity-40">→</span><${LC.ItemIcon} name=${b.support}/>`}<${LC.ItemIcon} name="Health Potion"/></div></div>
            ${b.boots && html`<div><${Label}>Boots</${Label}><${LC.ItemIcon} name=${b.boots}/></div>`}
            <div><${Label}>Core</${Label}><div className="flex items-center gap-1.5">${b.core.map((n, i) => html`<${React.Fragment} key=${n}>${i > 0 && html`<span className="opacity-40">›</span>`}<${LC.ItemIcon} name=${n} size="h-12 w-12"/></${React.Fragment}>`)}</div></div>
          </div>
          <div><${Label}>Situational</${Label}><div className="flex flex-wrap gap-1.5">${b.situational.map((n) => html`<${LC.ItemIcon} key=${n} name=${n}/>`)}</div></div>
        </div>`}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-violet-100 pt-3 text-sm dark:border-white/5">
        <span className="text-xs font-bold opacity-60">Live win-rate builds:</span>
        ${links.map(([n, u]) => html`<a key=${n} href=${u} target="_blank" rel="noopener" className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200 inline-flex items-center gap-1">${n}<${LC.Icon} name="external" className="h-3 w-3"/></a>`)}
      </div>
    <//>`;
  }

  function PerkRow({ p, big }) {
    if (!p) return null;
    return html`<div className="flex items-center gap-2" title=${LC.cleanText(p.shortDesc || '')}>
      <img src=${p.img} alt="" className=${cx('rounded-full bg-[#1d0f26] p-0.5', big ? 'h-12 w-12' : 'h-8 w-8')}/>
      <span className=${cx('font-bold', big ? 'text-base' : 'text-sm')}>${p.name}</span></div>`;
  }

  function StatsRunesCard({ rec, c, bracket }) {
    const R = LC.riot;
    const [alt, setAlt] = useState(0);
    useEffect(() => setAlt(0), [rec]);
    if (!R) return html`<${Card}><${Skeleton}/><//>`;
    const pages = rec.runes.best;
    if (!pages.length) return null;
    const page = pages[Math.min(alt, pages.length - 1)];
    const ids = page.id;
    const pg = { primary: R.style[ids[0]], keystone: R.perk[ids[1]], minors: ids.slice(2, 5).map((i) => R.perk[i]), secondary: R.style[ids[5]], sec: ids.slice(6, 8).map((i) => R.perk[i]), shards: ids.slice(8).map((i) => R.perk[i]) };
    const sp = rec.spells.best[0];
    return html`<${Card} className="anim-rise">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <${SectionTitle} icon="sparkles" sub="Rune pages and spells ranked by win rate">Runes & spells</${SectionTitle}>
        ${pages.length > 1 && html`<div className="flex gap-1">${pages.map((x, i) => html`<button key=${i} onClick=${() => setAlt(i)}
          className=${cx('rounded-full px-3 py-1 text-xs font-bold', alt === i ? 'bg-violet-600 text-white' : 'bg-violet-100 dark:bg-white/5')}>${i === 0 ? 'Best' : 'Alt ' + i} ${Math.round(x.wr * 100)}%</button>`)}</div>`}
      </div>
      <div key=${alt} className="anim-pop">
        <p className="mb-2"><${LC.WinRate} wr=${page.wr} g=${page.g} pick=${page.pick}/>
          ${rec.runes.popular && rec.runes.popular.id.join('.') !== ids.join('.') && html`<span className="ml-2 text-xs opacity-60">· most picked page: ${R.perk[rec.runes.popular.id[1]]?.name || ''} + ${R.style[rec.runes.popular.id[5]]?.name || ''} <${LC.WinRate} wr=${rec.runes.popular.wr} g=${rec.runes.popular.g} pick=${rec.runes.popular.pick}/></span>`}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl bg-violet-50 p-3 dark:bg-white/5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider opacity-70">${pg.primary && html`<img src=${pg.primary.img} alt="" className="h-5 w-5"/>`}${pg.primary?.name}</div>
            <${PerkRow} p=${pg.keystone} big/>${pg.minors.map((p, i) => html`<${PerkRow} key=${i} p=${p}/>`)}
          </div>
          <div className="space-y-2 rounded-2xl bg-wine-50 p-3 dark:bg-white/5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider opacity-70">${pg.secondary && html`<img src=${pg.secondary.img} alt="" className="h-5 w-5"/>`}${pg.secondary?.name}</div>
            ${pg.sec.map((p, i) => html`<${PerkRow} key=${i} p=${p}/>`)}
            <div className="pt-2"><${Label}>Shards</${Label}></div>
            <div className="flex flex-wrap gap-1">${pg.shards.map((p, i) => p && html`<${Pill} key=${i}>${p.name}</${Pill}>`)}</div>
          </div>
        </div>
        ${sp && html`<div className="mt-3 flex flex-wrap items-center gap-3">
          <${Label}>Summoner spells</${Label}>
          ${sp.id.map((id) => R.spell[id] && html`<span key=${id} className="flex items-center gap-1.5 text-sm font-bold"><img src=${R.spell[id].img} alt="" className="h-8 w-8 rounded-lg"/>${R.spell[id].name}</span>`)}
          <${LC.WinRate} wr=${sp.wr} g=${sp.g} pick=${sp.pick}/>
        </div>`}
      </div>
    <//>`;
  }

  function RunesCard({ c, role, recs }) {
    const [alt, setAlt] = useState(0);
    useEffect(() => setAlt(0), [c.id, role]);
    const pages = recs && (recs.pages[role] || recs.pages[recs.positions[0]]);
    const pg = pages && pages[Math.min(alt, pages.length - 1)];
    const fallback = LC.RUNES[c.arch];
    return html`<${Card} className="anim-rise">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <${SectionTitle} icon="sparkles" sub=${pg ? `Riot's recommended rune pages, updated ${recs.date} (patch ${LC.version})` : recs === undefined ? 'Loading Riot’s rune pages…' : 'Kitty rune page'}>Runes & spells</${SectionTitle}>
        ${pages && pages.length > 1 && html`<div className="flex gap-1">${pages.map((_, i) => html`<button key=${i} onClick=${() => setAlt(i)}
          className=${cx('rounded-full px-3 py-1 text-xs font-bold', alt === i ? 'bg-violet-600 text-white' : 'bg-violet-100 dark:bg-white/5')}>${i === 0 ? 'Main' : 'Alt ' + i}</button>`)}</div>`}
      </div>
      ${recs === undefined ? html`<${Skeleton}/>` : pg ? html`<div key=${role + alt} className="anim-pop">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 rounded-2xl bg-violet-50 p-3 dark:bg-white/5">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider opacity-70">${pg.primary && html`<img src=${pg.primary.img} alt="" className="h-5 w-5"/>`}${pg.primary?.name}</div>
              <${PerkRow} p=${pg.keystone} big/>${pg.minors.map((p, i) => html`<${PerkRow} key=${i} p=${p}/>`)}
            </div>
            <div className="space-y-2 rounded-2xl bg-wine-50 p-3 dark:bg-white/5">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider opacity-70">${pg.secondary && html`<img src=${pg.secondary.img} alt="" className="h-5 w-5"/>`}${pg.secondary?.name}</div>
              ${pg.sec.map((p, i) => html`<${PerkRow} key=${i} p=${p}/>`)}
              <div className="pt-2"><${Label}>Shards</${Label}></div>
              <div className="flex flex-wrap gap-1">${pg.shards.map((p, i) => p && html`<${Pill} key=${i}>${p.name}</${Pill}>`)}</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <${Label}>Summoner spells</${Label}>
            ${pg.spells.map((s) => html`<span key=${s.id} className="flex items-center gap-1.5 text-sm font-bold"><img src=${s.img} alt="" className="h-8 w-8 rounded-lg"/>${s.name}</span>`)}
          </div>
        </div>`
        : html`<div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl bg-violet-50 p-3 dark:bg-white/5"><${RuneChip} name=${fallback.keystone} big/>${fallback.primary.map((n) => html`<${RuneChip} key=${n} name=${n}/>`)}</div>
          <div className="space-y-2 rounded-2xl bg-wine-50 p-3 dark:bg-white/5">${fallback.secondary.map((n) => html`<${RuneChip} key=${n} name=${n}/>`)}
            <div className="flex flex-wrap gap-1 pt-2">${fallback.shards.map((s, i) => html`<${Pill} key=${i}>${s}</${Pill}>`)}</div>
            <div className="flex gap-3 pt-2">${LC.SPELLS[role].map((s) => html`<span key=${s} className="flex items-center gap-1.5 text-sm font-bold"><${LC.Img} src=${LC.spellImg(s)} alt="" className="h-7 w-7 rounded-lg"/>${LC.SPELL_NAMES[s]}</span>`)}</div>
          </div></div>`}
    <//>`;
  }

  function PlaystyleCard({ play }) {
    const P = play.playstyleInfo;
    const rows = [['burst', 'Damage', P.damage], ['shield', 'Toughness', P.durability], ['swirl', 'Crowd control', P.crowdControl], ['wind', 'Mobility', P.mobility], ['heart', 'Utility', P.utility]];
    return html`<${Card} className="anim-rise">
      <${SectionTitle} icon="chart" sub="Riot's official playstyle ratings">Playstyle</${SectionTitle}>
      <ul className="space-y-2">${rows.map(([e, l, v]) => html`<li key=${l} className="flex items-center gap-2 text-sm">
        <span className="flex w-36 shrink-0 items-center gap-1.5 font-semibold"><span className="text-violet-600 dark:text-violet-300"><${LC.Icon} name=${e} className="h-4 w-4"/></span>${l}</span>
        <span className="flex flex-1 gap-1">${[1, 2, 3].map((i) => html`<span key=${i} className=${cx('h-2.5 flex-1 rounded-full', i <= v ? 'bg-gradient-to-r from-violet-500 to-wine-500' : 'bg-violet-100 dark:bg-white/10')}></span>`)}</span>
      </li>`)}</ul>
      ${play.tacticalInfo && html`<p className="mt-3 text-xs opacity-60">Damage type: ${{ kPhysical: 'physical', kMagic: 'magic', kMixed: 'mixed' }[play.tacticalInfo.damageType] || play.tacticalInfo.damageType}</p>`}
    <//>`;
  }

  function GuideCard({ c, role, d, rec }) {
    const [ph, setPh] = useState('early');
    const fb = LC.buildFor(c, role);
    const build = rec ? { start: rec.start.best[0]?.id, core: rec.core.map((x) => x.id), late: rec.late.map((x) => x.id) }
      : { start: [fb.start], core: fb.core, late: fb.situational };
    const g = LC.guideFor(c, role, { d, build, skills: rec?.skills });
    const R = LC.ROLES.find((x) => x.id === role);
    const tabs = [['early', 'sprout', 'Early game', '0–14 min'], ['mid', 'swords', 'Mid game', '14–25 min'], ['late', 'crown', 'Late game', '25+ min']];
    return html`<${Card} className="anim-rise">
      <${SectionTitle} icon="map" sub=${`${c.name} ${R.label} guide · ${LC.ARCH_LABEL[c.arch]}`}>How to play</${SectionTitle}>
      <div className="mb-3 flex flex-wrap gap-1.5" role="tablist">${tabs.map(([k, ic, l, t]) => html`<button key=${k} role="tab" aria-selected=${ph === k} onClick=${() => setPh(k)}
        className=${cx('inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 text-sm font-bold transition', ph === k ? 'bg-violet-600 text-white shadow' : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200')}>
        <${LC.Icon} name=${ic} className="h-4 w-4"/>${l}<span className="text-[11px] font-semibold opacity-60">${t}</span></button>`)}</div>
      <div key=${ph + role} className="anim-fade space-y-2.5 text-sm leading-relaxed">${g[ph].map((t, i) => html`<p key=${i} className=${i === 0 ? 'font-semibold' : 'opacity-85'}>${t}</p>`)}</div>
      <p className="mt-3 flex gap-2 rounded-2xl bg-violet-50 p-3 text-sm dark:bg-white/5"><span className="mt-0.5 text-amber-500"><${LC.Icon} name="bulb" className="h-4 w-4"/></span><span>${LC.ROLE_TIPS[role]}</span></p>
      ${d && d.allytips?.length > 0 && html`<div className="mt-3"><div className="mb-1 text-sm font-bold">Classic tips from Riot</div>
        <ul className="space-y-1 text-sm opacity-85">${d.allytips.map((t, i) => html`<li key=${i} className="flex gap-2"><span className="mt-0.5 text-violet-500"><${LC.Icon} name="paw" className="h-3.5 w-3.5"/></span><span>${clean(t)}</span></li>`)}</ul></div>`}
    <//>`;
  }

  function ChampionDetail({ id }) {
    const c = LC.byId[id];
    const [d, setD] = useState(null);
    const [role, setRole] = useState(c?.roles[0]);
    const [rawBracket, setBracket] = LC.useLocalState('wikiRank', () => { try { return JSON.parse(localStorage.getItem('lolcats:myBracket')) || 'ALL'; } catch { return 'ALL'; } });
    const bracket = LC.normBracket(rawBracket);
    const [who, setWho] = LC.useLocalState('wikiWho', 'all');
    const { recs, sets, play } = useRiotData(c);
    const stats = LC.useBuildStats(c, bracket, role, who);
    if (d && stats.data) stats.icons = Object.fromEntries(d.spells.map((s, i) => ['QWER'[i], LC.abilityImg('spell', s.image.full)]));
    useEffect(() => { setD(null); setRole(c?.roles[0]); if (c) LC.loadChampionDetail(id).then(setD).catch(() => setD(false)); window.scrollTo({ top: 0, behavior: 'smooth' }); }, [id]);
    if (!c) return html`<${Card}>Unknown kitty. <a className="font-bold underline" href="#/wiki">Back</a><//>`;
    const counters = LC.countersOf(c), good = LC.goodVs(c), syn = LC.synergyList(c);

    return html`<div>
      <${Hero2} c=${c}/>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <${Filters} c=${c} role=${role} setRole=${setRole} bracket=${bracket} setBracket=${setBracket} who=${who} setWho=${setWho} cov=${stats.data?.coverage}/>
          ${stats.status === 'loading' ? html`<${Card}><${Skeleton}/><//>`
            : stats.status === 'ok' ? html`<${StatsBuildCard} c=${c} role=${role} bracket=${bracket} stats=${stats}/><${StatsRunesCard} rec=${stats.data.rec} c=${c} bracket=${bracket}/>`
            : html`<${StatsNote} stats=${stats} bracket=${bracket} role=${role} c=${c} who=${who}/><${BuildCard} c=${c} role=${role} sets=${sets}/><${RunesCard} c=${c} role=${role} recs=${recs}/>`}
          <${GuideCard} c=${c} role=${role} d=${d} rec=${stats.status === 'ok' ? stats.data.rec : null}/>
          <${Card} className="anim-rise">
            <${SectionTitle} icon="wand">Abilities</${SectionTitle}>
            ${d === null ? html`<div className="h-24 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5"></div>`
              : d === false ? html`<p className="text-sm opacity-60">Couldn't load abilities (offline?).</p>`
              : html`<ul className="space-y-3">
                ${[{ k: 'P', name: d.passive.name, description: d.passive.description, img: LC.abilityImg('passive', d.passive.image.full) },
                  ...d.spells.map((s, i) => ({ k: 'QWER'[i], name: s.name, description: s.description, img: LC.abilityImg('spell', s.image.full), cd: s.cooldownBurn }))].map((s) => html`
                  <li key=${s.k} className="flex gap-3">
                    <div className="relative shrink-0"><img src=${s.img} alt="" className="h-12 w-12 rounded-xl border-2 border-violet-300/60"/>
                      <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-md bg-violet-700 text-[10px] font-black text-white">${s.k}</span></div>
                    <div><div className="font-bold">${s.name} ${s.cd && html`<span className="text-xs font-semibold opacity-50">⏱ ${s.cd}s</span>`}</div>
                      <p className="text-sm opacity-80">${clean(s.description)}</p></div>
                  </li>`)}
              </ul>`}
          <//>
        </div>
        <div className="space-y-4">
          ${play?.playstyleInfo && html`<${PlaystyleCard} play=${play}/>`}
          <${Card} className="anim-rise space-y-4">
            <${SectionTitle} icon="swords">Matchups</${SectionTitle}>
            <${ChampList} title="Countered by" icon="catAngry" list=${counters} empty="No hard counters known."/>
            <${ChampList} title="Good against" icon="catSmirk" list=${good} empty="Plays fair with everyone."/>
          <//>
          <${Card} className="anim-rise"><${SectionTitle} icon="hearts">Synergies</${SectionTitle}><${ChampList} title="" list=${syn} showWhy empty="A lone cat."/><//>
          ${d && d.enemytips?.length > 0 && html`<${Card} className="anim-rise"><${SectionTitle} icon="eye">Playing against ${c.name}</${SectionTitle}>
            <ul className="space-y-1 text-sm opacity-85">${d.enemytips.map((t, i) => html`<li key=${i} className="flex gap-2"><span className="mt-0.5 text-rose-500"><${LC.Icon} name="warning" className="h-4 w-4"/></span><span>${clean(t)}</span></li>`)}</ul><//>`}
          ${d && html`<${Card} className="anim-rise"><${SectionTitle} icon="scroll">Lore</${SectionTitle}><p className="text-sm leading-relaxed opacity-80">${clean(d.blurb)}</p><//>`}
        </div>
      </div>
    </div>`;
  }

  function ItemDetail({ id }) {
    const it = LC.itemById?.[id];
    useEffect(() => window.scrollTo({ top: 0, behavior: 'smooth' }), [id]);
    if (!it) return html`<${Card}>Unknown item. <a className="font-bold underline" href="#/wiki">Back</a><//>`;
    const from = (it.from || []).map((x) => LC.itemById[x]).filter(Boolean);
    const into = (it.into || []).map((x) => LC.itemById[x]).filter(Boolean);
    const users = LC.champions.filter((c) => { const b = LC.BUILDS[c.arch]; return [b.boots, ...b.core, ...b.situational, b.support].includes(it.name); });
    return html`<div className="grid gap-4 lg:grid-cols-3">
      <${Card} className="anim-rise lg:col-span-2">
        <button onClick=${() => (location.hash = '#/wiki')} className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:underline dark:text-violet-300"><${LC.Icon} name="arrowLeft" className="h-3.5 w-3.5"/>back to the Kitty Wiki</button>
        <div className="flex items-center gap-4">
          <img src=${it.img} alt="" className="h-20 w-20 rounded-2xl border-4 border-amber-300 shadow-lg"/>
          <div><h1 className="font-display text-3xl font-bold">${it.name}</h1>
            <div className="mt-1 flex flex-wrap gap-1.5"><${Pill} tone="amber"><${LC.Icon} name="coin" className="h-3.5 w-3.5"/>${it.gold.total} gold</${Pill}>${it.gold.sell ? html`<${Pill}>sells for ${it.gold.sell}</${Pill}>` : null}
              ${(it.tags || []).slice(0, 4).map((t) => html`<${Pill} key=${t} tone="wine">${t}</${Pill}>`)}</div></div>
        </div>
        ${it.plaintext && html`<p className="mt-4 font-semibold italic opacity-80">“${it.plaintext}”</p>`}
        <p className="mt-3 whitespace-pre-line rounded-2xl bg-violet-50 p-4 text-sm leading-relaxed dark:bg-white/5">${clean(it.description)}</p>
      <//>
      <div className="space-y-4">
        <${Card} className="anim-rise">
          <${SectionTitle} icon="puzzle">Recipe</${SectionTitle}>
          <div className="mb-1 text-xs font-bold uppercase opacity-60">Builds from</div>
          <div className="mb-3 flex flex-wrap gap-1.5">${from.length ? from.map((x) => html`<${LC.ItemIcon} key=${x.id} item=${x}/>`) : html`<span className="text-sm opacity-60">Basic item</span>`}</div>
          <div className="mb-1 text-xs font-bold uppercase opacity-60">Builds into</div>
          <div className="flex flex-wrap gap-1.5">${into.length ? into.map((x) => html`<${LC.ItemIcon} key=${x.id} item=${x}/>`) : html`<span className="text-sm opacity-60">Final item</span>`}</div>
        <//>
        <${Card} className="anim-rise"><${SectionTitle} icon="cat">Kitties who build it</${SectionTitle}>
          ${users.length ? html`<div className="flex flex-wrap gap-1">${users.slice(0, 18).map((c) => html`<a key=${c.id} href=${'#/wiki/champion/' + c.id} title=${c.name} className="transition hover:-translate-y-1"><${CatAvatar} champ=${c} size=${40}/></a>`)}</div>`
            : html`<p className="text-sm opacity-60">Not in any kitty core build — situational pick.</p>`}<//>
      </div>
    </div>`;
  }

  function Browser() {
    const [q, setQ] = LC.useLocalState('wikiQ', '');
    const [kind, setKind] = LC.useLocalState('wikiKind', 'champions');
    const [role, setRole] = useState('');
    const ql = q.toLowerCase().trim();
    const champs = useMemo(() => LC.champions.filter((c) => (!role || c.roles.includes(role)) && (c.name.toLowerCase().includes(ql) || c.title.toLowerCase().includes(ql))), [ql, role]);
    const items = useMemo(() => LC.items.filter((i) => i.gold.total > 0 && i.name.toLowerCase().includes(ql) && (ql || i.gold.total >= 2200 || (i.tags || []).includes('Boots')))
      .sort((a, b) => b.gold.total - a.gold.total), [ql]);
    const show = (k) => kind === 'all' || kind === k;
    const onEnter = (e) => {
      if (e.key !== 'Enter') return;
      if (show('champions') && champs[0]) location.hash = '#/wiki/champion/' + champs[0].id;
      else if (items[0]) location.hash = '#/wiki/item/' + items[0].id;
    };
    return html`<div>
      <${LC.Hero} eyebrow="Page 2 · Wiki" title="Kitty Wiki" champ=${LC.byId.Lux || LC.champions[0]}
        text="Search any champion for builds, runes, game plan, counters and synergies — or any item for its stats and recipe."/>
      <${Card} className="anim-rise mb-4">
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-violet-500"><${LC.Icon} name="search" className="h-5 w-5"/></span>
          <input value=${q} onInput=${(e) => setQ(e.target.value)} onKeyDown=${onEnter} placeholder="Search Ahri, Infinity Edge, Yuumi…" aria-label="Search champions and items"
            className="w-full rounded-2xl border border-violet-200 bg-white py-3 pl-12 pr-4 text-base outline-none ring-violet-400 transition focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"/>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-2xl bg-violet-100 p-1 dark:bg-white/5">
            ${[['champions', 'cat', 'Champions'], ['items', 'bag', 'Items'], ['all', null, 'All']].map(([k, ic, l]) => html`<button key=${k} onClick=${() => setKind(k)}
              className=${cx('inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold transition', kind === k ? 'bg-white shadow dark:bg-violet-600' : 'opacity-70 hover:opacity-100')}>${ic && html`<${LC.Icon} name=${ic} className="h-4 w-4"/>`}${l}</button>`)}
          </div>
          ${show('champions') && html`<${LC.RoleFilter} value=${role} onChange=${setRole}/>`}
        </div>
      <//>
      ${show('champions') && html`<${Card} className="anim-rise mb-4">
        <${SectionTitle} icon="cat" sub=${champs.length + ' kitties'}>Champions</${SectionTitle}>
        <div className="grid grid-cols-3 gap-1 xs:grid-cols-4 sm:grid-cols-6 md:grid-cols-8 xl:grid-cols-10">
          ${champs.map((c) => html`<a key=${c.id} href=${'#/wiki/champion/' + c.id} className="group flex flex-col items-center rounded-2xl p-1.5 transition hover:bg-violet-100 dark:hover:bg-white/5">
            <span className="transition duration-200 group-hover:-translate-y-1 group-hover:rotate-3"><${CatAvatar} champ=${c} size=${64}/></span>
            <span className="w-full truncate text-center text-xs font-bold">${c.name}</span></a>`)}
        </div>
        ${!champs.length && html`<p className="py-6 text-center text-sm opacity-60">No champion kitty found.</p>`}
      <//>`}
      ${show('items') && html`<${Card} className="anim-rise">
        <${SectionTitle} icon="bag" sub=${ql ? items.length + ' items' : 'Legendary items & boots — search to see everything'}>Items</${SectionTitle}>
        <div className="grid grid-cols-1 gap-2 xs:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          ${items.slice(0, 160).map((it) => html`<a key=${it.id} href=${'#/wiki/item/' + it.id} className="flex items-center gap-3 rounded-2xl border border-violet-100 p-2 transition hover:-translate-y-0.5 hover:border-violet-300 dark:border-white/5">
            <img src=${it.img} alt="" loading="lazy" className="h-10 w-10 rounded-xl"/>
            <span className="min-w-0"><span className="block truncate text-sm font-bold">${it.name}</span><span className="inline-flex items-center gap-1 text-xs opacity-60"><${LC.Icon} name="coin" className="h-3 w-3"/>${it.gold.total} gold</span></span></a>`)}
        </div>
        ${!items.length && html`<p className="py-6 text-center text-sm opacity-60">${LC.offline ? 'Items need a connection to Data Dragon.' : 'No item found.'}</p>`}
      <//>`}
    </div>`;
  }

  LC.WikiPage = function WikiPage({ parts }) {
    if (parts[1] === 'champion' && parts[2]) return html`<${ChampionDetail} id=${parts[2]}/>`;
    if (parts[1] === 'item' && parts[2]) return html`<${ItemDetail} id=${parts[2]}/>`;
    return html`<${Browser}/>`;
  };
})();
