/* LoL Cats – draft maths: team-comp scoring, win probability, suggestions, bravery & shuffler. */
(function () {
  const LC = window.LC;
  const T = () => LC.TRAITS;
  const ROLE_IDS = ['top', 'jungle', 'mid', 'adc', 'support'];
  LC.ROLE_IDS = ROLE_IDS;

  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  LC.rand = rand; LC.pick = pick; LC.shuffle = shuffle;

  const synergyIndex = () => {
    if (LC._syn) return LC._syn;
    const m = {};
    LC.SYNERGY.forEach(([a, b, s, why]) => {
      (m[a] = m[a] || []).push({ id: b, s, why });
      (m[b] = m[b] || []).push({ id: a, s, why });
    });
    return (LC._syn = m);
  };
  LC.synergiesOf = (id) => synergyIndex()[id] || [];

  // inverse counters: champion → champions it is good against
  LC.goodAgainst = (id) => Object.entries(LC.COUNTERS).filter(([, list]) => list.includes(id)).map(([k]) => k);

  /** pair synergy between two champions (curated + heuristic) */
  function pairSynergy(a, b) {
    const cur = synergyIndex()[a.id]?.find((x) => x.id === b.id);
    if (cur) return { s: cur.s, why: cur.why, curated: true };
    const t = T();
    let s = 0, why = '';
    const one = (x, y) => {
      if ((x.id === 'Yasuo' || x.id === 'Yone') && t.knockup.has(y.id)) { s = Math.max(s, 6); why = `${y.name} knockups feed ${x.name}'s ult`; }
      if (t.engage.has(x.id) && t.followup.has(y.id) && s < 4) { s = 4; why = `${x.name} engages, ${y.name} follows up`; }
      if (t.peel.has(x.id) && t.hypercarry.has(y.id) && s < 4) { s = 4; why = `${x.name} peels for hypercarry ${y.name}`; }
      if (t.poke.has(x.id) && t.poke.has(y.id) && s < 2) { s = 2; why = 'Double poke siege'; }
    };
    one(a, b); one(b, a);
    return s ? { s, why } : null;
  }
  LC.pairSynergy = pairSynergy;

  /** how much champion `a` is favoured against `b` (positive = a wins) */
  function matchup(a, b, sameLane) {
    let s = 0; const why = [];
    if ((LC.COUNTERS[b.id] || []).includes(a.id)) { s += 6; why.push(`${a.name} counters ${b.name}`); }
    if ((LC.COUNTERS[a.id] || []).includes(b.id)) { s -= 6; why.push(`${b.name} counters ${a.name}`); }
    const ta = a.tags || [], tb = b.tags || [];
    const h = (x, y) => (x[0] === 'Assassin' && ['Mage', 'Marksman'].includes(y[0]) ? 1.5 : 0) + (x[0] === 'Tank' && y[0] === 'Assassin' ? 1.5 : 0) +
      (x[0] === 'Fighter' && y[0] === 'Tank' ? 1 : 0) + (x[0] === 'Marksman' && y[0] === 'Tank' ? 1 : 0) + (x[0] === 'Mage' && y[0] === 'Fighter' ? 0.5 : 0);
    s += (h(ta, tb) - h(tb, ta)) * (sameLane ? 1 : 0.4);
    if (sameLane) {
      const ra = (a.stats?.attackrange || 175) > 300, rb = (b.stats?.attackrange || 175) > 300;
      if ((a.roles[0] === 'top' || a.roles[0] === 'mid') && ra !== rb) s += ra ? 1 : -1;
      if (T().early.has(a.id) && !T().early.has(b.id)) s += 1;
      if (T().early.has(b.id) && !T().early.has(a.id)) s -= 1;
    }
    return { s, why };
  }
  LC.matchup = matchup;

  /** Composition score of a single team (0 when empty). */
  function compScore(team) {
    const champs = team.filter(Boolean);
    const out = { score: 0, notes: [], stats: {} };
    if (!champs.length) return out;
    const t = T();
    const dmgers = champs.filter((c) => !['tank', 'engagesupport', 'enchanter'].includes(c.arch));
    const ap = champs.filter((c) => c.dmg === 'AP').length, ad = champs.length - ap;
    const front = champs.filter((c) => c.frontline).length;
    const engage = champs.filter((c) => t.engage.has(c.id)).length;
    const peel = champs.filter((c) => t.peel.has(c.id)).length;
    const poke = champs.filter((c) => t.poke.has(c.id)).length;
    const carry = champs.filter((c) => t.hypercarry.has(c.id)).length;
    const curve = [0, 0, 0];
    champs.forEach((c) => {
      const v = t.early.has(c.id) ? [3, 2, 1] : t.late.has(c.id) ? [1, 2, 3.2] : [2, 2.2, 2];
      v.forEach((x, i) => (curve[i] += x));
    });
    out.stats = { ap, ad, front, engage, peel, poke, carry, curve, n: champs.length };
    const n = champs.length;
    let s = 0;
    if (n >= 3) {
      const apDmg = dmgers.filter((c) => c.dmg === 'AP').length, adDmg = dmgers.length - apDmg;
      if (dmgers.length >= 3 && (apDmg === 0 || adDmg === 0)) { s -= 7; out.notes.push({ bad: true, t: `All ${apDmg ? 'magic' : 'physical'} damage — enemies stack one resist` }); }
      else if (apDmg && adDmg) { s += 3; out.notes.push({ t: 'Mixed physical & magic damage' }); }
      if (front === 0) { s -= 7; out.notes.push({ bad: true, t: 'No frontline — who stands in front?' }); }
      else if (front >= 2) { s += 4; out.notes.push({ t: `${front} frontliners to soak damage` }); }
      if (engage === 0) { s -= 5; out.notes.push({ bad: true, t: 'No reliable engage' }); }
      else { s += Math.min(engage, 3) * 1.5; out.notes.push({ t: `${engage} engage tool${engage > 1 ? 's' : ''}` }); }
      if (carry >= 1 && peel >= 1) { s += 3; out.notes.push({ t: 'Peel protects your hypercarry' }); }
      if (carry >= 2 && peel === 0) { s -= 3; out.notes.push({ bad: true, t: 'Multiple carries, zero peel' }); }
      if (poke >= 3) { s += 2; out.notes.push({ t: 'Strong poke / siege' }); }
    }
    // synergies
    const syn = [];
    for (let i = 0; i < champs.length; i++)
      for (let j = i + 1; j < champs.length; j++) {
        const p = pairSynergy(champs[i], champs[j]);
        if (p) { syn.push({ a: champs[i], b: champs[j], ...p }); s += p.s * 0.6; }
      }
    out.synergies = syn.sort((a, b) => b.s - a.s);
    out.score = s;
    return out;
  }
  LC.compScore = compScore;

  /** Full draft analysis. blue/red = arrays of 5 champion objects (or null) in role order */
  LC.analyze = function (blue, red) {
    const b = compScore(blue), r = compScore(red);
    const matchups = [];
    let mu = 0;
    ROLE_IDS.forEach((role, i) => {
      const a = blue[i], e = red[i];
      if (a && e) {
        const m = matchup(a, e, true);
        mu += m.s;
        matchups.push({ role, a, e, s: m.s, why: m.why });
      }
    });
    // global counters (not lane)
    const globalNotes = [];
    blue.forEach((a, i) => a && red.forEach((e, j) => {
      if (!e || i === j) return;
      const m = matchup(a, e, false);
      if (Math.abs(m.s) >= 5) globalNotes.push({ a, e, s: m.s, why: m.why });
      mu += m.s * 0.35;
    }));
    const diff = b.score - r.score + mu;
    const picks = blue.filter(Boolean).length + red.filter(Boolean).length;
    let p = 1 / (1 + Math.exp(-diff / 16));
    // confidence grows with picks
    p = 0.5 + (p - 0.5) * Math.min(1, picks / 6);
    p = Math.max(0.2, Math.min(0.8, p));
    return { blue: b, red: r, matchups, globalNotes: globalNotes.slice(0, 6), winBlue: p, diff };
  };

  /** Suggest champions for a team/role slot. side: 'blue'|'red'. */
  LC.suggest = function (draft, side, roleIdx, limit = 10, opts = {}) {
    const role = ROLE_IDS[roleIdx];
    const allies = draft[side].map((id) => id && LC.byId[id]);
    const enemies = draft[side === 'blue' ? 'red' : 'blue'].map((id) => id && LC.byId[id]);
    const taken = new Set([...draft.blue, ...draft.red, ...draft.bans.blue, ...draft.bans.red].filter(Boolean));
    const pool = LC.champions.filter((c) => !taken.has(c.id) && (opts.anyRole || c.roles.includes(role)));
    const baseAllies = allies.slice(); baseAllies[roleIdx] = null;
    const base = compScore(baseAllies).score;
    return pool
      .map((c) => {
        const reasons = [];
        let s = c.roles[0] === role ? 4 : c.roles.includes(role) ? 1.5 : -3;
        if (c.roles[0] === role) reasons.push({ t: `Main ${LC.ROLES[roleIdx].label}` });
        const tmp = baseAllies.slice(); tmp[roleIdx] = c;
        const comp = compScore(tmp);
        const delta = comp.score - base;
        s += delta * 0.8;
        const team = baseAllies.filter(Boolean);
        team.forEach((a) => { const p = pairSynergy(c, a); if (p && p.s >= 4) reasons.push({ t: `Synergy with ${a.name}`, good: true }); });
        enemies.forEach((e, j) => {
          if (!e) return;
          const m = matchup(c, e, j === roleIdx);
          s += m.s * (j === roleIdx ? 1 : 0.4);
          if (m.s >= 4) reasons.push({ t: `Strong vs ${e.name}`, good: true });
          if (m.s <= -4) reasons.push({ t: `Weak vs ${e.name}`, bad: true });
        });
        const ap = team.filter((x) => x.dmg === 'AP').length, ad = team.length - ap;
        if (team.length >= 2 && ap === 0 && c.dmg === 'AP' && !['tank', 'enchanter', 'engagesupport'].includes(c.arch)) reasons.push({ t: 'Adds magic damage', good: true });
        if (team.length >= 2 && ad === 0 && c.dmg === 'AD') reasons.push({ t: 'Adds physical damage', good: true });
        if (!team.some((x) => x.frontline) && c.frontline && team.length >= 2) reasons.push({ t: 'Adds frontline', good: true });
        if (!team.some((x) => T().engage.has(x.id)) && T().engage.has(c.id) && team.length >= 2) reasons.push({ t: 'Adds engage', good: true });
        s += Math.random() * 0.6; // tiny jitter so ties don't look robotic
        return { c, s, reasons: reasons.slice(0, 4) };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, limit);
  };

  /** Build a team around an anchor champion, avoiding/countering the enemy side. */
  LC.buildAround = function (draft, side, anchorId) {
    const anchor = LC.byId[anchorId];
    const d = JSON.parse(JSON.stringify(draft));
    d[side] = [null, null, null, null, null];
    const anchorRole = ROLE_IDS.indexOf(anchor.roles[0]);
    d[side][anchorRole] = anchorId;
    ROLE_IDS.forEach((_, i) => {
      if (d[side][i]) return;
      const best = LC.suggest(d, side, i, 3)[0];
      if (best) d[side][i] = best.c.id;
    });
    return d;
  };

  /** Bravery: random champions that fit each role. */
  LC.bravery = function (draft, sides = ['blue', 'red']) {
    const d = JSON.parse(JSON.stringify(draft));
    const taken = new Set([...d.bans.blue, ...d.bans.red].filter(Boolean));
    sides.forEach((s) => (d[s] = [null, null, null, null, null]));
    ['blue', 'red'].forEach((s) => d[s].forEach((id) => id && taken.add(id)));
    sides.forEach((s) => {
      ROLE_IDS.forEach((role, i) => {
        const pool = LC.champions.filter((c) => c.roles.includes(role) && !taken.has(c.id));
        const c = pick(pool);
        if (c) { d[s][i] = c.id; taken.add(c.id); }
      });
    });
    return d;
  };

  /** random bravery build for a champion */
  LC.braveryBuild = function () {
    const legendary = LC.items.filter((i) => i.gold?.total >= 2200 && !(i.tags || []).includes('Boots') && !(i.into || []).length && i.gold.purchasable && i.inStore !== false && !i.requiredChampion && !i.requiredAlly && !i.hideFromAll && (i.depth || 1) >= 2);
    const boots = LC.items.filter((i) => (i.tags || []).includes('Boots') && i.gold?.total > 300 && i.gold.purchasable);
    return { boots: pick(boots), items: shuffle(legendary).slice(0, 5), keystone: pick(Object.values(LC.RUNES)).keystone };
  };

  /** Team shuffler. players: [{name, role:'fill'|roleId, team:'blue'|'red'|''}] */
  LC.shuffleTeams = function (players, { lockTeams, lockRoles, champs }) {
    const ps = players.filter((p) => p.name.trim());
    const teams = { blue: [], red: [] };
    const free = [];
    // 1. team assignment
    if (lockTeams) {
      ps.forEach((p) => (p.team === 'blue' || p.team === 'red') && teams[p.team].length < 5 ? teams[p.team].push(p) : free.push(p));
    } else free.push(...ps);
    if (lockRoles && !lockTeams) {
      // spread same-role players across teams so both get their role
      const byRole = {};
      shuffle(free).forEach((p) => (byRole[p.role] = byRole[p.role] || []).push(p));
      const rest = [];
      Object.entries(byRole).forEach(([role, list]) => {
        if (role === 'fill') return rest.push(...list);
        list.forEach((p, i) => {
          const t = i % 2 === 0 ? 'blue' : 'red';
          if (i < 2 && teams[t].length < 5) teams[t].push(p); else rest.push(p);
        });
      });
      free.length = 0; free.push(...rest);
    }
    shuffle(free).forEach((p) => {
      const t = teams.blue.length < teams.red.length ? 'blue' : teams.red.length < teams.blue.length ? 'red' : pick(['blue', 'red']);
      (teams[t].length < 5 ? teams[t] : teams[t === 'blue' ? 'red' : 'blue']).push(p);
    });
    // 2. roles inside each team
    const result = {};
    const used = new Set();
    Object.entries(teams).forEach(([t, members]) => {
      const slots = [null, null, null, null, null];
      const rest = [];
      shuffle(members).forEach((p) => {
        const idx = ROLE_IDS.indexOf(p.role);
        if (lockRoles && idx >= 0 && !slots[idx]) slots[idx] = p; else rest.push(p);
      });
      rest.forEach((p) => { const i = slots.findIndex((x) => !x); if (i >= 0) slots[i] = p; });
      result[t] = slots.map((p, i) => {
        if (!p) return null;
        let champ = null;
        if (champs) {
          const pool = LC.champions.filter((c) => c.roles.includes(ROLE_IDS[i]) && !used.has(c.id));
          champ = pick(pool); if (champ) used.add(champ.id);
        }
        return { name: p.name, role: ROLE_IDS[i], champ: champ && champ.id };
      });
    });
    return result;
  };
})();
