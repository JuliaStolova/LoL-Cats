/* LoL Cats – win-rate builds collected from real ranked games (see server/builds-core.mjs). */
(function () {
  const LC = window.LC;
  const { useState, useEffect } = React;
  const html = LC.html;

  LC.BRACKETS = [
    { id: 'ALL', label: 'All ranks' },
    { id: 'IRON_BRONZE', label: 'Iron–Bronze', tiers: ['IRON', 'BRONZE'], color: '#a0613c' },
    { id: 'SILVER', label: 'Silver', tiers: ['SILVER'], color: '#8f9bb3' },
    { id: 'GOLD', label: 'Gold', tiers: ['GOLD'], color: '#d4a017' },
    { id: 'PLATINUM', label: 'Platinum', tiers: ['PLATINUM'], color: '#2fb3a7' },
    { id: 'EMERALD', label: 'Emerald', tiers: ['EMERALD'], color: '#10b981' },
    { id: 'DIAMOND', label: 'Diamond', tiers: ['DIAMOND'], color: '#5b8def' },
    { id: 'MASTER_PLUS', label: 'Master+', tiers: ['MASTER', 'GRANDMASTER', 'CHALLENGER'], color: '#a855f7' },
  ];
  LC.bracketOfTier = (tier) => (LC.BRACKETS.find((b) => b.tiers?.includes(tier)) || {}).id || null;
  LC.MIN_STATS_GAMES = 8;

  const cache = {};
  LC.loadBuildStats = (champ, bracket, role) => {
    const k = [champ.key, bracket, role].join('|');
    if (!cache[k]) {
      cache[k] = fetch('api/builds?' + new URLSearchParams({ op: 'champ', id: champ.key, bracket, role: LC.POS[role] }))
        .then(async (r) => { if (!r.ok) throw Object.assign(new Error('no stats'), { status: r.status }); return r.json(); })
        .catch((e) => { delete cache[k]; return { unavailable: true, status: e.status }; });
    }
    return cache[k];
  };

  /** { status: 'loading' | 'ok' | 'thin' | 'unavailable', data } */
  LC.useBuildStats = (champ, bracket, role) => {
    const [st, setSt] = useState({ status: 'loading' });
    useEffect(() => {
      if (!champ) return;
      let alive = true;
      setSt({ status: 'loading' });
      LC.loadBuildStats(champ, bracket, role).then((d) => {
        if (!alive) return;
        if (d.unavailable) setSt({ status: 'unavailable', data: d });
        else setSt({ status: d.rec && d.rec.games >= LC.MIN_STATS_GAMES ? 'ok' : 'thin', data: d });
      });
      return () => { alive = false; };
    }, [champ?.id, bracket, role]);
    return st;
  };

  const pct = (x) => Math.round(x * 100) + '%';
  LC.WinRate = ({ wr, g, className = '' }) => html`<span className=${'whitespace-nowrap text-[11px] font-bold ' + className}>
    <span className=${wr >= 0.53 ? 'text-emerald-600 dark:text-emerald-400' : wr < 0.47 ? 'text-rose-600 dark:text-rose-300' : 'text-violet-700 dark:text-violet-200'}>${pct(wr)}</span>
    <span className="opacity-50"> · ${g} game${g === 1 ? '' : 's'}</span></span>`;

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
