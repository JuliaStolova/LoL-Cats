/* LoL Cats – Page 3: Players (search + match history scoring) and the Magic 8-Ball */
(function () {
  const LC = window.LC;
  const { useState, useEffect, useMemo } = React;
  const html = LC.html;
  const { Card, Btn, Pill, CatAvatar, SectionTitle, cx } = LC;

  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
  const num = (n, d = 1) => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n.toFixed(d).replace(/\.0$/, ''));
  const ROLE_NAME = LC.ROLE_NAME;
  const Icon = LC.Icon;
  const TIER_TONE = { IRON: '#7c6f6a', BRONZE: '#a0613c', SILVER: '#8f9bb3', GOLD: '#d4a017', PLATINUM: '#2fb3a7', EMERALD: '#10b981', DIAMOND: '#5b8def', MASTER: '#a855f7', GRANDMASTER: '#e11d48', CHALLENGER: '#f59e0b' };
  const scoreTone = (s) => (s >= 75 ? 'good' : s >= 50 ? 'violet' : 'bad');
  const scoreWord = (s) => (s >= 85 ? 'Purr-fect game' : s >= 70 ? 'Great' : s >= 55 ? 'Solid' : s >= 40 ? 'Meh' : 'Rough game');
  const sc = (v) => Math.round(v);
  const MvpAce = ({ p }) => (p.mvp ? html`<span className="rounded-md bg-amber-400 px-1 text-[9px] font-black text-amber-950" title="Best score on the winning team">MVP</span>` : p.ace ? html`<span className="rounded-md bg-violet-500 px-1 text-[9px] font-black text-white" title="Best score on the losing team">ACE</span>` : null);
  const BLUE = '#3b82f6', RED = '#e11d48';

  /** The real League champion square, with a little kitty sitting to its left. */
  function ChampIcon({ champ, size = 44, level, kitty = true }) {
    if (!champ) return html`<span className="rounded-xl bg-violet-100" style=${{ width: size, height: size }}></span>`;
    return html`<span className="inline-flex shrink-0 items-end" title=${champ.name}>
      ${kitty && html`<span className="-mr-2 z-[1]" style=${{ marginBottom: -2 }}><${CatAvatar} champ=${champ} size=${Math.round(size * 0.7)} showBadge=${false}/></span>`}
      <span className="relative">
        <${LC.Img} src=${champ.img} alt=${champ.name} className="rounded-xl border-2 border-violet-300/80 object-cover dark:border-violet-400/40" style=${{ width: size, height: size }}/>
        ${level ? html`<span className="absolute -bottom-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-violet-800 px-1 text-[10px] font-black text-white ring-2 ring-white dark:ring-[#21122b]">${level}</span>` : null}
      </span>
    </span>`;
  }

  function DiffChart({ values, label }) {
    if (!values || values.length < 2) return null;
    const W = (values.length - 1) * 12, H = 90, max = Math.max(500, ...values.map(Math.abs));
    const y = (v) => H / 2 - (v / max) * (H / 2 - 6);
    const pts = values.map((v, i) => `${i * 12},${y(v)}`).join(' ');
    const area = `0,${H / 2} ${pts} ${W},${H / 2}`;
    const uid = label.replace(/\W/g, '');
    return html`<div>
      <div className="mb-1 flex justify-between text-[11px] font-bold uppercase tracking-wider opacity-60"><span>${label}</span><span>scale ±${num(max, 0)} gold</span></div>
      <svg viewBox=${`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-24 w-full overflow-visible rounded-xl bg-violet-50 dark:bg-white/5">
        <defs><clipPath id=${'up' + uid}><rect x="0" y="0" width=${W} height=${H / 2}/></clipPath><clipPath id=${'dn' + uid}><rect x="0" y=${H / 2} width=${W} height=${H / 2}/></clipPath></defs>
        <polygon points=${area} fill=${BLUE} opacity=".4" clipPath=${`url(#up${uid})`}/>
        <polygon points=${area} fill=${RED} opacity=".4" clipPath=${`url(#dn${uid})`}/>
        <polyline points=${pts} fill="none" stroke="#7c3aed" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
        <line x1="0" x2=${W} y1=${H / 2} y2=${H / 2} stroke="#a78bfa" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="mt-0.5 flex justify-between text-[10px] opacity-50"><span>0 min</span><span>above the line = ahead</span><span>${values.length - 1} min</span></div>
    </div>`;
  }

  const OBJ = [
    ['dragon', 'dragon', 'Dragons'], ['horde', 'grubs', 'Voidgrubs'], ['riftHerald', 'herald', 'Herald'], ['voidGator', 'voidgator', 'Void Gator'],
    ['baron', 'baron', 'Baron'], ['tower', 'tower', 'Towers'], ['inhibitor', 'inhibitor', 'Inhibitors'],
  ];
  /** Objective scoreboard: one column per objective, your team on top (blue), enemy below (red). */
  function ObjectiveBoard({ s, dragons }) {
    const cols = OBJ.filter(([k]) => k !== 'voidGator' || (s.objectives.us[k]?.kills || 0) + (s.objectives.them[k]?.kills || 0) > 0);
    const n = (side, k) => s.objectives[side][k]?.kills || 0;
    const Row = ({ side, label, color }) => html`<tr>
      <th className="py-1 pr-2 text-left text-xs font-bold" style=${{ color }}>${label}</th>
      ${cols.map(([k]) => { const v = n(side, k), o = n(side === 'us' ? 'them' : 'us', k); return html`<td key=${k} className="px-1 text-center">
        <span className=${cx('inline-block min-w-7 rounded-lg px-1.5 py-0.5 font-display text-lg font-bold leading-tight', v > o ? 'text-white' : 'opacity-80')} style=${v > o ? { background: color } : null}>${v}</span></td>`; })}
    </tr>`;
    return html`<div className="rounded-2xl bg-violet-50 p-2 dark:bg-white/5">
      <table className="w-full">
        <thead><tr><th></th>${cols.map(([k, icon, label]) => html`<th key=${k} className="px-1 pb-1 align-bottom" title=${label}>
          <div className="flex flex-col items-center gap-0.5 text-violet-800 dark:text-violet-200"><${Icon} name=${icon} className="h-6 w-6"/><span className="text-[10px] font-bold leading-none opacity-70">${label}</span></div></th>`)}</tr></thead>
        <tbody><${Row} side="us" label="Your team" color=${BLUE}/><${Row} side="them" label="Enemy" color=${RED}/></tbody>
      </table>
      ${dragons?.length ? html`<div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-violet-200/60 pt-2 text-xs dark:border-white/10">
        <span className="font-bold opacity-60">Dragon order:</span>
        ${dragons.map((d, i) => html`<span key=${i} title=${`${LC.DRAGON_NAME[d.sub] || 'Dragon'} · ${d.min} min · ${d.us ? 'your team' : 'enemy'}`}
          className="inline-flex items-center gap-1 rounded-full border-2 bg-white px-1.5 py-0.5 font-bold dark:bg-white/5" style=${{ borderColor: d.us ? BLUE : RED }}>
          <span style=${{ color: LC.DRAGON_COLOR[d.sub] || '#7c3aed' }}><${Icon} name="dragon" className="h-4 w-4"/></span>${LC.DRAGON_NAME[d.sub] || 'Dragon'} <span className="opacity-50">${d.min}'</span></span>`)}
      </div>` : null}
    </div>`;
  }

  function TeamTable({ rows, us, me }) {
    return html`<div className=${'overflow-x-auto rounded-2xl p-2 ' + (us ? 'bg-sky-50 dark:bg-sky-500/10' : 'bg-wine-50 dark:bg-wine-500/10')}>
      <table className="w-full min-w-[480px] text-xs">
        <thead><tr className="text-left opacity-60"><th className="p-1">${us ? 'Your team' : 'Enemy team'}</th><th>KDA</th><th>CS</th><th>Damage</th><th>Gold</th><th className="text-right">Score</th></tr></thead>
        <tbody>${rows.map((p) => html`<tr key=${p.puuid} className=${cx('border-t border-violet-200/40', p.puuid === me && 'font-black')}>
          <td className="p-1"><div className="flex items-center gap-2"><${ChampIcon} champ=${LC.byId[p.championName] || LC.champions.find((c) => c.key === String(p.championId))} size=${28} level=${p.champLevel}/>
            <span className="max-w-28 truncate">${p.riotIdGameName || p.championName}</span><${MvpAce} p=${p}/></div></td>
          <td>${p.kills}/${p.deaths}/${p.assists}</td><td>${p.totalMinionsKilled + p.neutralMinionsKilled}</td><td>${num(p.totalDamageDealtToChampions)}</td><td>${num(p.goldEarned)}</td>
          <td className="text-right"><${Pill} tone=${scoreTone(p.score)} className="!text-[10px]">${sc(p.score)}</${Pill}></td></tr>`)}</tbody>
      </table></div>`;
  }

  /** Bar comparing a value with the rank/role average (black tick = average). */
  function Compare({ label, you, bench, fmt, lower }) {
    if (you == null || Number.isNaN(you)) return null;
    const ratio = lower ? bench / Math.max(0.3, you) : you / Math.max(0.0001, bench);
    const pct = Math.max(4, Math.min(100, (ratio / 1.6) * 100));
    const good = ratio >= 1;
    const diff = Math.round((ratio - 1) * 100);
    return html`<div>
      <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">${label}</span>
        <span className="whitespace-nowrap"><b className=${good ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300'}>${fmt(you)}</b>
          <span className="text-xs opacity-60"> avg ${fmt(bench)}</span>
          <span className=${'ml-1 text-[11px] font-bold ' + (good ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300')}>${diff >= 0 ? '+' : ''}${diff}%</span></span></div>
      <div className="relative mt-1 h-2.5 rounded-full bg-violet-100 dark:bg-white/10">
        <div className=${'h-full rounded-full transition-[width] duration-700 ' + (good ? 'bg-gradient-to-r from-emerald-400 to-sky-400' : 'bg-gradient-to-r from-wine-400 to-rose-400')} style=${{ width: pct + '%' }}></div>
        <div className="absolute -top-1 w-0.5 bg-violet-900 dark:bg-violet-100" style=${{ left: 62.5 + '%', height: '18px' }} title="average"></div>
      </div></div>`;
  }
  const CompareList = ({ values, bench }) => html`<div className="space-y-2.5">${LC.METRICS.map((m) => html`<${Compare} key=${m.k} label=${m.label} you=${values[m.k]} bench=${bench[m.bk]} fmt=${m.fmt} lower=${m.lower}/>`)}</div>`;

  function MatchDetail({ s, loadTimeline, tierText, tier }) {
    const [tl, setTl] = useState(undefined);
    useEffect(() => { loadTimeline(s.id).then((t) => setTl(t ? LC.analyzeTimeline(t, s) : null)).catch(() => setTl(null)); }, [s.id]);
    const dragons = tl?.objectives?.filter((o) => o.what === 'DRAGON');
    const roleName = ROLE_NAME[s.role];
    return html`<div className="anim-rise mt-3 space-y-3 border-t border-violet-100 pt-3 dark:border-white/5">
      <div className="flex flex-wrap items-center gap-2">
        <${Pill} tone=${scoreTone(s.teamScore)}>Your team ${sc(s.teamScore)}/100</${Pill}><${Pill} tone=${scoreTone(s.enemyScore)}>Enemy team ${sc(s.enemyScore)}/100</${Pill}>
        ${s.badges.map((b) => html`<${Pill} key=${b.label} tone=${b.tone}><${Icon} name=${b.icon} className="h-3.5 w-3.5"/>${b.label}</${Pill}>`)}
      </div>
      <${ObjectiveBoard} s=${s} dragons=${dragons}/>
      <${Mistakes} s=${s} tl=${tl}/>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-3">
          ${tl === undefined ? html`<div className="h-48 animate-pulse rounded-2xl bg-violet-100 dark:bg-white/5"></div>`
            : tl === null ? html`<p className="text-sm opacity-60">Timeline unavailable for this game.</p>`
            : html`<${DiffChart} values=${tl.team} label="Team gold lead"/>${tl.lane && html`<${DiffChart} values=${tl.lane} label=${'You vs ' + (s.opp ? LC.byId[s.opp.championName]?.name || 'laner' : 'laner')}/>`}`}
          ${tl && html`<ul className="space-y-1.5 text-sm">${tl.story.length ? tl.story.map((x, i) => html`<li key=${i} className="flex items-start gap-2">
              <span className=${'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white ' + (x.good ? (x.team ? 'bg-sky-500' : 'bg-emerald-500') : x.team ? 'bg-rose-500' : 'bg-amber-500')}>
                <${Icon} name=${x.good ? 'trendUp' : 'trendDown'} className="h-3 w-3"/></span><span>${x.t}</span></li>`)
            : html`<li className="opacity-60">An even game all the way through.</li>`}</ul>`}
        </div>
        <div className="rounded-2xl bg-white/60 p-3 dark:bg-white/[.03]">
          ${s.sr && roleName ? html`<div className="mb-2 flex items-center gap-2 text-sm font-bold"><${LC.RoleIcon} role=${s.role} className="h-4 w-4 text-violet-600"/>
              This game vs the average ${tierText} ${roleName}</div>
            <${CompareList} values=${s.v} bench=${LC.benchmark(tier, s.role)}/>`
            : html`<p className="text-sm opacity-60">Rank comparison is only for Summoner's Rift games with a role.</p>`}
        </div>
      </div>
      <div className="grid gap-3 lg:grid-cols-2"><${TeamTable} rows=${s.team} us me=${s.me.puuid}/><${TeamTable} rows=${s.enemy} me=${s.me.puuid}/></div>
    </div>`;
  }

  function Mistakes({ s, tl }) {
    const { bad, good } = useMemo(() => LC.findMistakes(s, tl ? tl.raw : null, tl), [s.id, tl]);
    if (!s.sr || s.remake) return null;
    const Item = ({ x, tone }) => html`<li className="flex gap-2.5">
      <span className=${'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ' + (tone === 'bad' ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300')}><${Icon} name=${x.icon} className="h-4 w-4"/></span>
      <div><div className="text-sm font-bold">${x.title}</div><div className="text-xs opacity-75">${x.detail}</div></div></li>`;
    return html`<div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
      <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-400/20 dark:bg-rose-500/5">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-rose-700 dark:text-rose-300"><${Icon} name="warning" className="h-4 w-4"/>What to work on${tl === undefined ? html`<span className="text-[11px] font-semibold opacity-60">(reading the timeline…)</span>` : null}</div>
        ${bad.length ? html`<ul className="space-y-2">${bad.map((x, i) => html`<${Item} key=${i} x=${x} tone="bad"/>`)}</ul>` : html`<p className="text-sm opacity-70">No big mistakes found in this game. Nice!</p>`}
      </div>
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-400/20 dark:bg-emerald-500/5">
        <div className="mb-2 flex items-center gap-1.5 text-sm font-black text-emerald-700 dark:text-emerald-300"><${Icon} name="check" className="h-4 w-4"/>What went well</div>
        ${good.length ? html`<ul className="space-y-2">${good.map((x, i) => html`<${Item} key=${i} x=${x} tone="good"/>`)}</ul>` : html`<p className="text-sm opacity-70">Nothing stood out this time.</p>`}
      </div>
    </div>`;
  }

  function MiniObj({ s }) {
    const n = (side, k) => s.objectives[side][k]?.kills || 0;
    return html`<div className="hidden flex-col gap-0.5 text-[11px] font-bold md:flex">
      ${[['us', BLUE], ['them', RED]].map(([side, color]) => html`<div key=${side} className="flex items-center gap-2" style=${{ color }}>
        ${[['dragon', 'dragon'], ['baron', 'baron'], ['tower', 'tower']].map(([k, icon]) => html`<span key=${k} className="inline-flex items-center gap-0.5" title=${(side === 'us' ? 'Your ' : 'Enemy ') + k + 's'}><${Icon} name=${icon} className="h-3.5 w-3.5"/>${n(side, k)}</span>`)}
      </div>`)}
    </div>`;
  }

  function MatchRow({ s, loadTimeline, tierText, tier }) {
    const [open, setOpen] = useState(false);
    const tone = s.remake ? 'border-l-violet-300' : s.win ? 'border-l-sky-400' : 'border-l-wine-400';
    const vs = (v, b) => (v >= b ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-300');
    return html`<li className=${'anim-rise rounded-2xl border border-l-[6px] border-violet-100 bg-white/60 p-3 dark:border-white/5 dark:bg-white/[.03] ' + tone}>
      <button onClick=${() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-3 text-left" aria-expanded=${open}>
        <div className="w-24 shrink-0">
          <div className=${'font-display text-lg font-bold ' + (s.remake ? 'opacity-60' : s.win ? 'text-sky-600 dark:text-sky-300' : 'text-wine-600 dark:text-wine-300')}>${s.remake ? 'Remake' : s.win ? 'Victory' : 'Defeat'}</div>
          <div className="text-[11px] opacity-60">${s.queue}</div><div className="text-[11px] opacity-60">${Math.round(s.minutes)} min · ${ago(s.when)}</div>
        </div>
        <${ChampIcon} champ=${s.champ} size=${48} level=${s.level}/>
        <div className="w-28">
          <div className="font-bold">${s.k} / <span className="text-rose-500">${s.d}</span> / ${s.a}</div>
          <div className="flex items-center gap-1 text-xs opacity-70">${s.kda.toFixed(2)} KDA · ${s.role ? html`<${LC.RoleIcon} role=${s.role} className="h-3.5 w-3.5"/>` : null}${ROLE_NAME[s.role] || ''}</div>
          ${s.badges[0] && html`<div className="mt-0.5"><${Pill} tone=${s.badges[0].tone} className="!px-1.5 !text-[10px]"><${Icon} name=${s.badges[0].icon} className="h-3 w-3"/>${s.badges[0].label}</${Pill}></div>`}
        </div>
        <div className="w-28 text-xs">
          <div><b className=${vs(s.csm, s.bench.cs)}>${s.csm.toFixed(1)}</b> CS/min</div>
          <div><b className=${vs(s.dmgm, s.bench.dmg)}>${Math.round(s.dmgm)}</b> dmg/min</div>
          <div><b className=${vs(s.vism, s.bench.vis)}>${s.vism.toFixed(2)}</b> vision/min</div>
        </div>
        <div className="flex flex-wrap gap-1">${s.items.map((id, i) => { const it = LC.itemById[String(id)]; return it ? html`<${LC.Img} key=${i} src=${it.img} alt=${it.name} title=${it.name} className="h-7 w-7 rounded-lg border-2 border-violet-300/70 dark:border-violet-400/30"/>` : html`<span key=${i} className="h-7 w-7 rounded-lg bg-violet-100 dark:bg-white/5"></span>`; })}</div>
        <${MiniObj} s=${s}/>
        <div className="ml-auto text-right">
          <${Pill} tone=${scoreTone(s.score)} className="!text-sm"><${Icon} name="paw" className="h-3.5 w-3.5"/>${sc(s.score)}<span className="text-[10px] opacity-60">/100</span></${Pill}>
          <div className="mt-1 text-[11px] opacity-60">${scoreWord(s.score)}</div>
        </div>
        <${Icon} name="chevronDown" className=${cx('h-5 w-5 text-violet-400 transition-transform', open && 'rotate-180')}/>
      </button>
      ${open && html`<${MatchDetail} s=${s} loadTimeline=${loadTimeline} tierText=${tierText} tier=${tier}/>`}
    </li>`;
  }

  /** Overview: average of the games in one role vs the average player of that rank & role. */
  function RoleCompare({ sums, tier, tierText }) {
    const sr = sums.filter((s) => s.sr && !s.remake && ROLE_NAME[s.role]);
    const counts = {};
    sr.forEach((s) => (counts[s.role] = (counts[s.role] || 0) + 1));
    const roles = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([r]) => r);
    const [role, setRole] = useState(roles[0]);
    const cur = roles.includes(role) ? role : roles[0];
    if (!cur) return html`<p className="text-sm opacity-60">No Summoner's Rift games with a role in the last ${sums.length} games, so there's nothing to compare yet.</p>`;
    const games = sr.filter((s) => s.role === cur);
    const avg = Object.fromEntries(LC.METRICS.map((m) => { const v = games.map((g) => g.v[m.k]).filter((x) => x != null); return [m.k, v.length ? v.reduce((a, b) => a + b, 0) / v.length : null]; }));
    return html`<div>
      ${roles.length > 1 && html`<div className="mb-3 flex flex-wrap gap-1.5">${roles.map((r) => html`<button key=${r} onClick=${() => setRole(r)}
        className=${cx('inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition', r === cur ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200')}>
        <${LC.RoleIcon} role=${r} className="h-3.5 w-3.5"/>${ROLE_NAME[r]} · ${counts[r]}</button>`)}</div>`}
      <p className="mb-3 text-xs opacity-70">${games.length} ${ROLE_NAME[cur]} game${games.length > 1 ? 's' : ''} compared with the average <b>${tierText} ${ROLE_NAME[cur]}</b>. Black tick = average.</p>
      <${CompareList} values=${avg} bench=${LC.benchmark(tier, cur)}/>
    </div>`;
  }

  function TagsCard({ sums, tier }) {
    const { tags, n } = useMemo(() => LC.playstyleTags(sums, tier), [sums, tier]);
    const tone = { good: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-500/10 dark:text-emerald-100',
      bad: 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-400/30 dark:bg-rose-500/10 dark:text-rose-100',
      violet: 'border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-100' };
    return html`<${Card} className="anim-rise">
      <${SectionTitle} icon="medal" sub=${`What the kitties noticed in the last ${n} Summoner's Rift games`}>Playstyle</${SectionTitle}>
      ${n < 3 ? html`<p className="text-sm opacity-60">Needs at least 3 Summoner's Rift games to read a playstyle.</p>`
        : !tags.length ? html`<p className="text-sm opacity-60">A very balanced player. Nothing stands out (yet).</p>`
        : html`<div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">${tags.map((t) => html`<div key=${t.label} className=${'flex items-start gap-2.5 rounded-2xl border p-2.5 ' + tone[t.tone]}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/80 dark:bg-white/10"><${Icon} name=${t.icon} className="h-5 w-5"/></span>
            <div><div className="font-bold leading-tight">${t.label}</div><div className="text-xs opacity-75">${t.why}</div></div></div>`)}</div>`}
    <//>`;
  }

  function PlayersTab({ main, setMain }) {
    const [q, setQ] = LC.useLocalState('playerQ', '');
    const [platform, setPlatform] = LC.useLocalState('playerRegion', 'euw1');
    const [count, setCount] = LC.useLocalState('playerCount', 10);
    const [state, setState] = useState({ status: 'idle' });
    const [links, setLinks] = useState(null);
    const [prevMain, setPrevMain] = useState(null);
    const parsed = () => { const m = q.trim().match(/^(.+?)\s*#\s*(.+)$/); return m ? { name: m[1].trim(), tag: m[2].trim() } : null; };

    const finish = (profile, matches, getTimeline) => {
      const solo = profile.ranks?.find((r) => r.queueType === 'RANKED_SOLO_5x5') || profile.ranks?.find((r) => r.queueType === 'RANKED_FLEX_SR');
      const tier = solo?.tier || 'GOLD';
      if (solo && !profile.demo) try { localStorage.setItem('lolcats:myBracket', JSON.stringify(LC.bracketOfTier(solo.tier))); } catch {}
      const sums = matches.map((m) => LC.summarizeMatch(m, profile.account.puuid, tier)).filter((s) => s.champ);
      const counts = {};
      sums.forEach((s) => (counts[s.champ.id] = (counts[s.champ.id] || 0) + 1));
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (top) { setPrevMain(main); setMain(top[0]); }
      setState({ status: 'done', profile, sums, tier, tierText: solo ? LC.tierLabel(solo) : 'Gold', ranked: !!solo, mostPlayed: top && { id: top[0], n: top[1] }, getTimeline });
    };

    const runDemo = (p = parsed() || { name: 'Kitty', tag: 'MEOW' }, n = count) => {
      const demo = LC.demoProfile(p.name, p.tag, n);
      finish(demo, demo.matches, async (id) => demo.timelines[id]);
      setState((s) => ({ ...s, demo: true }));
    };

    // fetch with one or two polite retries when Riot's rate limit (429) is hit
    const callRiot = async (params, tries = 2) => {
      try { return await LC.riotApi(params); }
      catch (e) {
        if (e.status !== 429 || !tries) throw e;
        const wait = Math.min(30, Number(e.retryAfter) || 10);
        setState((s) => ({ ...s, progress: (s.progress ? s.progress + ' · ' : '') + `Riot says slow down, waiting ${wait}s…` }));
        await new Promise((r) => setTimeout(r, wait * 1000));
        return callRiot(params, tries - 1);
      }
    };
    const getMatch = (id) => callRiot({ op: 'match', platform, id }).catch(() => null);

    const search = async (n = count) => {
      const p = parsed();
      if (!p) { setState({ status: 'error', msg: 'Write the Riot ID as Name#TAG (for example Faker#KR1).' }); return; }
      setLinks(LC.playerLinks(p.name, p.tag, platform));
      setState({ status: 'loading' });
      try {
        const prof = await callRiot({ op: 'profile', platform, id: `${p.name}#${p.tag}`, count: n });
        const matches = [];
        for (let i = 0; i < prof.matchIds.length; i += 3) {
          const batch = await Promise.all(prof.matchIds.slice(i, i + 3).map((id) => getMatch(id)));
          matches.push(...batch.filter(Boolean));
          setState({ status: 'loading', progress: matches.length + '/' + prof.matchIds.length + '…' });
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
    const RankBadge = ({ r, label }) => r ? html`<div className="rounded-2xl bg-violet-50 px-3 py-2 dark:bg-white/5">
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">${label}</div>
        <div className="font-display text-lg font-bold" style=${{ color: TIER_TONE[r.tier] }}>${r.tier[0] + r.tier.slice(1).toLowerCase()} ${['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(r.tier) ? '' : r.rank} · ${r.leaguePoints} LP</div>
        <div className="text-xs opacity-70">${r.wins}W ${r.losses}L · ${Math.round((r.wins / Math.max(1, r.wins + r.losses)) * 100)}%</div></div>` : null;

    return html`<div className="space-y-4">
      <${Card} className="anim-rise">
        <${SectionTitle} icon="search" sub="Look up any player by Riot ID. You'll get their match history scored by the kitties, plus quick links to DPM.lol, op.gg and more.">Find a summoner</${SectionTitle}>
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit=${(e) => { e.preventDefault(); search(); }}>
          <input value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Name#TAG" aria-label="Riot ID"
            className="min-w-0 flex-1 rounded-2xl border border-violet-200 bg-white px-4 py-3 text-base outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"/>
          <select value=${platform} onChange=${(e) => setPlatform(e.target.value)} aria-label="Region"
            className="rounded-2xl border border-violet-200 bg-white px-3 py-3 font-bold dark:border-violet-400/20 dark:bg-[#2a1736]">
            ${LC.REGIONS.map(([v, l]) => html`<option key=${v} value=${v}>${l}</option>`)}
          </select>
          <${Btn} variant="primary" className="!px-6 !py-3 !text-base" onClick=${() => search()} disabled=${st.status === 'loading'}>${st.status === 'loading' ? 'Searching…' : html`<${Icon} name="search" className="h-4 w-4"/>Search`}</${Btn}>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold opacity-60">Games:</span>
          <div className="inline-flex rounded-xl bg-violet-100 p-0.5 dark:bg-white/5" role="radiogroup" aria-label="Number of games">
            ${[10, 20, 30].map((n) => html`<button key=${n} type="button" role="radio" aria-checked=${count === n} disabled=${st.status === 'loading'}
              onClick=${() => { if (n === count) return; setCount(n); if (st.status === 'done') (st.demo ? runDemo(undefined, n) : search(n)); }}
              className=${cx('rounded-lg px-3 py-1 text-sm font-bold transition disabled:opacity-50', count === n ? 'bg-white text-violet-800 shadow dark:bg-violet-600 dark:text-white' : 'text-violet-700 hover:text-violet-900 dark:text-violet-200')}>${n}</button>`)}
          </div>
          ${count > 10 && html`<span className="text-[11px] opacity-50">More games take a little longer to load.</span>`}
        </div>
        ${links && html`<div className="anim-rise mt-3 flex flex-wrap items-center gap-2"><span className="text-xs font-bold opacity-60">Open on:</span>
          ${links.map(([n, u]) => html`<a key=${n} href=${u} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-wine-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:brightness-110">${n}<${Icon} name="external" className="h-3 w-3"/></a>`)}</div>`}
        ${st.status === 'loading' && st.progress && html`<p className="mt-2 text-sm opacity-70">${/^\d/.test(st.progress) ? 'Loading matches ' : ''}${st.progress}</p>`}
        ${st.status === 'error' && html`<p className="mt-3 rounded-2xl bg-rose-100 p-3 text-sm font-semibold text-rose-800 dark:bg-rose-500/15 dark:text-rose-200"><${Icon} name="catSad" className="mr-1 h-5 w-5 align-[-4px]"/>${st.msg}</p>`}
      <//>

      ${st.status === 'nolive' && html`<${Card} className="anim-rise">
        <${SectionTitle} icon="key">Live match history isn't switched on here yet</${SectionTitle}>
        <div className="space-y-2 text-sm leading-relaxed opacity-90">
          <p>DPM.lol, op.gg and u.gg don't let other websites read their data, so use the links above to open the player there. To see match history <b>right here</b>, LoL Cats talks to Riot's official API through a tiny serverless function. That needs a free Riot API key on your Netlify (or Vercel) site:</p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Log in at <a className="font-bold underline" href="https://developer.riotgames.com" target="_blank" rel="noopener">developer.riotgames.com</a> and copy your API key (or register a free Personal API Key, which doesn't expire every 24 hours).</li>
            <li>Netlify → your site → <b>Site configuration → Environment variables</b> → add <code className="rounded bg-violet-100 px-1 dark:bg-white/10">RIOT_API_KEY</code>.</li>
            <li>Redeploy, then search again.</li>
          </ol>
          <p className="opacity-70">${st.code === 'no-key' ? 'The function is deployed, but RIOT_API_KEY is missing.' : 'This copy of the site has no serverless function (GitHub Pages can only serve static files).'}</p>
        </div>
        <${Btn} className="mt-3" onClick=${() => runDemo()}><${Icon} name="paw" className="h-4 w-4"/>Show a demo with made-up games</${Btn}>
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
                <div className="text-xs opacity-70">This kitty is now your site mascot. ${prevMain !== null && prevMain !== st.mostPlayed.id ? html`<button className="font-bold underline" onClick=${() => { setMain(prevMain); setPrevMain(null); }}>undo</button>` : null}</div></div>
            </div>`}
          <//>
          <${Card} className="anim-rise">
            <${SectionTitle} icon="chart" sub=${`Last ${st.sums.length} games · ${Math.round(avg((s) => (s.win ? 1 : 0)) * 100)}% wins · average kitty score ${sc(avg((s) => s.score))}/100`}>
              You vs the average ${st.tierText} player</${SectionTitle}>
            <${RoleCompare} sums=${st.sums} tier=${st.tier} tierText=${st.tierText}/>
            <p className="mt-3 text-[11px] opacity-50">${st.ranked ? '' : 'Unranked, so we compare with Gold. '}Averages are rough estimates per rank and role, not official Riot numbers.</p>
          <//>
        </div>
        <${TagsCard} sums=${st.sums} tier=${st.tier}/>
        <${Card} className="anim-rise">
          <${SectionTitle} icon="gamepad" sub="Tap a game to see objectives, gold leads over time, team scores and how you did against your rank.">Match history</${SectionTitle}>
          ${st.sums.length ? html`<ul className="space-y-2">${st.sums.map((s) => html`<${MatchRow} key=${s.id} s=${s} loadTimeline=${st.getTimeline} tier=${st.tier} tierText=${st.tierText}/>`)}</ul>`
            : html`<p className="text-sm opacity-60">No recent games found.</p>`}
        <//>
      </div>`}

      ${st.status === 'idle' && html`<${Card} className="anim-rise text-center">
        <div className="flex justify-center"><${CatAvatar} champ=${LC.byId.Yuumi} size=${120} animated/></div>
        <p className="mt-2 text-sm opacity-70">Search for a Riot ID to see their games scored by the kitties.</p>
        <${Btn} className="mt-3" onClick=${() => runDemo()}><${Icon} name="paw" className="h-4 w-4"/>Or try a demo profile</${Btn}>
      <//>`}
    </div>`;
  }

  LC.PlayersPage = function PlayersPage({ parts, main, setMain }) {
    const tab = parts[0] === 'oracle' ? 'oracle' : 'players';
    const tabs = [['players', 'search', 'Players & matches'], ['oracle', 'orb', 'Magic 8-Ball']];
    return html`<div>
      <${LC.Hero} eyebrow="Page 3 · Players" title=${tab === 'oracle' ? 'Magic 8-Ball Kitty' : 'Summoner Stats'} champ=${main ? LC.byId[main] : LC.byId.Yuumi}
        text=${tab === 'oracle' ? "Ask the cat whether you'll win your next game. The cat is honest. Brutally. Painfully. Rudely." : 'Match history with team and player scores, lead timelines and rank comparison, plus your most played champion as your mascot.'}/>
      <div className="mb-4 inline-flex rounded-2xl bg-violet-100 p-1 dark:bg-white/5" role="tablist">
        ${tabs.map(([id, ic, l]) => html`<a key=${id} role="tab" aria-selected=${tab === id} href=${'#/' + id}
          className=${cx('inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition', tab === id ? 'bg-white text-violet-800 shadow dark:bg-violet-600 dark:text-white' : 'text-violet-700 hover:text-violet-900 dark:text-violet-200')}><${Icon} name=${ic} className="h-4 w-4"/>${l}</a>`)}
      </div>
      ${tab === 'oracle' ? html`<${LC.OraclePage} main=${main} setMain=${setMain} noHero/>` : html`<${PlayersTab} main=${main} setMain=${setMain}/>`}
    </div>`;
  };
})();
