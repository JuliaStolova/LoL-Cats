/* LoL Cats – Page 3: Players (search + match history scoring) and the Magic 8-Ball */
(function () {
  const LC = window.LC;
  const { useState, useEffect, useMemo } = React;
  const html = LC.html;
  const { Card, Btn, Pill, CatAvatar, SectionTitle, cx } = LC;

  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
  const num = (n, d = 1) => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n.toFixed(d).replace(/\.0$/, ''));
  const ROLE_NAME = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'Bot', UTILITY: 'Support' };
  const TIER_TONE = { IRON: '#7c6f6a', BRONZE: '#a0613c', SILVER: '#8f9bb3', GOLD: '#d4a017', PLATINUM: '#2fb3a7', EMERALD: '#10b981', DIAMOND: '#5b8def', MASTER: '#a855f7', GRANDMASTER: '#e11d48', CHALLENGER: '#f59e0b' };
  const scoreTone = (s) => (s >= 7.5 ? 'good' : s >= 5 ? 'violet' : 'bad');
  const scoreWord = (s) => (s >= 8.5 ? 'MVP purr-formance' : s >= 7 ? 'Great' : s >= 5.5 ? 'Solid' : s >= 4 ? 'Meh' : 'Rough game');

  function DiffChart({ values, label }) {
    if (!values || values.length < 2) return null;
    const W = (values.length - 1) * 12, H = 90, max = Math.max(500, ...values.map(Math.abs));
    const y = (v) => H / 2 - (v / max) * (H / 2 - 6);
    const pts = values.map((v, i) => `${i * 12},${y(v)}`).join(' ');
    const area = `0,${H / 2} ${pts} ${W},${H / 2}`;
    const uid = label.replace(/\W/g, '');
    return html`<div>
      <div className="mb-1 flex justify-between text-[11px] font-bold uppercase tracking-wider opacity-60"><span>${label}</span><span>±${num(max, 0)}g</span></div>
      <svg viewBox=${`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-24 w-full overflow-visible rounded-xl bg-violet-50 dark:bg-white/5">
        <defs><clipPath id=${'up' + uid}><rect x="0" y="0" width=${W} height=${H / 2}/></clipPath><clipPath id=${'dn' + uid}><rect x="0" y=${H / 2} width=${W} height=${H / 2}/></clipPath></defs>
        <polygon points=${area} fill="#38bdf8" opacity=".45" clipPath=${`url(#up${uid})`}/>
        <polygon points=${area} fill="#e0628f" opacity=".45" clipPath=${`url(#dn${uid})`}/>
        <polyline points=${pts} fill="none" stroke="#7c3aed" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        <line x1="0" x2=${W} y1=${H / 2} y2=${H / 2} stroke="#a78bfa" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="mt-0.5 flex justify-between text-[10px] opacity-50"><span>0 min</span><span>${Math.round((values.length - 1) / 2)} min</span><span>${values.length - 1} min</span></div>
    </div>`;
  }

  function TeamTable({ rows, us, me }) {
    return html`<div className=${'overflow-x-auto rounded-2xl p-2 ' + (us ? 'bg-sky-50 dark:bg-sky-500/10' : 'bg-wine-50 dark:bg-wine-500/10')}>
      <table className="w-full min-w-[460px] text-xs">
        <thead><tr className="text-left opacity-60"><th className="p-1">${us ? 'Your team' : 'Enemy team'}</th><th>KDA</th><th>CS</th><th>Dmg</th><th>Gold</th><th className="text-right">Score</th></tr></thead>
        <tbody>${rows.map((p) => html`<tr key=${p.puuid} className=${cx('border-t border-violet-200/40', p.puuid === me && 'font-black')}>
          <td className="flex items-center gap-1.5 p-1"><${CatAvatar} champ=${LC.byId[p.championName]} size=${28} showBadge=${false}/><span className="truncate">${p.riotIdGameName || p.championName}</span></td>
          <td>${p.kills}/${p.deaths}/${p.assists}</td><td>${p.totalMinionsKilled + p.neutralMinionsKilled}</td><td>${num(p.totalDamageDealtToChampions)}</td><td>${num(p.goldEarned)}</td>
          <td className="text-right"><${Pill} tone=${scoreTone(p.score)} className="!text-[10px]">${p.score.toFixed(1)}</${Pill}></td></tr>`)}</tbody>
      </table></div>`;
  }

  function MatchDetail({ s, loadTimeline }) {
    const [tl, setTl] = useState(undefined);
    useEffect(() => { loadTimeline(s.id).then((t) => setTl(t ? LC.analyzeTimeline(t, s) : null)).catch(() => setTl(null)); }, [s.id]);
    return html`<div className="anim-rise mt-3 space-y-3 border-t border-violet-100 pt-3 dark:border-white/5">
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-3">
          ${tl === undefined ? html`<div className="h-48 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5"></div>`
            : tl === null ? html`<p className="text-sm opacity-60">Timeline unavailable for this game.</p>`
            : html`<${DiffChart} values=${tl.team} label="Team gold advantage"/>${tl.lane && html`<${DiffChart} values=${tl.lane} label=${'You vs ' + (s.opp ? LC.byId[s.opp.championName]?.name || 'laner' : 'laner')}/>`}`}
        </div>
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <${Pill} tone=${scoreTone(s.teamScore)}>Your team ${s.teamScore.toFixed(1)}/10</${Pill}><${Pill} tone=${scoreTone(s.enemyScore)}>Enemy team ${s.enemyScore.toFixed(1)}/10</${Pill}>
            <${Pill}>🐉 ${s.objectives.us.dragon?.kills || 0}–${s.objectives.them.dragon?.kills || 0}</${Pill}><${Pill}>🗼 ${s.objectives.us.tower?.kills || 0}–${s.objectives.them.tower?.kills || 0}</${Pill}>
            <${Pill}>👾 Baron ${s.objectives.us.baron?.kills || 0}–${s.objectives.them.baron?.kills || 0}</${Pill}>
          </div>
          ${tl && html`<ul className="space-y-1 text-sm">${tl.story.length ? tl.story.map((x, i) => html`<li key=${i} className="flex gap-2"><span>${x.good ? (x.team ? '🔵' : '🟢') : x.team ? '🔴' : '🟠'}</span><span>${x.t}</span></li>`)
            : html`<li className="opacity-60">An even game all the way through.</li>`}</ul>`}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2"><${TeamTable} rows=${s.team} us me=${s.me.puuid}/><${TeamTable} rows=${s.enemy} me=${s.me.puuid}/></div>
    </div>`;
  }

  function MatchRow({ s, loadTimeline }) {
    const [open, setOpen] = useState(false);
    const tone = s.remake ? 'border-l-violet-300' : s.win ? 'border-l-sky-400' : 'border-l-wine-400';
    const vs = (v, b) => (v >= b ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300');
    return html`<li className=${'anim-rise rounded-2xl border border-l-[6px] border-violet-100 bg-white/60 p-3 dark:border-white/5 dark:bg-white/[.03] ' + tone}>
      <button onClick=${() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-3 text-left" aria-expanded=${open}>
        <div className="w-24 shrink-0">
          <div className=${'font-display text-lg font-bold ' + (s.remake ? 'opacity-60' : s.win ? 'text-sky-600 dark:text-sky-300' : 'text-wine-600 dark:text-wine-300')}>${s.remake ? 'Remake' : s.win ? 'Victory' : 'Defeat'}</div>
          <div className="text-[11px] opacity-60">${s.queue}</div><div className="text-[11px] opacity-60">${Math.round(s.minutes)}m · ${ago(s.when)}</div>
        </div>
        <${CatAvatar} champ=${s.champ} size=${50}/>
        <div className="w-24">
          <div className="font-bold">${s.k} / <span className="text-rose-500">${s.d}</span> / ${s.a}</div>
          <div className="text-xs opacity-70">${s.kda.toFixed(2)} KDA · ${ROLE_NAME[s.role] || '—'}</div>
        </div>
        <div className="w-28 text-xs">
          <div><b className=${vs(s.csm, s.bench.cs)}>${s.csm.toFixed(1)}</b> CS/min</div>
          <div><b className=${vs(s.dmgm, s.bench.dmg)}>${Math.round(s.dmgm)}</b> dmg/min</div>
          <div><b className=${vs(s.vism, s.bench.vis)}>${s.vism.toFixed(2)}</b> vision/min</div>
        </div>
        <div className="flex flex-wrap gap-1">${s.items.map((id, i) => { const it = LC.itemById[String(id)]; return it ? html`<${LC.ItemIcon} key=${i} item=${it} size="h-7 w-7"/>` : html`<span key=${i} className="h-7 w-7 rounded-lg bg-violet-100 dark:bg-white/5"></span>`; })}</div>
        <div className="ml-auto text-right">
          <${Pill} tone=${scoreTone(s.score)} className="!text-sm">🐾 ${s.score.toFixed(1)}</${Pill}>
          <div className="mt-1 text-[11px] opacity-60">${scoreWord(s.score)}</div>
        </div>
        <span className=${cx('text-violet-400 transition-transform', open && 'rotate-180')}>▾</span>
      </button>
      ${open && html`<${MatchDetail} s=${s} loadTimeline=${loadTimeline}/>`}
    </li>`;
  }

  function Compare({ label, you, bench, fmt, tier }) {
    const pct = Math.max(4, Math.min(100, (you / (bench * 1.6)) * 100));
    const mark = Math.min(100, (1 / 1.6) * 100);
    const good = you >= bench;
    return html`<div>
      <div className="flex justify-between text-sm"><span className="font-semibold">${label}</span>
        <span><b className=${good ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300'}>${fmt(you)}</b> <span className="text-xs opacity-60">vs ${fmt(bench)} (${tier})</span></span></div>
      <div className="relative mt-1 h-2.5 rounded-full bg-violet-100 dark:bg-white/10">
        <div className=${'h-full rounded-full transition-[width] duration-700 ' + (good ? 'bg-gradient-to-r from-emerald-400 to-sky-400' : 'bg-gradient-to-r from-wine-400 to-rose-400')} style=${{ width: pct + '%' }}></div>
        <div className="absolute -top-1 h-4.5 w-0.5 bg-violet-700 dark:bg-violet-200" style=${{ left: mark + '%', height: '18px' }} title="rank average"></div>
      </div></div>`;
  }

  function PlayersTab({ main, setMain }) {
    const [q, setQ] = LC.useLocalState('playerQ', '');
    const [platform, setPlatform] = LC.useLocalState('playerRegion', 'euw1');
    const [state, setState] = useState({ status: 'idle' });
    const [links, setLinks] = useState(null);
    const [prevMain, setPrevMain] = useState(null);
    const parsed = () => { const m = q.trim().match(/^(.+?)\s*#\s*(.+)$/); return m ? { name: m[1].trim(), tag: m[2].trim() } : null; };

    const finish = (profile, matches, getTimeline) => {
      const solo = profile.ranks?.find((r) => r.queueType === 'RANKED_SOLO_5x5') || profile.ranks?.[0];
      const tier = solo?.tier || 'GOLD';
      const sums = matches.map((m) => LC.summarizeMatch(m, profile.account.puuid, tier)).filter((s) => s.champ);
      const counts = {};
      sums.forEach((s) => (counts[s.champ.id] = (counts[s.champ.id] || 0) + 1));
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (top) { setPrevMain(main); setMain(top[0]); }
      setState({ status: 'done', profile, sums, tier, ranked: !!solo, mostPlayed: top && { id: top[0], n: top[1] }, getTimeline });
    };

    const runDemo = (p = parsed() || { name: 'Kitty', tag: 'MEOW' }) => {
      const demo = LC.demoProfile(p.name, p.tag);
      finish(demo, demo.matches, async (id) => demo.timelines[id]);
      setState((s) => ({ ...s, demo: true }));
    };

    const search = async () => {
      const p = parsed();
      if (!p) { setState({ status: 'error', msg: 'Write the Riot ID as Name#TAG (for example Faker#KR1).' }); return; }
      setLinks(LC.playerLinks(p.name, p.tag, platform));
      setState({ status: 'loading' });
      try {
        const prof = await LC.riotApi({ op: 'profile', platform, id: `${p.name}#${p.tag}`, count: 10 });
        const matches = [];
        for (let i = 0; i < prof.matchIds.length; i += 3) {
          const batch = await Promise.all(prof.matchIds.slice(i, i + 3).map((id) => LC.riotApi({ op: 'match', platform, id }).catch(() => null)));
          matches.push(...batch.filter(Boolean));
          setState({ status: 'loading', progress: matches.length + '/' + prof.matchIds.length });
        }
        finish(prof, matches, (id) => LC.riotApi({ op: 'timeline', platform, id }));
      } catch (e) {
        if (e.code === 'no-function' || e.code === 'no-key') setState({ status: 'nolive', code: e.code });
        else setState({ status: 'error', msg: e.message });
      }
    };

    const st = state;
    const avg = (f) => (st.sums?.length ? st.sums.reduce((a, s) => a + f(s), 0) / st.sums.length : 0);
    const solo = st.profile?.ranks?.find((r) => r.queueType === 'RANKED_SOLO_5x5');
    const flex = st.profile?.ranks?.find((r) => r.queueType === 'RANKED_FLEX_SR');
    const mainRole = useMemo(() => { const c = {}; (st.sums || []).forEach((s) => (c[s.role] = (c[s.role] || 0) + 1)); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0]; }, [st.sums]);
    const bench = st.sums ? LC.benchmark(st.tier, mainRole) : null;
    const tierLabel = st.ranked ? st.tier[0] + st.tier.slice(1).toLowerCase() + ' avg' : 'Gold avg';
    const RankBadge = ({ r, label }) => r ? html`<div className="rounded-2xl bg-violet-50 px-3 py-2 dark:bg-white/5">
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">${label}</div>
        <div className="font-display text-lg font-bold" style=${{ color: TIER_TONE[r.tier] }}>${r.tier[0] + r.tier.slice(1).toLowerCase()} ${['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(r.tier) ? '' : r.rank} · ${r.leaguePoints} LP</div>
        <div className="text-xs opacity-70">${r.wins}W ${r.losses}L · ${Math.round((r.wins / Math.max(1, r.wins + r.losses)) * 100)}%</div></div>` : null;

    return html`<div className="space-y-4">
      <${Card} className="anim-rise">
        <${SectionTitle} icon="🔎" sub="Look up any player by Riot ID. You'll get their match history scored by the kitties, plus quick links to DPM.lol, op.gg and more.">Find a summoner</${SectionTitle}>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit=${(e) => { e.preventDefault(); search(); }}>
          <input value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Name#TAG" aria-label="Riot ID"
            className="min-w-0 flex-1 rounded-2xl border border-violet-200 bg-white px-4 py-3 text-base outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"/>
          <select value=${platform} onChange=${(e) => setPlatform(e.target.value)} aria-label="Region"
            className="rounded-2xl border border-violet-200 bg-white px-3 py-3 font-bold dark:border-violet-400/20 dark:bg-[#2a1736]">
            ${LC.REGIONS.map(([v, l]) => html`<option key=${v} value=${v}>${l}</option>`)}
          </select>
          <${Btn} variant="primary" className="!px-6 !py-3 !text-base" onClick=${search} disabled=${st.status === 'loading'}>${st.status === 'loading' ? '⏳ Searching…' : 'Search'}</${Btn}>
        </form>
        ${links && html`<div className="anim-rise mt-3 flex flex-wrap items-center gap-2"><span className="text-xs font-bold opacity-60">Open on:</span>
          ${links.map(([n, u]) => html`<a key=${n} href=${u} target="_blank" rel="noopener" className="rounded-full bg-gradient-to-r from-violet-600 to-wine-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:brightness-110">${n} ↗</a>`)}</div>`}
        ${st.status === 'loading' && st.progress && html`<p className="mt-2 text-sm opacity-70">Loading matches ${st.progress}…</p>`}
        ${st.status === 'error' && html`<p className="mt-3 rounded-2xl bg-rose-100 p-3 text-sm font-semibold text-rose-800 dark:bg-rose-500/15 dark:text-rose-200">😿 ${st.msg}</p>`}
      <//>

      ${st.status === 'nolive' && html`<${Card} className="anim-rise">
        <${SectionTitle} icon="🔑">Live match history isn't switched on here yet</${SectionTitle}>
        <div className="space-y-2 text-sm leading-relaxed opacity-90">
          <p>DPM.lol, op.gg and u.gg don't let other websites read their data, so use the links above to open the player there. To see match history <b>right here</b>, LoL Cats talks to Riot's official API through a tiny serverless function. That needs a free Riot API key on your Netlify (or Vercel) site:</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Log in at <a className="font-bold underline" href="https://developer.riotgames.com" target="_blank" rel="noopener">developer.riotgames.com</a> and copy your API key (or register a free Personal API Key, which doesn't expire every 24 hours).</li>
            <li>Netlify → your site → <b>Site configuration → Environment variables</b> → add <code className="rounded bg-violet-100 px-1 dark:bg-white/10">RIOT_API_KEY</code>.</li>
            <li>Redeploy, then search again. 🎉</li>
          </ol>
          <p className="opacity-70">${st.code === 'no-key' ? 'The function is deployed, but RIOT_API_KEY is missing.' : 'This copy of the site has no serverless function (GitHub Pages can only serve static files).'}</p>
        </div>
        <${Btn} className="mt-3" onClick=${() => runDemo()}>🐾 Show a demo with made-up games</${Btn}>
      <//>`}

      ${st.status === 'done' && html`<div className="space-y-4">
        ${st.demo && html`<p className="rounded-2xl bg-amber-100 p-3 text-center text-sm font-bold text-amber-900">Demo mode: these games are made up so you can see how it works.</p>`}
        <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
          <${Card} className="anim-rise">
            <div className="flex items-center gap-4">
              <${LC.Img} src=${st.profile.summoner && LC.version ? `https://ddragon.leagueoflegends.com/cdn/${LC.version}/img/profileicon/${st.profile.summoner.profileIconId}.png` : null}
                alt="" className="h-16 w-16 rounded-2xl border-2 border-violet-300"/>
              <div className="min-w-0">
                <div className="truncate font-display text-2xl font-bold">${st.profile.account.gameName}<span className="opacity-50">#${st.profile.account.tagLine}</span></div>
                <div className="text-sm opacity-70">Level ${st.profile.summoner?.summonerLevel ?? '?'}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2"><${RankBadge} r=${solo} label="Solo/Duo"/><${RankBadge} r=${flex} label="Flex"/>
              ${!solo && !flex && html`<div className="col-span-2 rounded-2xl bg-violet-50 p-3 text-sm opacity-70 dark:bg-white/5">Unranked this season, so we compare to Gold averages.</div>`}</div>
            ${st.mostPlayed && html`<div className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-100 to-wine-100 p-3 dark:from-violet-500/15 dark:to-wine-500/15">
              <${CatAvatar} champ=${LC.byId[st.mostPlayed.id]} size=${84} animated/>
              <div><div className="text-xs font-bold uppercase tracking-wider opacity-60">Most played · ${st.mostPlayed.n} of ${st.sums.length} games</div>
                <div className="font-display text-xl font-bold">${LC.byId[st.mostPlayed.id].name}</div>
                <div className="text-xs opacity-70">This kitty is now your site mascot 🐾 ${prevMain !== null && prevMain !== st.mostPlayed.id ? html`<button className="font-bold underline" onClick=${() => { setMain(prevMain); setPrevMain(null); }}>undo</button>` : null}</div></div>
            </div>`}
          <//>
          <${Card} className="anim-rise space-y-3">
            <${SectionTitle} icon="📈" sub=${`Last ${st.sums.length} games · main role ${ROLE_NAME[mainRole] || '—'} · black tick = ${tierLabel.toLowerCase()}`}>
              ${Math.round(avg((s) => (s.win ? 1 : 0)) * 100)}% wins · Kitty score ${avg((s) => s.score).toFixed(1)}</${SectionTitle}>
            <${Compare} label="CS per minute" you=${avg((s) => s.csm)} bench=${bench.cs} fmt=${(v) => v.toFixed(1)} tier=${tierLabel}/>
            <${Compare} label="Damage per minute" you=${avg((s) => s.dmgm)} bench=${bench.dmg} fmt=${(v) => Math.round(v)} tier=${tierLabel}/>
            <${Compare} label="Vision per minute" you=${avg((s) => s.vism)} bench=${bench.vis} fmt=${(v) => v.toFixed(2)} tier=${tierLabel}/>
            <${Compare} label="KDA" you=${avg((s) => s.kda)} bench=${bench.kda} fmt=${(v) => v.toFixed(2)} tier=${tierLabel}/>
            <p className="text-[11px] opacity-50">Rank averages are rough estimates per role, not official Riot numbers.</p>
          <//>
        </div>
        <${Card} className="anim-rise">
          <${SectionTitle} icon="🎮" sub="Tap a game to see team scores, gold leads over time and who was ahead when.">Match history</${SectionTitle}>
          ${st.sums.length ? html`<ul className="space-y-2">${st.sums.map((s) => html`<${MatchRow} key=${s.id} s=${s} loadTimeline=${st.getTimeline}/>`)}</ul>`
            : html`<p className="text-sm opacity-60">No recent games found.</p>`}
        <//>
      </div>`}

      ${st.status === 'idle' && html`<${Card} className="anim-rise text-center">
        <div className="flex justify-center"><${CatAvatar} champ=${LC.byId.Yuumi} size=${120} animated/></div>
        <p className="mt-2 text-sm opacity-70">Search for a Riot ID to see their games scored by the kitties.</p>
        <${Btn} className="mt-3" onClick=${() => runDemo()}>🐾 Or try a demo profile</${Btn}>
      <//>`}
    </div>`;
  }

  LC.PlayersPage = function PlayersPage({ parts, main, setMain }) {
    const tab = parts[0] === 'oracle' ? 'oracle' : 'players';
    const tabs = [['players', '🔎 Players & matches'], ['oracle', '🔮 Magic 8-Ball']];
    return html`<div>
      <${LC.Hero} eyebrow="Page 3 · Players" title=${tab === 'oracle' ? 'Magic 8-Ball Kitty' : 'Summoner Stats'} champ=${main ? LC.byId[main] : LC.byId.Yuumi}
        text=${tab === 'oracle' ? "Ask the cat whether you'll win your next game. The cat is honest. Brutally. Painfully. Rudely." : 'Match history with team and player scores, lead timelines and rank comparison, plus your most played champion as your mascot.'}/>
      <div className="mb-4 inline-flex rounded-2xl bg-violet-100 p-1 dark:bg-white/5" role="tablist">
        ${tabs.map(([id, l]) => html`<a key=${id} role="tab" aria-selected=${tab === id} href=${'#/' + id}
          className=${cx('rounded-xl px-4 py-2 text-sm font-bold transition', tab === id ? 'bg-white text-violet-800 shadow dark:bg-violet-600 dark:text-white' : 'text-violet-700 hover:text-violet-900 dark:text-violet-200')}>${l}</a>`)}
      </div>
      ${tab === 'oracle' ? html`<${LC.OraclePage} main=${main} setMain=${setMain} noHero/>` : html`<${PlayersTab} main=${main} setMain=${setMain}/>`}
    </div>`;
  };
})();
