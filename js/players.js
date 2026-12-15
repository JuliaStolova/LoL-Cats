/* LoL Cats – player lookup: Riot API (through our serverless proxy) + match scoring + demo data */
(function () {
  const LC = window.LC;

  LC.REGIONS = [
    ['euw1', 'EUW', 'euw'], ['eun1', 'EUNE', 'eune'], ['na1', 'NA', 'na'], ['kr', 'KR', 'kr'], ['br1', 'BR', 'br'], ['la1', 'LAN', 'lan'],
    ['la2', 'LAS', 'las'], ['oc1', 'OCE', 'oce'], ['tr1', 'TR', 'tr'], ['ru', 'RU', 'ru'], ['jp1', 'JP', 'jp'], ['me1', 'ME', 'me'],
    ['sg2', 'SEA', 'sg'], ['tw2', 'TW', 'tw'], ['vn2', 'VN', 'vn'], ['ph2', 'PH', 'ph'], ['th2', 'TH', 'th'],
  ];
  LC.QUEUES = { 420: 'Ranked Solo/Duo', 440: 'Ranked Flex', 400: 'Normal Draft', 430: 'Normal Blind', 490: 'Quickplay', 450: 'ARAM', 1700: 'Arena', 900: 'ARURF', 1900: 'URF', 700: 'Clash', 0: 'Custom' };
  const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
  LC.TIERS = TIERS;

  /** Links to the player on popular stat sites (DPM.lol has no public API, so we link to it). */
  LC.playerLinks = (name, tag, platform) => {
    const reg = (LC.REGIONS.find((r) => r[0] === platform) || [])[2] || 'euw';
    const n = encodeURIComponent(name), t = encodeURIComponent(tag);
    return [
      ['DPM.lol', `https://dpm.lol/${n}-${t}`],
      ['op.gg', `https://op.gg/lol/summoners/${reg}/${n}-${t}`],
      ['u.gg', `https://u.gg/lol/profile/${platform}/${n}-${t}/overview`],
      ['League of Graphs', `https://www.leagueofgraphs.com/summoner/${reg}/${n}-${t}`],
      ['Porofessor (live game)', `https://porofessor.gg/live/${reg}/${n}-${t}`],
    ];
  };

  // ---------------- API ----------------
  const API = 'api/riot';
  LC.riotApi = async (params) => {
    const r = await fetch(API + '?' + new URLSearchParams(params));
    let body = null;
    try { body = await r.json(); } catch {}
    if (!r.ok || !body) {
      const e = new Error((body && body.message) || 'Live lookup unavailable');
      e.code = body?.error || (r.status === 404 && !body ? 'no-function' : 'http-' + r.status);
      if ((r.status === 404 || r.status === 405) && !body?.error) e.code = 'no-function';
      throw e;
    }
    return body;
  };

  // ---------------- rank benchmarks (rough averages, lane = top/mid/adc) ----------------
  const lerp = (a, b, t) => a + (b - a) * t;
  LC.benchmark = (tier, role) => {
    const i = Math.max(0, TIERS.indexOf(tier || 'GOLD'));
    const t = i / (TIERS.length - 1);
    const sup = role === 'UTILITY', jg = role === 'JUNGLE';
    return {
      cs: sup ? lerp(0.9, 1.4, t) : jg ? lerp(4.4, 6.6, t) : lerp(4.6, 8.3, t),
      dmg: sup ? lerp(230, 420, t) : jg ? lerp(380, 640, t) : lerp(430, 860, t),
      vis: sup ? lerp(1.4, 3.0, t) : jg ? lerp(0.6, 1.4, t) : lerp(0.45, 1.05, t),
      kda: lerp(2.0, 3.6, t),
    };
  };

  /** Score one participant 0–10 */
  function playerScore(p, team, minutes, bench) {
    const kda = (p.kills + p.assists) / Math.max(1, p.deaths);
    const teamKills = Math.max(1, team.reduce((s, x) => s + x.kills, 0));
    const kp = (p.kills + p.assists) / teamKills;
    const dmgShare = p.totalDamageDealtToChampions / Math.max(1, team.reduce((s, x) => s + x.totalDamageDealtToChampions, 0));
    const sup = p.teamPosition === 'UTILITY';
    const csm = (p.totalMinionsKilled + p.neutralMinionsKilled) / minutes;
    const parts = [
      [0.3, Math.min(kda / bench.kda, 2.2)],
      [0.2, Math.min(kp / 0.5, 2)],
      [0.2, Math.min(dmgShare / (sup ? 0.1 : 0.21), 2)],
      [sup ? 0.05 : 0.15, Math.min(csm / bench.cs, 1.8)],
      [sup ? 0.25 : 0.15, Math.min(p.visionScore / minutes / bench.vis, 2)],
    ];
    const w = parts.reduce((s, x) => s + x[0], 0);
    const avg = parts.reduce((s, [wt, v]) => s + wt * v, 0) / w;
    return Math.max(0, Math.min(10, avg * 5.2 + (p.win ? 0.6 : 0)));
  }

  /** Turn a match-v5 match into what the UI needs. */
  LC.summarizeMatch = function (m, puuid, tier) {
    const info = m.info;
    const minutes = Math.max(1, info.gameDuration / 60);
    const me = info.participants.find((p) => p.puuid === puuid) || info.participants[0];
    const team = info.participants.filter((p) => p.teamId === me.teamId);
    const enemy = info.participants.filter((p) => p.teamId !== me.teamId);
    const opp = enemy.find((p) => p.teamPosition && p.teamPosition === me.teamPosition) || null;
    const bench = LC.benchmark(tier, me.teamPosition);
    const scoreOf = (p) => playerScore(p, info.participants.filter((x) => x.teamId === p.teamId), minutes, LC.benchmark(tier, p.teamPosition));
    const withScores = (arr) => arr.map((p) => ({ ...p, score: scoreOf(p) }));
    const T = withScores(team), E = withScores(enemy);
    const teamObj = info.teams.find((t) => t.teamId === me.teamId)?.objectives || {};
    const enemyObj = info.teams.find((t) => t.teamId !== me.teamId)?.objectives || {};
    const objShare = ['dragon', 'baron', 'tower', 'riftHerald', 'horde'].reduce((acc, k) => {
      const a = teamObj[k]?.kills || 0, b = enemyObj[k]?.kills || 0;
      return a + b ? acc.concat(a / (a + b)) : acc;
    }, []);
    const obj = objShare.length ? objShare.reduce((a, b) => a + b, 0) / objShare.length : 0.5;
    const teamScore = Math.max(0, Math.min(10, T.reduce((s, p) => s + p.score, 0) / T.length * 0.75 + obj * 2.5));
    const enemyScore = Math.max(0, Math.min(10, E.reduce((s, p) => s + p.score, 0) / E.length * 0.75 + (1 - obj) * 2.5));
    const cs = me.totalMinionsKilled + me.neutralMinionsKilled;
    const meS = T.find((p) => p.puuid === me.puuid);
    return {
      id: m.metadata.matchId, raw: m, me: meS, team: T, enemy: E, opp, win: me.win, champ: LC.byId[me.championName] || LC.champions.find((c) => c.key === String(me.championId)),
      k: me.kills, d: me.deaths, a: me.assists, kda: (me.kills + me.assists) / Math.max(1, me.deaths), cs, csm: cs / minutes, dmg: me.totalDamageDealtToChampions,
      dmgm: me.totalDamageDealtToChampions / minutes, vism: me.visionScore / minutes, gold: me.goldEarned, minutes, role: me.teamPosition,
      items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5, me.item6], queue: LC.QUEUES[info.queueId] || 'Game', queueId: info.queueId,
      when: info.gameEndTimestamp || info.gameCreation, score: meS.score, teamScore, enemyScore, bench, remake: info.gameDuration < 300,
      objectives: { us: teamObj, them: enemyObj },
    };
  };

  /** Gold leads over time from a (slim) timeline. */
  LC.analyzeTimeline = function (tl, s) {
    const pidOf = (puuid) => (tl.info.participants.find((p) => p.puuid === puuid) || {}).participantId;
    const meId = pidOf(s.me.puuid);
    const oppId = s.opp ? pidOf(s.opp.puuid) : null;
    const usIds = s.team.map((p) => pidOf(p.puuid)), themIds = s.enemy.map((p) => pidOf(p.puuid));
    const sum = (f, ids) => ids.reduce((acc, id) => acc + (f.participantFrames[id]?.totalGold || 0), 0);
    const team = tl.info.frames.map((f) => sum(f, usIds) - sum(f, themIds));
    const lane = oppId ? tl.info.frames.map((f) => (f.participantFrames[meId]?.totalGold || 0) - (f.participantFrames[oppId]?.totalGold || 0)) : null;
    const segs = (arr, who, th) => {
      const out = [];
      let cur = null;
      arr.forEach((v, i) => {
        const st = v > th ? 'ahead' : v < -th ? 'behind' : 'even';
        if (!cur || cur.st !== st) { if (cur) out.push(cur); cur = { st, from: i, to: i, peak: v }; }
        else { cur.to = i; if (Math.abs(v) > Math.abs(cur.peak)) cur.peak = v; }
      });
      if (cur) out.push(cur);
      return out.filter((x) => x.st !== 'even' && x.to - x.from >= 1).map((x) => ({ ...x, who }));
    };
    const fmt = (g) => (Math.abs(g) >= 1000 ? (g / 1000).toFixed(1) + 'k' : Math.round(g));
    const story = [];
    (lane ? segs(lane, 'lane', 250) : []).forEach((x) => story.push({
      good: x.st === 'ahead', t: x.st === 'ahead'
        ? `You led your lane from ${x.from}–${x.to} min (peak +${fmt(x.peak)}g)` : `You were behind your laner from ${x.from}–${x.to} min (worst ${fmt(x.peak)}g)`,
    }));
    if (lane) {
      const lastLead = lane.reduce((acc, v, i) => (v > 250 && lane[i + 1] !== undefined && lane[i + 1] <= 250 ? i + 1 : acc), null);
      if (lastLead && lane[lane.length - 1] < 0) story.push({ good: false, t: `…and lost that lead around minute ${lastLead}` });
    }
    segs(team, 'team', 1000).forEach((x) => story.push({
      good: x.st === 'ahead', team: true, t: x.st === 'ahead' ? `Your team was ahead from ${x.from}–${x.to} min (peak +${fmt(x.peak)}g)` : `Enemy team was ahead from ${x.from}–${x.to} min (up to ${fmt(-x.peak)}g)`,
    }));
    const objectives = [];
    tl.info.frames.forEach((f) => (f.events || []).forEach((e) => {
      if (e.type === 'ELITE_MONSTER_KILL') objectives.push({ min: Math.round(e.timestamp / 60000), us: usIds.includes(e.killerId) || e.killerTeamId === s.me.teamId, what: e.monsterType });
    }));
    return { team, lane, story, objectives };
  };

  // ---------------- demo data (when no API key is configured) ----------------
  LC.demoProfile = function (name = 'Kitty', tag = 'MEOW') {
    const rnd = mulberry(LC.hash(name + tag));
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const roles = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
    const roleMap = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'mid', BOTTOM: 'adc', UTILITY: 'support' };
    const myRole = pick(roles);
    const pool = LC.champions.filter((c) => c.roles.includes(roleMap[myRole]));
    const mains = [pick(pool), pick(pool), pick(pool)];
    const tier = pick(['SILVER', 'GOLD', 'PLATINUM', 'EMERALD']);
    const puuid = 'demo-' + name;
    const matches = [], timelines = {};
    for (let g = 0; g < 10; g++) {
      const win = rnd() < 0.55;
      const dur = Math.round(1500 + rnd() * 900);
      const minutes = dur / 60;
      const id = 'DEMO_' + (1000000 + g);
      const used = new Set();
      const participants = [];
      [100, 200].forEach((teamId) => roles.forEach((r) => {
        const isMe = teamId === 100 && r === myRole;
        const cpool = LC.champions.filter((c) => c.roles.includes(roleMap[r]) && !used.has(c.id));
        const c = isMe ? (rnd() < 0.7 ? mains[0] : pick(mains)) : pick(cpool);
        used.add(c.id);
        const teamWin = teamId === 100 ? win : !win;
        const skill = (isMe ? 1.05 : 1) * (teamWin ? 1.15 : 0.88) * (0.8 + rnd() * 0.4);
        const sup = r === 'UTILITY', jg = r === 'JUNGLE';
        participants.push({
          puuid: isMe ? puuid : 'p' + teamId + r, riotIdGameName: isMe ? name : c.name + ' main', riotIdTagline: 'CAT', teamId, teamPosition: r, win: teamWin,
          championName: c.id, championId: Number(c.key), champLevel: Math.round(13 + skill * 3),
          kills: Math.round((sup ? 1.5 : 5) * skill * (0.5 + rnd())), deaths: Math.round((teamWin ? 3 : 6) * (0.5 + rnd())), assists: Math.round((sup ? 12 : 6) * skill * (0.5 + rnd())),
          totalMinionsKilled: Math.round((sup ? 25 : jg ? 40 : 6.2 * minutes) * skill), neutralMinionsKilled: Math.round(jg ? 4.5 * minutes * skill : 4 * rnd()),
          totalDamageDealtToChampions: Math.round((sup ? 280 : 620) * minutes * skill), goldEarned: Math.round((sup ? 260 : 400) * minutes * skill),
          visionScore: Math.round((sup ? 2.2 : jg ? 1.1 : 0.7) * minutes * (0.8 + rnd() * 0.4)),
          item0: 0, item1: 0, item2: 0, item3: 0, item4: 0, item5: 0, item6: 3340,
        });
      }));
      // give everyone plausible items from their class build
      participants.forEach((p) => {
        const c = LC.byId[p.championName];
        const b = LC.buildFor(c, roleMap[p.teamPosition]);
        const names = [b.boots, ...b.core, ...b.situational].filter(Boolean).slice(0, 4 + Math.floor(rnd() * 3));
        names.forEach((n, i) => { const it = LC.itemByName[n]; if (it) p['item' + i] = Number(it.id); });
      });
      const objs = (a, b) => ({ dragon: { kills: a }, baron: { kills: b }, tower: { kills: Math.round(win ? 6 + rnd() * 4 : 2 + rnd() * 3) } });
      matches.push({
        metadata: { matchId: id },
        info: {
          gameDuration: dur, queueId: rnd() < 0.8 ? 420 : 440, gameEndTimestamp: Date.now() - g * 86400000 * (0.3 + rnd()), participants,
          teams: [{ teamId: 100, win, objectives: objs(win ? 3 : 1, win ? 1 : 0) }, { teamId: 200, win: !win, objectives: objs(win ? 1 : 3, win ? 0 : 1) }],
        },
      });
      // timeline: gold curves with a story (early lead or comeback)
      const frames = [];
      const laneSwing = (rnd() - 0.4) * 2;
      for (let mi = 0; mi <= Math.floor(minutes); mi++) {
        const pf = {};
        participants.forEach((p, i) => {
          const base = 500 + mi * (p.teamPosition === 'UTILITY' ? 260 : 400);
          const mine = p.puuid === puuid;
          const teamBias = (p.teamId === 100 ? 1 : -1) * (win ? 1 : -1) * mi * mi * 2.2;
          const laneBias = mine ? Math.sin(mi / 6) * 900 * laneSwing : 0;
          pf[i + 1] = { totalGold: Math.max(500, Math.round(base + teamBias / 5 + laneBias + (rnd() - 0.5) * 150)) };
        });
        frames.push({ timestamp: mi * 60000, participantFrames: pf, events: mi === 9 || mi === 21 ? [{ type: 'ELITE_MONSTER_KILL', timestamp: mi * 60000, killerId: rnd() < (win ? 0.7 : 0.3) ? 2 : 7, monsterType: 'DRAGON' }] : [] });
      }
      timelines[id] = { info: { participants: participants.map((p, i) => ({ participantId: i + 1, puuid: p.puuid })), frames } };
    }
    return {
      demo: true, account: { puuid, gameName: name, tagLine: tag }, summoner: { summonerLevel: 120 + Math.floor(rnd() * 400), profileIconId: 4800 + Math.floor(rnd() * 100) },
      ranks: [{ queueType: 'RANKED_SOLO_5x5', tier, rank: pick(['I', 'II', 'III', 'IV']), leaguePoints: Math.floor(rnd() * 100), wins: 60 + Math.floor(rnd() * 80), losses: 55 + Math.floor(rnd() * 80) }],
      matches, timelines,
    };
  };
  function mulberry(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
})();
