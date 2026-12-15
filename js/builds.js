/* LoL Cats – win-rate builds collected from real ranked games (see server/builds-core.mjs). */
(function () {
  const LC = window.LC;
  const { useState, useEffect } = React;
  const html = LC.html;

  // Four wide rank groups (narrow ranks would take weeks to fill with a development API key).
  LC.BRACKETS = [
    { id: 'ALL', label: 'All ranks' },
    { id: 'IRON_SILVER', label: 'Iron–Silver', tiers: ['IRON', 'BRONZE', 'SILVER'], color: '#8f9bb3' },
    { id: 'GOLD_PLAT', label: 'Gold–Platinum', tiers: ['GOLD', 'PLATINUM'], color: '#d4a017' },
    { id: 'EMERALD_DIAMOND', label: 'Emerald–Diamond', tiers: ['EMERALD', 'DIAMOND'], color: '#10b981' },
    { id: 'MASTER_PLUS', label: 'Master+', tiers: ['MASTER', 'GRANDMASTER', 'CHALLENGER'], color: '#a855f7' },
  ];
  LC.bracketOfTier = (tier) => (LC.BRACKETS.find((b) => b.tiers?.includes(tier)) || {}).id || null;
  // older saved choices used single ranks ("GOLD", "IRON_BRONZE"…): map them to their group
  LC.normBracket = (id) => LC.BRACKETS.some((b) => b.id === id) ? id
    : LC.bracketOfTier(String(id || '').split('_')[0]) || (id === 'MASTER_PLUS' ? 'MASTER_PLUS' : 'ALL');
  LC.MIN_STATS_GAMES = 50;   // below this we show Riot's recommendation instead
  LC.SOLID_STATS_GAMES = 200; // below this the numbers are marked "low confidence"

  const cache = {};
  LC.loadBuildStats = (champ, bracket, role, who = 'all') => {
    const k = [champ.key, bracket, role, who].join('|');
    if (!cache[k]) {
      cache[k] = fetch('api/builds?' + new URLSearchParams({ op: 'champ', id: champ.key, group: bracket, role: LC.POS[role], who }))
        .then(async (r) => { if (!r.ok) throw Object.assign(new Error('no stats'), { status: r.status }); return r.json(); })
        .catch((e) => { delete cache[k]; return { unavailable: true, status: e.status }; });
    }
    return cache[k];
  };

  /** { status: 'loading' | 'ok' | 'thin' | 'unavailable', data } */
  LC.useBuildStats = (champ, bracket, role, who = 'all') => {
    const [st, setSt] = useState({ status: 'loading' });
    useEffect(() => {
      if (!champ) return;
      let alive = true;
      setSt({ status: 'loading' });
      LC.loadBuildStats(champ, bracket, role, who).then((d) => {
        if (!alive) return;
        if (d.unavailable) setSt({ status: 'unavailable', data: d });
        else setSt({ status: d.rec && d.rec.games >= LC.MIN_STATS_GAMES ? 'ok' : 'thin', data: d });
      });
      return () => { alive = false; };
    }, [champ?.id, bracket, role, who]);
    return st;
  };

  const pct = (x) => Math.round(x * 100) + '%';
  LC.pct = pct;
  /** "54% WR · picked in 1,234 games (38%)" */
  LC.WinRate = ({ wr, g, pick, className = '' }) => html`<span className=${'whitespace-nowrap text-[11px] font-bold ' + className}
    title=${`${pct(wr)} win rate in ${g.toLocaleString()} games` + (pick != null ? ` – picked in ${pct(pick)} of games` : '')}>
    <span className=${wr >= 0.53 ? 'text-emerald-600 dark:text-emerald-400' : wr < 0.47 ? 'text-rose-600 dark:text-rose-300' : 'text-violet-700 dark:text-violet-200'}>${pct(wr)} WR</span>
    <span className="opacity-60"> · ${g.toLocaleString()} game${g === 1 ? '' : 's'}${pick != null ? ` (${pick < 0.01 ? '<1%' : pct(pick)})` : ''}</span></span>`;

  /** Skill order grid (15 levels × Q W E R). */
  LC.SkillGrid = ({ seq, icons }) => {
    if (!seq) return null;
    return html`<div className="overflow-x-auto"><table className="border-separate border-spacing-0.5 text-[10px] font-black">
      <tbody>${['Q', 'W', 'E', 'R'].map((k) => html`<tr key=${k}>
        <td className="pr-1">${icons?.[k] ? html`<img src=${icons[k]} alt=${k} title=${k} className="h-6 w-6 rounded-md"/>` : html`<span className="grid h-6 w-6 place-items-center rounded-md bg-violet-200 dark:bg-white/10">${k}</span>`}</td>
        ${[...seq].map((ch, i) => html`<td key=${i} className=${'h-6 w-6 rounded-md text-center align-middle ' + (ch === k ? (k === 'R' ? 'bg-wine-500 text-white' : 'bg-violet-600 text-white') : 'bg-violet-100/70 text-transparent dark:bg-white/5')}>${ch === k ? i + 1 : '.'}</td>`)}
      </tr>`)}</tbody></table></div>`;
  };
})();
