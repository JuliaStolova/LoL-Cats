/* LoL Cats – shared UI bits */
(function () {
  const LC = window.LC;
  const { useState, useEffect, useMemo, useRef } = React;
  const html = LC.html;

  LC.useLocalState = function (key, init) {
    const [v, setV] = useState(() => {
      try { const s = localStorage.getItem('lolcats:' + key); return s ? JSON.parse(s) : typeof init === 'function' ? init() : init; }
      catch { return typeof init === 'function' ? init() : init; }
    });
    useEffect(() => { try { localStorage.setItem('lolcats:' + key, JSON.stringify(v)); } catch {} }, [key, v]);
    return [v, setV];
  };

  LC.cx = (...a) => a.filter(Boolean).join(' ');

  LC.Card = ({ className = '', children, ...rest }) => html`<section ...${rest}
    className=${'card rounded-3xl border border-violet-200/70 bg-white/75 p-4 shadow-[0_8px_30px_-12px_rgba(109,40,217,.25)] backdrop-blur-md sm:p-5 dark:border-violet-400/15 dark:bg-[#21122b]/75 ' + className}>${children}</section>`;

  const BTN = {
    primary: 'bg-gradient-to-r from-violet-600 to-wine-600 text-white shadow-md shadow-violet-500/25 hover:brightness-110',
    soft: 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-violet-500/15 dark:text-violet-100 dark:hover:bg-violet-500/25',
    ghost: 'text-violet-700 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-white/5',
    wine: 'bg-wine-100 text-wine-800 hover:bg-wine-200 dark:bg-wine-500/20 dark:text-wine-100 dark:hover:bg-wine-500/30',
  };
  LC.Btn = ({ variant = 'soft', className = '', children, ...rest }) => html`<button type="button" ...${rest}
    className=${'btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2 text-sm font-bold transition duration-200 active:scale-95 disabled:opacity-40 disabled:pointer-events-none ' + BTN[variant] + ' ' + className}>${children}</button>`;

  LC.Pill = ({ children, tone = 'violet', className = '' }) => {
    const tones = {
      violet: 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-200',
      wine: 'bg-wine-100 text-wine-800 dark:bg-wine-500/20 dark:text-wine-200',
      good: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200',
      bad: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200',
      amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200',
    };
    return html`<span className=${'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ' + tones[tone] + ' ' + className}>${children}</span>`;
  };

  LC.Img = ({ src, alt, className = '', fallback, style, title }) => {
    const [err, setErr] = useState(false);
    if (!src || err) return html`<div style=${style} className=${'grid place-items-center bg-violet-200 font-display font-bold text-violet-700 dark:bg-violet-900 dark:text-violet-200 ' + className}>${fallback || (alt || '?')[0]}</div>`;
    return html`<img src=${src} alt=${alt} title=${title} loading="lazy" onError=${() => setErr(true)} className=${className} style=${style}/>`;
  };

  LC.ItemIcon = ({ name, item, size = 'h-10 w-10', onClick }) => {
    const it = item || LC.itemByName?.[name];
    if (!it) return null;
    return html`<button type="button" onClick=${onClick || (() => (location.hash = '#/wiki/item/' + it.id))}
      title=${it.name + ' — ' + (it.gold?.total ?? '') + 'g'} className="group relative shrink-0 transition hover:-translate-y-0.5">
      <${LC.Img} src=${it.img} alt=${it.name} className=${size + ' rounded-xl border-2 border-violet-300/70 dark:border-violet-400/30'}/>
    </button>`;
  };

  LC.SectionTitle = ({ children, sub, icon }) => html`<div className="mb-3">
    <h2 className="flex items-center gap-2 font-display text-lg font-bold text-violet-900 sm:text-xl dark:text-violet-50">${icon && (LC.ICONS?.[icon] ? html`<span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-wine-500 text-white shadow-sm"><${LC.Icon} name=${icon} className="h-[18px] w-[18px]"/></span>` : html`<span aria-hidden="true">${icon}</span>`)}${children}</h2>
    ${sub && html`<p className="text-sm text-violet-900/60 dark:text-violet-100/60">${sub}</p>`}</div>`;

  LC.Modal = ({ open, onClose, title, children, wide }) => {
    useEffect(() => {
      if (!open) return;
      const k = (e) => e.key === 'Escape' && onClose();
      window.addEventListener('keydown', k);
      document.body.style.overflow = 'hidden';
      return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
    }, [open]);
    if (!open) return null;
    return ReactDOM.createPortal(html`<div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label=${title}>
      <div className="anim-fade absolute inset-0 bg-[#1a0b1f]/55 backdrop-blur-sm" onClick=${onClose}></div>
      <div className=${'anim-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-violet-200/60 bg-[#fdf9ff] shadow-2xl sm:rounded-3xl dark:border-violet-400/20 dark:bg-[#1d0f26] ' + (wide ? 'max-w-5xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between border-b border-violet-200/60 px-5 py-3 dark:border-violet-400/15">
          <h3 className="font-display text-lg font-bold text-violet-900 dark:text-violet-50">${title}</h3>
          <button onClick=${onClose} className="rounded-xl p-2 text-violet-700 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-white/10" aria-label="Close"><${LC.Icon} name="x" className="h-5 w-5"/></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">${children}</div>
      </div>
    </div>`, document.body);
  };

  LC.RoleFilter = ({ value, onChange, includeAll = true }) => html`<div className="flex flex-wrap gap-1.5">
    ${includeAll && html`<button onClick=${() => onChange('')} className=${LC.cx('rounded-full px-3 py-1 text-xs font-bold transition', !value ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200')}>All</button>`}
    ${LC.ROLES.map((r) => html`<button key=${r.id} onClick=${() => onChange(r.id)} className=${LC.cx('rounded-full px-3 py-1 text-xs font-bold transition', value === r.id ? 'bg-violet-600 text-white' : 'bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-white/5 dark:text-violet-200')}><${LC.RoleIcon} role=${r.id} className="mr-1 h-3.5 w-3.5 align-[-2px]"/>${r.label}</button>`)}
  </div>`;

  /** Champion picker modal with search + role filter */
  LC.ChampionPicker = ({ open, onClose, onPick, role = '', disabled = [], title = 'Pick a kitty' }) => {
    const [q, setQ] = useState('');
    const [r, setR] = useState(role);
    const inp = useRef(null);
    useEffect(() => { if (open) { setR(role); setQ(''); setTimeout(() => inp.current?.focus(), 50); } }, [open, role]);
    const dis = new Set(disabled);
    const list = useMemo(() => LC.champions.filter((c) => (!r || c.roles.includes(r)) && c.name.toLowerCase().includes(q.toLowerCase())), [q, r, open]);
    return html`<${LC.Modal} open=${open} onClose=${onClose} title=${title} wide>
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input ref=${inp} value=${q} onInput=${(e) => setQ(e.target.value)} placeholder="Search champion…"
          className="w-full rounded-2xl border border-violet-200 bg-white px-4 py-2.5 text-sm outline-none ring-violet-400 focus:ring-2 sm:max-w-xs dark:border-violet-400/20 dark:bg-white/5"/>
        <${LC.RoleFilter} value=${r} onChange=${setR}/>
      </div>
      <div className="grid grid-cols-3 gap-2 xs:grid-cols-4 sm:grid-cols-6 lg:grid-cols-8">
        ${list.map((c) => html`<button key=${c.id} disabled=${dis.has(c.id)} onClick=${() => { onPick(c.id); onClose(); }}
          className="group flex flex-col items-center rounded-2xl p-1.5 transition hover:bg-violet-100 disabled:opacity-25 dark:hover:bg-white/5">
          <span className="transition duration-200 group-hover:-translate-y-1 group-hover:rotate-[-4deg]"><${LC.CatAvatar} champ=${c} size=${58}/></span>
          <span className="w-full truncate text-center text-[11px] font-bold text-violet-900 dark:text-violet-100">${c.name}</span>
        </button>`)}
        ${!list.length && html`<p className="col-span-full py-10 text-center text-sm opacity-60">No kitty with that name</p>`}
      </div>
    <//>`;
  };

  LC.Toggle = ({ checked, onChange, label }) => html`<label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm font-semibold">
    <span className=${LC.cx('relative h-6 w-11 rounded-full transition', checked ? 'bg-violet-600' : 'bg-violet-200 dark:bg-white/15')}>
      <input type="checkbox" className="peer sr-only" checked=${checked} onChange=${(e) => onChange(e.target.checked)}/>
      <span className=${LC.cx('absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200', checked && 'translate-x-5')}></span>
    </span>${label}</label>`;
})();
