/* LoL Cats – Page 1: Draft Lab, Bravery & Team Shuffler */
(function () {
  const LC = window.LC;
  const { useState, useMemo } = React;
  const html = LC.html;
  const { Card, Btn, Pill, CatAvatar, SectionTitle, cx } = LC;

  const EMPTY = () => ({ blue: [null, null, null, null, null], red: [null, null, null, null, null], bans: { blue: [null, null, null, null, null], red: [null, null, null, null, null] } });
  const SIDE = {
    blue: { label: 'Blue Kittens', text: 'text-sky-700 dark:text-sky-300', ring: 'ring-sky-400', bar: 'bg-sky-500', soft: 'bg-sky-50 dark:bg-sky-500/10', hex: '#0ea5e9' },
    red: { label: 'Red Kittens', text: 'text-wine-700 dark:text-wine-300', ring: 'ring-wine-400', bar: 'bg-wine-500', soft: 'bg-wine-50 dark:bg-wine-500/10', hex: '#c83e6e' },
  };

  function BanRow({ draft, side, sel, onSelect, onClear }) {
    return html`<div className="mb-3 flex items-center gap-1.5">
      <span className="mr-1 text-[11px] font-bold uppercase tracking-wider opacity-60">Bans</span>
      ${draft.bans[side].map((id, i) => {
        const c = id && LC.byId[id];
        const active = sel && sel.kind === 'ban' && sel.side === side && sel.idx === i;
        return html`<button key=${i} onClick=${() => (c ? onClear(i) : onSelect(i))} title=${c ? 'Remove ban: ' + c.name : 'Add ban'}
          className=${cx('relative grid h-9 w-9 place-items-center overflow-hidden rounded-full border-2 border-dashed border-violet-300 transition hover:scale-105 dark:border-violet-400/30', active && 'ring-2 ' + SIDE[side].ring)}>
          ${c ? html`<${LC.Img} src=${c.img} alt=${c.name} className="h-full w-full grayscale"/><span className="absolute inset-0 grid place-items-center text-lg font-black text-rose-500"><${LC.Icon} name="ban" className="h-6 w-6"/></span>` : html`<span className="text-xs opacity-40">🚫</span>`}
        </button>`;
      })}
    </div>`;
  }

  function TeamColumn({ draft, side, sel, setSel, openPicker, clear, analysis, braveBuilds }) {
    const S = SIDE[side];
    return html`<${Card} className="anim-rise">
      <div className="mb-2 flex items-center justify-between">
        <h3 className=${'font-display text-lg font-bold ' + S.text}>${S.label}</h3>
        <${Pill} tone=${side === 'blue' ? 'violet' : 'wine'}>${draft[side].filter(Boolean).length}/5</${Pill}>
      </div>
      <${BanRow} draft=${draft} side=${side} sel=${sel}
        onSelect=${(i) => { setSel({ side, idx: i, kind: 'ban' }); openPicker({ side, idx: i, kind: 'ban' }); }}
        onClear=${(i) => clear(side, i, 'ban')}/>
      <ul className="space-y-2">
        ${LC.ROLES.map((r, i) => {
          const c = draft[side][i] && LC.byId[draft[side][i]];
          const active = sel && sel.kind === 'pick' && sel.side === side && sel.idx === i;
          const mu = analysis.matchups.find((m) => m.role === r.id);
          const edge = mu ? (side === 'blue' ? mu.s : -mu.s) : 0;
          const bb = c && braveBuilds?.[c.id];
          return html`<li key=${r.id}>
            <div role="button" tabIndex="0" onClick=${() => setSel({ side, idx: i, kind: 'pick' })} onKeyDown=${(e) => e.key === 'Enter' && setSel({ side, idx: i, kind: 'pick' })}
              className=${cx('group flex cursor-pointer items-center gap-3 rounded-2xl border p-2 transition duration-200',
                active ? 'border-transparent ring-2 ' + S.ring + ' ' + S.soft : 'border-violet-100 hover:border-violet-300 dark:border-white/5 dark:hover:border-violet-400/30')}>
              <div className="w-11 shrink-0 text-center">
                <div className="flex justify-center text-violet-700 dark:text-violet-200"><${LC.RoleIcon} role=${r.id} className="h-5 w-5"/></div>
                <div className="text-[10px] font-black tracking-wider opacity-60">${r.short}</div>
              </div>
              ${c
                ? html`<div key=${c.id} className="anim-pop -my-1 shrink-0"><${CatAvatar} champ=${c} size=${52} animated=${active}/></div>`
                : html`<div className="grid h-[62px] w-[52px] shrink-0 place-items-center rounded-2xl bg-violet-100/70 text-violet-400 dark:bg-white/5"><${LC.PawPrint} size=${22}/></div>`}
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">${c ? c.name : html`<span className="opacity-50">Empty slot</span>`}</div>
                <div className="truncate text-xs opacity-60">${c ? LC.ARCH_LABEL[c.arch] + ' · ' + c.dmg : 'Tap for suggestions'}</div>
                ${mu && Math.abs(edge) >= 1 && html`<div className=${'mt-0.5 text-[11px] font-bold ' + (edge > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>${edge > 0 ? html`<${LC.Icon} name="trendUp" className="mr-0.5 h-3.5 w-3.5 align-[-2px]"/>lane favoured` : html`<${LC.Icon} name="trendDown" className="mr-0.5 h-3.5 w-3.5 align-[-2px]"/>lane is tough`}</div>`}
                ${bb && html`<div className="mt-1 flex flex-wrap gap-1">${[bb.boots, ...bb.items].filter(Boolean).map((it) => html`<${LC.ItemIcon} key=${it.id} item=${it} size="h-6 w-6"/>`)}</div>`}
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button onClick=${(e) => { e.stopPropagation(); setSel({ side, idx: i, kind: 'pick' }); openPicker({ side, idx: i, kind: 'pick' }); }}
                  className="rounded-xl px-2 py-1 text-xs font-bold text-violet-700 hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-white/10" aria-label=${'Pick ' + r.label}><${LC.Icon} name="pencil" className="h-4 w-4"/></button>
                ${c && html`<button onClick=${(e) => { e.stopPropagation(); clear(side, i, 'pick'); }}
                  className="rounded-xl px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-500/10" aria-label=${'Clear ' + r.label}><${LC.Icon} name="x" className="h-4 w-4"/></button>`}
              </div>
            </div>
          </li>`;
        })}
      </ul>
    <//>`;
  }

  function WinBar({ p }) {
    const b = Math.round(p * 100);
    return html`<div>
      <div className="mb-1.5 flex items-end justify-between font-display">
        <span className="text-2xl font-bold text-sky-600 dark:text-sky-300">${b}%</span>
        <span className="text-xs font-bold uppercase tracking-widest opacity-60">Win chance</span>
        <span className="text-2xl font-bold text-wine-600 dark:text-wine-300">${100 - b}%</span>
      </div>
      <div className="flex h-4 overflow-hidden rounded-full bg-wine-400/80">
        <div className="h-full rounded-r-full bg-gradient-to-r from-sky-400 to-violet-500 transition-[width] duration-700 ease-out" style=${{ width: b + '%' }}></div>
      </div>
    </div>`;
  }

  function PhaseChart({ a }) {
    const bc = a.blue.stats.curve || [0, 0, 0], rc = a.red.stats.curve || [0, 0, 0];
    const labels = ['Early', 'Mid', 'Late'];
    const max = Math.max(1, ...bc, ...rc);
    return html`<div>
      <div className="mb-2 text-xs font-bold uppercase tracking-widest opacity-60">Power curve</div>
      <div className="grid grid-cols-3 gap-3">
        ${labels.map((l, i) => {
          const d = bc[i] - rc[i];
          return html`<div key=${l} className="rounded-2xl bg-violet-50 p-2 text-center dark:bg-white/5">
            <div className="flex h-16 items-end justify-center gap-1.5">
              <div className="w-4 rounded-t-md bg-sky-400 transition-all duration-700" style=${{ height: (bc[i] / max) * 100 + '%' }}></div>
              <div className="w-4 rounded-t-md bg-wine-400 transition-all duration-700" style=${{ height: (rc[i] / max) * 100 + '%' }}></div>
            </div>
            <div className="mt-1 text-xs font-bold">${l}</div>
            <div className=${'text-[11px] font-bold ' + (Math.abs(d) < 0.5 ? 'opacity-50' : d > 0 ? 'text-sky-600 dark:text-sky-300' : 'text-wine-600 dark:text-wine-300')}>
              ${Math.abs(d) < 0.5 ? 'even' : d > 0 ? 'Blue ahead' : 'Red ahead'}</div>
          </div>`;
        })}
      </div>
    </div>`;
  }

  function CompTable({ a }) {
    const rows = [['Physical / Magic', (s) => `${s.ad ?? 0} / ${s.ap ?? 0}`, 'swords'], ['Frontline', (s) => s.front ?? 0, 'shield'], ['Engage', (s) => s.engage ?? 0, 'burst'],
      ['Peel', (s) => s.peel ?? 0, 'heart'], ['Poke', (s) => s.poke ?? 0, 'target'], ['Hypercarries', (s) => s.carry ?? 0, 'star']];
    return html`<table className="w-full text-sm">
      <thead><tr className="text-xs uppercase tracking-wider opacity-60"><th className="py-1 text-left font-bold text-sky-600 dark:text-sky-300">Blue</th><th></th><th className="py-1 text-right font-bold text-wine-600 dark:text-wine-300">Red</th></tr></thead>
      <tbody>${rows.map(([l, f, ic]) => html`<tr key=${l} className="border-t border-violet-100 dark:border-white/5">
        <td className="py-1.5 font-bold">${f(a.blue.stats)}</td><td className="py-1.5 text-center text-xs opacity-70"><span className="inline-flex items-center gap-1"><${LC.Icon} name=${ic} className="h-3.5 w-3.5"/>${l}</span></td><td className="py-1.5 text-right font-bold">${f(a.red.stats)}</td></tr>`)}</tbody>
    </table>`;
  }

  function Notes({ a }) {
    const list = (team, side) => html`<div>
      <div className=${'mb-1 text-xs font-bold uppercase tracking-wider ' + SIDE[side].text}>${SIDE[side].label}</div>
      <ul className="space-y-1 text-sm">
        ${team.synergies?.slice(0, 4).map((s, i) => html`<li key=${'s' + i} className="flex gap-1.5"><span className="mt-0.5 text-wine-500"><${LC.Icon} name="hearts" className="h-4 w-4"/></span><span><b>${s.a.name} + ${s.b.name}</b> <span className="opacity-70">— ${s.why}</span></span></li>`)}
        ${team.notes.map((n, i) => html`<li key=${i} className=${'flex gap-1.5 ' + (n.bad ? 'text-rose-600 dark:text-rose-300' : '')}><span className=${'mt-0.5 ' + (n.bad ? 'text-rose-500' : 'text-emerald-500')}><${LC.Icon} name=${n.bad ? 'warning' : 'check'} className="h-4 w-4"/></span><span>${n.t}</span></li>`)}
        ${!team.notes.length && !team.synergies?.length && html`<li className="opacity-50">Pick at least 3 kitties…</li>`}
      </ul></div>`;
    return html`<div className="grid gap-4 sm:grid-cols-2">${list(a.blue, 'blue')}${list(a.red, 'red')}</div>`;
  }

  function Suggestions({ draft, sel, onPick }) {
    const [anyRole, setAnyRole] = useState(false);
    const side = sel?.side || 'blue';
    const idx = sel?.idx ?? draft[side].findIndex((x) => !x);
    const slot = idx < 0 ? 0 : idx;
    const list = useMemo(() => LC.suggest(draft, side, slot, 10, { anyRole }), [JSON.stringify(draft), side, slot, anyRole]);
    const max = Math.max(...list.map((x) => x.s), 1);
    return html`<${Card} className="anim-rise">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <${SectionTitle} icon="sparkles" sub=${'Best picks for the selected slot, based on comp balance, counters and synergies.'}>
          Suggestions · <span className=${SIDE[side].text}>${side === 'blue' ? 'Blue' : 'Red'} ${LC.ROLES[slot].label}</span>
        </${SectionTitle}>
        <${LC.Toggle} checked=${anyRole} onChange=${setAnyRole} label="Off-role picks"/>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        ${list.map(({ c, s, reasons }, i) => html`<li key=${c.id} className="anim-rise" style=${{ animationDelay: i * 35 + 'ms' }}>
          <button onClick=${() => onPick(side, slot, c.id)} className="flex w-full items-center gap-3 rounded-2xl border border-violet-100 p-2 text-left transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-white/5 dark:hover:border-violet-400/30">
            <${CatAvatar} champ=${c} size=${46}/>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2"><span className="truncate font-bold">${c.name}</span><span className="text-[11px] opacity-60">${LC.ARCH_LABEL[c.arch]}</span></div>
              <div className="my-1 h-1.5 overflow-hidden rounded-full bg-violet-100 dark:bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-wine-500" style=${{ width: Math.max(8, (s / max) * 100) + '%' }}></div></div>
              <div className="flex flex-wrap gap-1">${reasons.map((r, j) => html`<${Pill} key=${j} tone=${r.bad ? 'bad' : r.good ? 'good' : 'violet'} className="!text-[10px]">${r.t}</${Pill}>`)}</div>
            </div>
          </button>
        </li>`)}
      </ul>
    <//>`;
  }

  function DraftLab() {
    const [draft, setDraft] = LC.useLocalState('draft', EMPTY);
    const [sel, setSel] = useState({ side: 'blue', idx: 0, kind: 'pick' });
    const [picker, setPicker] = useState(null);
    const [aroundOpen, setAroundOpen] = useState(false);
    const [braveBuilds, setBraveBuilds] = LC.useLocalState('braveBuilds', {});
    const champs = (side) => draft[side].map((id) => id && LC.byId[id]);
    const a = useMemo(() => LC.analyze(champs('blue'), champs('red')), [JSON.stringify(draft)]);
    const taken = [...draft.blue, ...draft.red, ...draft.bans.blue, ...draft.bans.red].filter(Boolean);

    const setSlot = (side, idx, id, kind = 'pick') => setDraft((d) => {
      const n = JSON.parse(JSON.stringify(d));
      if (kind === 'ban') n.bans[side][idx] = id; else n[side][idx] = id;
      return n;
    });
    const pickAndAdvance = (side, idx, id) => {
      setSlot(side, idx, id);
      const next = draft[side].findIndex((x, i) => !x && i !== idx);
      if (next >= 0) setSel({ side, idx: next, kind: 'pick' });
    };
    const bravery = (sides) => {
      const d = LC.bravery(draft, sides);
      setDraft(d);
      const bb = {};
      sides.forEach((s) => d[s].forEach((id) => id && (bb[id] = LC.braveryBuild())));
      setBraveBuilds(bb);
    };
    const autofill = () => {
      let d = JSON.parse(JSON.stringify(draft));
      ['blue', 'red'].forEach((s) => d[s].forEach((id, i) => { if (!id) { const best = LC.suggest(d, s, i, 1)[0]; if (best) d[s][i] = best.c.id; } }));
      setDraft(d);
    };

    return html`<div className="space-y-4">
      <${Card} className="anim-rise">
        <div className="flex flex-wrap items-center gap-2">
          <${Btn} variant="primary" onClick=${() => bravery(['blue', 'red'])}><${LC.Icon} name="dice" className="h-4 w-4"/>Bravery draft</${Btn}>
          <${Btn} onClick=${() => bravery([sel.side])}><${LC.Icon} name="dice" className="h-4 w-4"/>Bravery ${sel.side} only</${Btn}>
          <${Btn} onClick=${() => setAroundOpen(true)}><${LC.Icon} name="yarn" className="h-4 w-4"/>Build around a champion</${Btn}>
          <${Btn} onClick=${autofill}><${LC.Icon} name="sparkles" className="h-4 w-4"/>Auto-complete</${Btn}>
          <${Btn} variant="ghost" onClick=${() => setDraft((d) => ({ blue: d.red, red: d.blue, bans: { blue: d.bans.red, red: d.bans.blue } }))}><${LC.Icon} name="swap" className="h-4 w-4"/>Swap sides</${Btn}>
          <${Btn} variant="wine" onClick=${() => { setDraft(EMPTY()); setBraveBuilds({}); setSel({ side: 'blue', idx: 0, kind: 'pick' }); }}><${LC.Icon} name="reset" className="h-4 w-4"/>Reset</${Btn}>
        </div>
        <p className="mt-2 text-xs opacity-60">Tap a slot to get suggestions for it, or the pencil to choose a champion yourself. “Build around” fills the selected side around one champion and counters the enemy picks.</p>
      <//>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr_1fr]">
        <div className="order-1"><${TeamColumn} draft=${draft} side="blue" sel=${sel} setSel=${setSel} openPicker=${setPicker} clear=${(s, i, k) => setSlot(s, i, null, k)} analysis=${a} braveBuilds=${braveBuilds}/></div>
        <div className="order-3 space-y-4 lg:order-2">
          <${Card} className="anim-rise space-y-5">
            <${WinBar} p=${a.winBlue}/>
            <${PhaseChart} a=${a}/>
            <${CompTable} a=${a}/>
          <//>
          <${Card} className="anim-rise"><${SectionTitle} icon="flask">Team analysis</${SectionTitle}><${Notes} a=${a}/>
            ${a.matchups.length > 0 && html`<div className="mt-4">
              <div className="mb-1 text-xs font-bold uppercase tracking-wider opacity-60">Lane matchups</div>
              <ul className="space-y-1 text-sm">${a.matchups.map((m) => html`<li key=${m.role} className="flex items-center justify-between gap-2">
                <span className="truncate"><b className="text-sky-600 dark:text-sky-300">${m.a.name}</b> vs <b className="text-wine-600 dark:text-wine-300">${m.e.name}</b></span>
                <${Pill} tone=${Math.abs(m.s) < 1 ? 'violet' : m.s > 0 ? 'good' : 'bad'}>${Math.abs(m.s) < 1 ? 'Even' : m.s > 0 ? 'Blue' : 'Red'}</${Pill}></li>`)}</ul></div>`}
          <//>
        </div>
        <div className="order-2 lg:order-3"><${TeamColumn} draft=${draft} side="red" sel=${sel} setSel=${setSel} openPicker=${setPicker} clear=${(s, i, k) => setSlot(s, i, null, k)} analysis=${a} braveBuilds=${braveBuilds}/></div>
      </div>
      ${sel.kind === 'pick' && html`<${Suggestions} draft=${draft} sel=${sel} onPick=${pickAndAdvance}/>`}
      <p className="text-center text-xs opacity-50">Win chance is a fun estimate from team-comp heuristics (damage mix, frontline, engage, counters & synergies) — not live ranked statistics.</p>
      <${LC.ChampionPicker} open=${!!picker} onClose=${() => setPicker(null)} role=${picker && picker.kind === 'pick' ? LC.ROLE_IDS[picker.idx] : ''}
        title=${picker ? (picker.kind === 'ban' ? 'Ban a champion' : `Pick ${picker.side} ${LC.ROLES[picker.idx].label}`) : ''}
        disabled=${taken} onPick=${(id) => (picker.kind === 'ban' ? setSlot(picker.side, picker.idx, id, 'ban') : pickAndAdvance(picker.side, picker.idx, id))}/>
      <${LC.ChampionPicker} open=${aroundOpen} onClose=${() => setAroundOpen(false)} title=${`Build ${sel.side} team around…`}
        disabled=${[...draft.bans.blue, ...draft.bans.red, ...draft[sel.side === 'blue' ? 'red' : 'blue']].filter(Boolean)}
        onPick=${(id) => { setDraft(LC.buildAround(draft, sel.side, id)); setBraveBuilds({}); }}/>
    </div>`;
  }

  // ---------------- Team shuffler ----------------
  const SAMPLE = ['Purrcy', 'Meowgician', 'Clawdia', 'Whiskerface', 'Sir Fluff', 'Catnip Carl', 'Mittens', 'Kitty Ferro', 'Biscuit', 'Nyanners'];
  const blankPlayers = () => Array.from({ length: 10 }, () => ({ name: '', role: 'fill', team: '' }));

  function Shuffler({ goDraft }) {
    const [players, setPlayers] = LC.useLocalState('players', blankPlayers);
    const [opts, setOpts] = LC.useLocalState('shuffleOpts', { lockTeams: false, lockRoles: false, champs: false });
    const [res, setRes] = useState(null);
    const [spin, setSpin] = useState(0);
    const [copied, setCopied] = useState(false);
    const upd = (i, k, v) => setPlayers((p) => p.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
    const count = players.filter((p) => p.name.trim()).length;
    const doShuffle = () => { setRes(LC.shuffleTeams(players, opts)); setSpin((s) => s + 1); setCopied(false); };
    const asText = () => res && ['blue', 'red'].map((t) => `${t === 'blue' ? 'Blue' : 'Red'} team\n` + res[t].filter(Boolean).map((p) => `${LC.ROLES[LC.ROLE_IDS.indexOf(p.role)].label}: ${p.name}${p.champ ? ' (' + LC.byId[p.champ].name + ')' : ''}`).join('\n')).join('\n\n');
    const sel = 'rounded-xl border border-violet-200 bg-white px-2 py-2 text-sm dark:border-violet-400/20 dark:bg-[#2a1736]';

    return html`<div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
      <${Card} className="anim-rise">
        <${SectionTitle} icon="note" sub="Write names, optionally choose a preferred role or team, then lock what should stay and shuffle the rest.">Players (${count}/10)</${SectionTitle}>
        <div className="space-y-2">
          ${players.map((p, i) => html`<div key=${i} className="grid grid-cols-[1fr_auto_auto] gap-2">
            <input value=${p.name} onInput=${(e) => upd(i, 'name', e.target.value)} placeholder=${'Player ' + (i + 1)} aria-label=${'Player ' + (i + 1) + ' name'}
              className="min-w-0 rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm outline-none ring-violet-400 focus:ring-2 dark:border-violet-400/20 dark:bg-white/5"/>
            <select value=${p.role} onChange=${(e) => upd(i, 'role', e.target.value)} className=${sel} aria-label="Preferred role">
              <option value="fill">Fill</option>${LC.ROLES.map((r) => html`<option key=${r.id} value=${r.id}>${r.label}</option>`)}
            </select>
            <select value=${p.team} onChange=${(e) => upd(i, 'team', e.target.value)} className=${sel} aria-label="Team">
              <option value="">Any team</option><option value="blue">Blue</option><option value="red">Red</option>
            </select>
          </div>`)}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
          <${LC.Toggle} checked=${opts.lockTeams} onChange=${(v) => setOpts({ ...opts, lockTeams: v })} label=${html`<${LC.Icon} name="lock" className="mr-1 h-4 w-4 align-[-3px]"/>Lock teams`}/>
          <${LC.Toggle} checked=${opts.lockRoles} onChange=${(v) => setOpts({ ...opts, lockRoles: v })} label=${html`<${LC.Icon} name="lock" className="mr-1 h-4 w-4 align-[-3px]"/>Lock roles`}/>
          <${LC.Toggle} checked=${opts.champs} onChange=${(v) => setOpts({ ...opts, champs: v })} label=${html`<${LC.Icon} name="paw" className="mr-1 h-4 w-4 align-[-3px]"/>Roll champions`}/>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <${Btn} variant="primary" onClick=${doShuffle} disabled=${!count}><${LC.Icon} name="shuffle" className="h-4 w-4"/>Shuffle!</${Btn}>
          <${Btn} onClick=${() => setPlayers((ps) => ps.map((p, i) => ({ ...p, name: p.name || SAMPLE[i] })))}><${LC.Icon} name="sparkles" className="h-4 w-4"/>Fill sample names</${Btn}>
          <${Btn} variant="wine" onClick=${() => { setPlayers(blankPlayers()); setRes(null); }}>Clear</${Btn}>
        </div>
      <//>
      <${Card} className="anim-rise">
        <${SectionTitle} icon="users">Teams</${SectionTitle}>
        ${!res ? html`<div className="grid place-items-center py-12 text-center opacity-70"><${CatAvatar} champ=${LC.byId.Yuumi} size=${110} animated/><p className="mt-2 text-sm">Add names and hit shuffle — Yuumi will sort you into teams.</p></div>`
          : html`<div key=${spin} className="grid gap-3 sm:grid-cols-2">
            ${['blue', 'red'].map((t) => html`<div key=${t} className=${'rounded-2xl p-3 ' + SIDE[t].soft}>
              <div className=${'mb-2 font-display font-bold ' + SIDE[t].text}>${SIDE[t].label}</div>
              <ul className="space-y-1.5">${res[t].map((p, i) => html`<li key=${i} className="anim-rise flex items-center gap-2" style=${{ animationDelay: i * 60 + (t === 'red' ? 30 : 0) + 'ms' }}>
                <span className="w-9 text-center text-[10px] font-black opacity-60">${LC.ROLES[i].short}</span>
                ${p?.champ && html`<${CatAvatar} champ=${LC.byId[p.champ]} size=${32} showBadge=${false}/>`}
                <span className="min-w-0 flex-1 truncate text-sm font-bold">${p ? p.name : html`<span className="opacity-40">—</span>`}</span>
                ${p?.champ && html`<span className="truncate text-xs opacity-70">${LC.byId[p.champ].name}</span>`}
              </li>`)}</ul>
            </div>`)}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <${Btn} onClick=${doShuffle}><${LC.Icon} name="shuffle" className="h-4 w-4"/>Re-shuffle</${Btn}>
            <${Btn} onClick=${() => { navigator.clipboard?.writeText(asText()); setCopied(true); }}>${copied ? html`<${LC.Icon} name="check" className="h-4 w-4"/>Copied` : html`<${LC.Icon} name="clipboard" className="h-4 w-4"/>Copy teams`}</${Btn}>
            ${opts.champs && html`<${Btn} variant="primary" onClick=${() => { goDraft(res); }}><${LC.Icon} name="arrowRight" className="h-4 w-4"/>Analyse in Draft Lab</${Btn}>`}
          </div>`}
      <//>
    </div>`;
  }

  LC.DraftPage = function DraftPage() {
    const [tab, setTab] = LC.useLocalState('draftTab', 'lab');
    const [labKey, setLabKey] = useState(0);
    const goDraft = (res) => {
      const d = EMPTY();
      ['blue', 'red'].forEach((t) => res[t].forEach((p, i) => p?.champ && (d[t][i] = p.champ)));
      localStorage.setItem('lolcats:draft', JSON.stringify(d));
      setLabKey((k) => k + 1); setTab('lab');
    };
    const tabs = [['lab', 'flask', 'Draft Lab'], ['shuffle', 'shuffle', 'Team Shuffler']];
    return html`<div>
      <${LC.Hero} eyebrow="Page 1 · Draft" title="Draft Lab" img=${LC.yuumiSplash} champ=${LC.byId.Yuumi}
        text="Build a draft and Yuumi will whisper the next pick, the win chance, synergies and counters. Feeling chaotic? Hit Bravery."/>
      <div className="mb-4 inline-flex rounded-2xl bg-violet-100 p-1 dark:bg-white/5" role="tablist">
        ${tabs.map(([id, ic, l]) => html`<button key=${id} role="tab" aria-selected=${tab === id} onClick=${() => setTab(id)}
          className=${cx('inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold transition', tab === id ? 'bg-white text-violet-800 shadow dark:bg-violet-600 dark:text-white' : 'text-violet-700 hover:text-violet-900 dark:text-violet-200')}><${LC.Icon} name=${ic} className="h-4 w-4"/>${l}</button>`)}
      </div>
      ${tab === 'lab' ? html`<${DraftLab} key=${labKey}/>` : html`<${Shuffler} goDraft=${goDraft}/>`}
    </div>`;
  };
})();
