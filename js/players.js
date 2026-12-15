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
      e.status = r.status; e.retryAfter = body?.retryAfter;
      throw e;
    }
    return body;
  };

  // ---------------- rank benchmarks: rough average player per role, [Iron, Challenger], interpolated by tier ----------------
  const lerp = (a, b, t) => a + (b - a) * t;
  const BENCH = {
    TOP:     { cs: [4.8, 8.0], cs10: [48, 84], gpm: [340, 450], dmg: [460, 820], share: [0.22, 0.24], kp: [0.40, 0.50], kda: [1.9, 3.3], deaths: [6.2, 4.6], vis: [0.42, 0.95], cw: [0.4, 1.4] },
    JUNGLE:  { cs: [4.4, 6.8], cs10: [40, 62], gpm: [320, 430], dmg: [360, 620], share: [0.17, 0.18], kp: [0.54, 0.64], kda: [2.2, 3.8], deaths: [6.0, 4.4], vis: [0.65, 1.45], cw: [0.9, 2.6] },
    MIDDLE:  { cs: [5.0, 8.6], cs10: [50, 88], gpm: [350, 465], dmg: [520, 930], share: [0.25, 0.27], kp: [0.50, 0.60], kda: [2.0, 3.6], deaths: [6.0, 4.3], vis: [0.45, 1.05], cw: [0.5, 1.5] },
    BOTTOM:  { cs: [5.2, 9.0], cs10: [50, 90], gpm: [360, 485], dmg: [520, 960], share: [0.25, 0.28], kp: [0.50, 0.60], kda: [2.1, 3.8], deaths: [6.2, 4.5], vis: [0.45, 1.00], cw: [0.4, 1.3] },
    UTILITY: { cs: [0.9, 1.4], cs10: [5, 10], gpm: [225, 310], dmg: [240, 440], share: [0.10, 0.11], kp: [0.55, 0.66], kda: [2.4, 4.2], deaths: [6.4, 4.8], vis: [1.5, 3.1], cw: [2.0, 4.6] },
  };
  LC.benchmark = (tier, role) => {
    const i = Math.max(0, TIERS.indexOf(tier || 'GOLD'));
    const t = i / (TIERS.length - 1);
    const B = BENCH[role] || BENCH.MIDDLE;
    return Object.fromEntries(Object.entries(B).map(([k, [a, b]]) => [k, lerp(a, b, t)]));
  };
  LC.ROLE_NAME = { TOP: 'Top', JUNGLE: 'Jungle', MIDDLE: 'Mid', BOTTOM: 'Bot', UTILITY: 'Support' };
  const pct = (v) => Math.round(v * 100) + '%';
  /** What we compare against the average player of the same rank & role. lower = lower is better. */
  LC.METRICS = [
    { k: 'csm', bk: 'cs', label: 'CS per minute', fmt: (v) => v.toFixed(1) },
    { k: 'cs10', bk: 'cs10', label: 'CS at 10 minutes', fmt: (v) => Math.round(v) },
    { k: 'gpm', bk: 'gpm', label: 'Gold per minute', fmt: (v) => Math.round(v) },
    { k: 'dmgm', bk: 'dmg', label: 'Damage per minute', fmt: (v) => Math.round(v) },
    { k: 'share', bk: 'share', label: 'Share of team damage', fmt: pct },
    { k: 'kp', bk: 'kp', label: 'Kill participation', fmt: pct },
    { k: 'kda', bk: 'kda', label: 'KDA', fmt: (v) => v.toFixed(2) },
    { k: 'deaths', bk: 'deaths', label: 'Deaths per game', fmt: (v) => v.toFixed(1), lower: true },
    { k: 'vism', bk: 'vis', label: 'Vision score per minute', fmt: (v) => v.toFixed(2) },
    { k: 'cw', bk: 'cw', label: 'Control wards per game', fmt: (v) => v.toFixed(1) },
  ];
  LC.tierLabel = (r) => (r ? r.tier[0] + r.tier.slice(1).toLowerCase() + (['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(r.tier) ? '' : ' ' + r.rank) : 'Gold');
  LC.SR_QUEUES = new Set([400, 420, 430, 440, 490, 700]);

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
    return Math.max(0, Math.min(100, (avg * 5.2 + (p.win ? 0.6 : 0)) * 10));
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
    const teamScore = Math.max(0, Math.min(100, T.reduce((s, p) => s + p.score, 0) / T.length * 0.75 + obj * 25));
    const enemyScore = Math.max(0, Math.min(100, E.reduce((s, p) => s + p.score, 0) / E.length * 0.75 + (1 - obj) * 25));
    // MVP = best score on the winning team, ACE = best score on the losing team
    const top = (arr) => arr.reduce((a, b) => (b.score > a.score ? b : a), arr[0]);
    if (info.gameDuration >= 300) { const W = me.win ? T : E, L = me.win ? E : T; top(W).mvp = true; top(L).ace = true; }
    const cs = me.totalMinionsKilled + me.neutralMinionsKilled;
    const meS = T.find((p) => p.puuid === me.puuid);
    return {
      id: m.metadata.matchId, raw: m, me: meS, team: T, enemy: E, opp, win: me.win, champ: LC.byId[me.championName] || LC.champions.find((c) => c.key === String(me.championId)),
      k: me.kills, d: me.deaths, a: me.assists, kda: (me.kills + me.assists) / Math.max(1, me.deaths), cs, csm: cs / minutes, dmg: me.totalDamageDealtToChampions,
      dmgm: me.totalDamageDealtToChampions / minutes, vism: me.visionScore / minutes, gold: me.goldEarned, minutes, role: me.teamPosition,
      items: [me.item0, me.item1, me.item2, me.item3, me.item4, me.item5, me.item6], queue: LC.QUEUES[info.queueId] || 'Game', queueId: info.queueId,
      when: info.gameEndTimestamp || info.gameCreation, score: meS.score, teamScore, enemyScore, bench, remake: info.gameDuration < 300,
      objectives: { us: teamObj, them: enemyObj }, sr: LC.SR_QUEUES.has(info.queueId), ch: me.challenges || {},
      v: matchValues(me, team, minutes), level: me.champLevel, badges: matchBadges(me, meS, T, E, me.win),
    };
  };

  function matchValues(p, team, minutes) {
    const c = p.challenges || {};
    const teamDmg = team.reduce((a, x) => a + x.totalDamageDealtToChampions, 0);
    const teamKills = team.reduce((a, x) => a + x.kills, 0);
    const cs10 = c.laneMinionsFirst10Minutes != null ? c.laneMinionsFirst10Minutes + (c.jungleCsBefore10Minutes || 0) : undefined;
    return {
      csm: (p.totalMinionsKilled + p.neutralMinionsKilled) / minutes, cs10, gpm: p.goldEarned / minutes, dmgm: p.totalDamageDealtToChampions / minutes,
      share: c.teamDamagePercentage ?? p.totalDamageDealtToChampions / Math.max(1, teamDmg),
      kp: c.killParticipation ?? (p.kills + p.assists) / Math.max(1, teamKills),
      kda: (p.kills + p.assists) / Math.max(1, p.deaths), deaths: p.deaths, vism: p.visionScore / minutes,
      cw: c.controlWardsPlaced ?? p.detectorWardsPlaced,
    };
  }
  const MULTI = ['', '', 'Double kill', 'Triple kill', 'Quadra kill', 'Penta kill'];
  function matchBadges(p, meS, T, E, win) {
    const c = p.challenges || {}, out = [];
    if (meS?.mvp) out.push({ icon: 'trophy', label: 'MVP', tone: 'good' });
    else if (meS?.ace) out.push({ icon: 'medal', label: 'ACE', tone: 'good' });
    if (p.largestMultiKill >= 2) out.push({ icon: 'burst', label: MULTI[Math.min(5, p.largestMultiKill)], tone: p.largestMultiKill >= 4 ? 'good' : 'violet' });
    if (p.firstBloodKill) out.push({ icon: 'kill', label: 'First blood', tone: 'violet' });
    if (c.soloKills >= 2) out.push({ icon: 'swords', label: c.soloKills + ' solo kills', tone: 'violet' });
    if (c.epicMonsterSteals > 0) out.push({ icon: 'hand', label: 'Stole an objective', tone: 'good' });
    if (c.turretPlatesTaken >= 3) out.push({ icon: 'tower', label: c.turretPlatesTaken + ' turret plates', tone: 'violet' });
    if (c.laningPhaseGoldExpAdvantage >= 1) out.push({ icon: 'trendUp', label: 'Won lane', tone: 'good' });
    if (p.deaths >= 10) out.push({ icon: 'skull', label: p.deaths + ' deaths', tone: 'bad' });
    return out;
  }

  /** League-of-Graphs-style playstyle tags from the recent Summoner's Rift games. */
  LC.playstyleTags = function (sums, tier) {
    const sr = sums.filter((s) => s.sr && !s.remake);
    if (sr.length < 3) return { tags: [], n: sr.length };
    const roleCount = {};
    sr.forEach((s) => (roleCount[s.role] = (roleCount[s.role] || 0) + 1));
    const role = Object.entries(roleCount).sort((a, b) => b[1] - a[1])[0][0];
    const B = LC.benchmark(tier, role);
    const A = (f) => { const v = sr.map(f).filter((x) => x != null && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const C = (k) => A((s) => s.ch[k]);
    const V = (k) => A((s) => s.v[k]);
    const tags = [];
    const add = (icon, label, tone, why) => tags.push({ icon, label, tone, why });
    const f1 = (v) => (v == null ? '?' : v.toFixed(1));
    const early = C('takedownsFirstXMinutes');
    if (role === 'JUNGLE') {
      if (early != null && early >= 3) add('flame', 'Aggressive jungler', 'violet', `${f1(early)} kills/assists before 10 min on average. Lots of early ganks.`);
      else if (early != null && early <= 1.3) add('wheat', 'Passive jungler', 'violet', `Only ${f1(early)} kills/assists before 10 min. Prefers farming camps to ganking.`);
      const inv = C('enemyJungleMonsterKills');
      if (inv != null && inv >= 6) add('compass', 'Invader', 'violet', `Takes ${f1(inv)} enemy jungle camps per game.`);
      const obj = A((s) => (s.ch.dragonTakedowns || 0) + (s.ch.baronTakedowns || 0) + (s.ch.riftHeraldTakedowns || 0));
      if (obj != null && obj >= 2.5) add('dragon', 'Objective hunter', 'good', `In on ${f1(obj)} dragons, heralds and barons per game.`);
      const crab = C('initialCrabCount');
      if (crab != null && crab >= 0.8) add('target', 'Scuttle controller', 'good', 'Usually takes the first Scuttle Crab.');
    } else if (role !== 'UTILITY') {
      const solo = C('soloKills'), lead = C('maxCsAdvantageOnLaneOpponent'), won = C('laningPhaseGoldExpAdvantage');
      if ((solo != null && solo >= 1) || (won != null && won >= 0.6)) add('flame', 'Aggressive laner', 'violet', `${f1(solo)} solo kills per game${won != null ? `, wins lane in ${Math.round(won * 100)}% of games` : ''}.`);
      else if (solo != null && solo < 0.3 && (early ?? 0) < 1.2) add('snail', 'Passive laner', 'violet', 'Few solo kills and little early action. Plays safe in lane.');
      const roam = C('killsOnOtherLanesEarlyJungleAsLaner');
      if (roam != null && roam >= 0.7) add('compass', 'Roamer', 'good', `${f1(roam)} early kills in other lanes per game.`);
      const plates = C('turretPlatesTaken');
      if (plates != null && plates >= 2) add('tower', 'Plate collector', 'good', `Takes ${f1(plates)} turret plates per game.`);
      const csm = V('csm');
      if (csm >= B.cs * 1.08) add('wheat', 'Farmer', 'good', `${csm.toFixed(1)} CS/min, above the ${B.cs.toFixed(1)} average.`);
      else if (csm < B.cs * 0.85) add('wheat', 'Forgets to farm', 'bad', `${csm.toFixed(1)} CS/min vs a ${B.cs.toFixed(1)} average.`);
      if (lead != null && lead >= 25) add('trendUp', 'Lane dominator', 'good', `Gets up to ${Math.round(lead)} CS ahead of the lane opponent.`);
    } else {
      const heal = C('effectiveHealAndShielding');
      if (heal != null && heal >= 4000) add('heart', 'Guardian angel', 'good', `${Math.round(heal)} healing and shielding on allies per game.`);
      const cc = C('enemyChampionImmobilizations');
      if (cc != null && cc >= 15) add('swirl', 'Playmaker', 'good', `Lands ${Math.round(cc)} crowd-control effects per game.`);
      const roam = C('killsOnOtherLanesEarlyJungleAsLaner');
      if (roam != null && roam >= 0.7) add('compass', 'Roaming support', 'good', `${f1(roam)} early kills outside bot lane per game.`);
    }
    const vis = V('vism');
    if (vis >= B.vis * 1.2) add('eye', 'Vision master', 'good', `${vis.toFixed(2)} vision/min vs a ${B.vis.toFixed(2)} average.`);
    else if (vis < B.vis * 0.65) add('eye', 'Plays in the dark', 'bad', `${vis.toFixed(2)} vision/min vs a ${B.vis.toFixed(2)} average.`);
    const kp = V('kp');
    if (kp >= B.kp + 0.08) add('users', 'Teamfighter', 'good', `${Math.round(kp * 100)}% kill participation.`);
    else if (kp <= B.kp - 0.1) add('ghost', 'Lone wolf', 'violet', `Only ${Math.round(kp * 100)}% kill participation.`);
    const share = V('share');
    if (role !== 'UTILITY' && share >= B.share * 1.2) add('burst', 'Carry', 'good', `Deals ${Math.round(share * 100)}% of the team's damage.`);
    else if (role !== 'UTILITY' && share <= B.share * 0.72) add('burst', 'Low damage', 'bad', `Only ${Math.round(share * 100)}% of the team's damage.`);
    const tank = C('damageTakenOnTeamPercentage');
    if (tank != null && tank >= 0.27) add('shield', 'Frontliner', 'violet', `Takes ${Math.round(tank * 100)}% of the team's damage.`);
    const bld = A((s) => s.me.damageDealtToBuildings);
    if (role !== 'UTILITY' && bld != null && bld >= 6500) add('tower', 'Splitpusher', 'violet', `${Math.round(bld)} damage to buildings per game.`);
    const d = V('deaths');
    if (d <= B.deaths * 0.75) add('shield', 'Survivor', 'good', `${d.toFixed(1)} deaths per game vs a ${B.deaths.toFixed(1)} average.`);
    else if (d >= B.deaths * 1.3) add('skull', 'Feeder', 'bad', `${d.toFixed(1)} deaths per game vs a ${B.deaths.toFixed(1)} average.`);
    const fb = A((s) => (s.me.firstBloodKill || s.me.firstBloodAssist ? 1 : 0));
    if (fb >= 0.35) add('kill', 'First blood hunter', 'violet', `Involved in first blood in ${Math.round(fb * 100)}% of games.`);
    const wr = (arr) => (arr.length ? arr.filter((s) => s.win).length / arr.length : null);
    const short = sr.filter((s) => s.minutes < 25), long = sr.filter((s) => s.minutes >= 30);
    if (short.length >= 2 && long.length >= 2) {
      const a = wr(short), b = wr(long);
      if (a - b >= 0.3) add('sprout', 'Early game player', 'violet', `Wins ${Math.round(a * 100)}% of short games but ${Math.round(b * 100)}% of long ones.`);
      else if (b - a >= 0.3) add('crown', 'Late game player', 'violet', `Wins ${Math.round(b * 100)}% of long games but ${Math.round(a * 100)}% of short ones.`);
    }
    const sc = sr.map((s) => s.score), mean = sc.reduce((a, b) => a + b, 0) / sc.length;
    const sd = Math.sqrt(sc.reduce((a, b) => a + (b - mean) ** 2, 0) / sc.length);
    if (sr.length >= 5 && sd <= 9) add('scale', 'Consistent', 'good', 'Plays at the same level game after game.');
    else if (sr.length >= 5 && sd >= 20) add('dice', 'Coin flip', 'violet', 'Some games great, some games... not.');
    const last = sums.filter((s) => !s.remake).slice(0, 3);
    if (last.length === 3 && last.every((s) => s.win)) add('flame', 'On a win streak', 'good', 'Won the last 3 games.');
    else if (last.length === 3 && last.every((s) => !s.win)) add('catSad', 'Tilt alert', 'bad', 'Lost the last 3 games.');
    return { tags, n: sr.length, role };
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
    const fmt = (g) => (Math.abs(g) >= 1000 ? (Math.abs(g) / 1000).toFixed(1) + 'k' : Math.abs(Math.round(g))) + ' gold';
    const story = [];
    let lostLead = null, lostLeadPeak = null;
    (lane ? segs(lane, 'lane', 250) : []).forEach((x) => story.push({
      good: x.st === 'ahead', t: x.st === 'ahead'
        ? `You led your lane from ${x.from}–${x.to} min (peak +${fmt(x.peak)})` : `You were behind your laner from ${x.from}–${x.to} min (down to −${fmt(x.peak)})`,
    }));
    if (lane) {
      const lastLead = lane.reduce((acc, v, i) => (v > 250 && lane[i + 1] !== undefined && lane[i + 1] <= 250 ? i + 1 : acc), null);
      if (lastLead && lane[lane.length - 1] < 0) story.push({ good: false, t: `…and lost that lead around minute ${lastLead}` });
      if (lastLead && lane[lane.length - 1] < 0) { lostLead = lastLead; lostLeadPeak = Math.round(Math.max(...lane.slice(0, lastLead)) / 10) * 10; }
    }
    segs(team, 'team', 1000).forEach((x) => story.push({
      good: x.st === 'ahead', team: true, t: x.st === 'ahead' ? `Your team was ahead from ${x.from}–${x.to} min (peak +${fmt(x.peak)})` : `Enemy team was ahead from ${x.from}–${x.to} min (up to ${fmt(x.peak)})`,
    }));
    const objectives = [];
    tl.info.frames.forEach((f) => (f.events || []).forEach((e) => {
      if (e.type === 'ELITE_MONSTER_KILL') objectives.push({ min: Math.round(e.timestamp / 60000), us: e.killerTeamId ? e.killerTeamId === s.me.teamId : usIds.includes(e.killerId), what: e.monsterType, sub: e.monsterSubType });
    }));
    return { team, lane, story, objectives, lostLead, lostLeadPeak, raw: tl };
  };

  // ---------------- mistakes & good habits ----------------
  const mmss = (ms) => { const t = Math.round(ms / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const OBJ_NAME = { DRAGON: 'a dragon', BARON_NASHOR: 'Baron', RIFTHERALD: 'Rift Herald', HORDE: 'Voidgrubs', ATAKHAN: 'Atakhan', ELDER_DRAGON: 'Elder Dragon' };
  /** Things to work on (and things that went well) for one game. tl = slim timeline (optional). */
  LC.findMistakes = function (s, tl, analysis) {
    const bad = [], good = [];
    if (!s.sr || s.remake) return { bad, good };
    const me = s.me, b = s.bench, min = s.minutes, role = s.role, v = s.v;
    const add = (arr, icon, title, detail) => arr.push({ icon, title, detail });
    if (tl) {
      const pidOf = (puuid) => tl.info.participants.find((x) => x.puuid === puuid)?.participantId;
      const meId = pidOf(me.puuid);
      const myTeam = me.teamId;
      const events = tl.info.frames.flatMap((f) => f.events || []);
      const deaths = events.filter((e) => e.type === 'CHAMPION_KILL' && e.victimId === meId);
      const early = deaths.filter((e) => e.timestamp < 14 * 60000);
      if (early.length >= (role === 'UTILITY' ? 3 : 2)) add(bad, 'skull', `Died ${early.length} times before 14 minutes`, `At ${early.map((e) => mmss(e.timestamp)).join(', ')}. Early deaths hand your lane opponent gold and tower plates. Track the enemy jungler and back off when your lane can't follow.`);
      // deaths that gave away an objective
      const enemyObj = events.filter((e) => (e.type === 'ELITE_MONSTER_KILL' && e.killerTeamId && e.killerTeamId !== myTeam) || (e.type === 'BUILDING_KILL' && e.teamId === myTeam));
      const costly = deaths.map((d) => ({ d, o: enemyObj.find((o) => o.timestamp > d.timestamp && o.timestamp - d.timestamp <= 60000) })).filter((x) => x.o);
      if (costly.length) add(bad, 'baron', `${costly.length} death${costly.length > 1 ? 's' : ''} right before the enemy took an objective`,
        costly.slice(0, 3).map(({ d, o }) => `died at ${mmss(d.timestamp)}, enemy took ${o.type === 'BUILDING_KILL' ? (o.buildingType === 'INHIBITOR_BUILDING' ? 'an inhibitor' : 'a tower') : OBJ_NAME[o.monsterType] || 'an objective'} at ${mmss(o.timestamp)}`).join('; ') + '. Stay alive and grouped when an objective is about to spawn.');
      // died with a lot of unspent gold
      const rich = deaths.map((d) => ({ d, g: tl.info.frames[Math.floor(d.timestamp / 60000)]?.participantFrames?.[meId]?.currentGold })).filter((x) => x.g >= 1300);
      if (rich.length) add(bad, 'gold', `Died holding unspent gold ${rich.length > 1 ? rich.length + ' times' : ''}`.trim(), rich.slice(0, 3).map((x) => `${mmss(x.d.timestamp)} with about ${Math.round(x.g / 100) * 100} gold`).join(', ') + '. Recall and buy before you fight: that gold would have been an item component.');
      // overextending: deaths on the enemy half of the map before 20 minutes
      const far = deaths.filter((e) => e.timestamp < 20 * 60000 && e.position && (myTeam === 100 ? e.position.x + e.position.y > 16300 : e.position.x + e.position.y < 13300));
      if (far.length >= 2) add(bad, 'compass', `Died ${far.length} times on the enemy side of the map before 20 minutes`, role === 'JUNGLE' ? 'Invading is great when you know where the enemy jungler is. Without vision it usually ends badly.' : 'That usually means overextending without vision. Push when you know where the enemy jungler is, or ward first.');
      if (!deaths.length && min >= 20) add(good, 'shield', 'Never died', `A full ${Math.round(min)}-minute game without a single death.`);
    }
    if (analysis?.lostLead) add(bad, 'trendDown', `Lost your lane lead around minute ${analysis.lostLead}`, `You were ahead of your lane opponent by up to ${analysis.lostLeadPeak} gold, then fell behind. After getting a lead, play safer, take towers and plates, and don't give shutdown gold.`);
    if (role !== 'UTILITY' && v.csm < b.cs * 0.82 && min >= 15) {
      const missed = Math.round((b.cs - v.csm) * min);
      add(bad, 'wheat', `Low farm: ${v.csm.toFixed(1)} CS/min`, `The average player at your rank gets ${b.cs.toFixed(1)}. That's about ${missed} minions (${Math.round(missed * 21 / 100) * 100} gold) behind. Catch side waves between objectives.`);
    } else if (role !== 'UTILITY' && v.csm >= b.cs * 1.12) add(good, 'wheat', `Great farm: ${v.csm.toFixed(1)} CS/min`, `Above the ${b.cs.toFixed(1)} average for your rank.`);
    if (v.vism < b.vis * 0.7 && min >= 15) add(bad, 'eye', `Low vision score (${v.vism.toFixed(2)}/min)`, `The average at your rank is ${b.vis.toFixed(2)}. Use your trinket on cooldown and ward before objectives.`);
    else if (v.vism >= b.vis * 1.25) add(good, 'eye', 'Great vision', `${v.vism.toFixed(2)} vision score per minute, above the ${b.vis.toFixed(2)} average.`);
    if ((v.cw || 0) === 0 && min >= 20) add(bad, 'eye', 'No Control Wards', 'Not a single Control Ward in a 20+ minute game. One Control Ward per recall makes objectives much safer.');
    if (role === 'UTILITY' && me.item6 === 3340 && min >= 15) add(bad, 'search', 'Kept the yellow trinket as a support', 'Supports usually swap to Oracle Lens after the first item to clear enemy vision.');
    if (!s.win && (me.goldEarned - me.goldSpent) >= 1500) add(bad, 'coin', `Ended the game with ${me.goldEarned - me.goldSpent} unspent gold`, 'Spend your gold before the last fights. Even a component or Elixir helps.');
    if (v.kp < b.kp - 0.15 && min >= 15) add(bad, 'users', `Low kill participation (${Math.round(v.kp * 100)}%)`, `The average at your rank and role is ${Math.round(b.kp * 100)}%. Your team was fighting without you. Move with them for objectives.`);
    else if (v.kp >= b.kp + 0.12) add(good, 'users', `In on ${Math.round(v.kp * 100)}% of your team's kills`, 'Always where the action is.');
    if (v.deaths >= Math.max(7, b.deaths * 1.6)) add(bad, 'skull', `${v.deaths} deaths`, `About ${b.deaths.toFixed(0)} is normal at your rank. Each death gives the enemy gold and map time.`);
    if ((role === 'MIDDLE' || role === 'BOTTOM') && v.share < b.share * 0.7 && min >= 15) add(bad, 'burst', `Only ${Math.round(v.share * 100)}% of your team's damage`, `As a ${LC.ROLE_NAME[role]} carry you'd normally deal about ${Math.round(b.share * 100)}%. Stay in fights longer from a safe position.`);
    else if (v.share >= b.share * 1.3 && role !== 'UTILITY') add(good, 'burst', `${Math.round(v.share * 100)}% of your team's damage`, 'You carried the damage.');
    if (me.challenges?.epicMonsterSteals) add(good, 'hand', 'Stole an epic monster', 'Big smite energy.');
    return { bad, good };
  };

  // ---------------- demo data (when no API key is configured) ----------------
  LC.demoProfile = function (name = 'Kitty', tag = 'MEOW', count = 10) {
    const rnd = mulberry(LC.hash(name + tag));
    const pick = (a) => a[Math.floor(rnd() * a.length)];
    const roles = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
    const roleMap = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'mid', BOTTOM: 'adc', UTILITY: 'support' };
    const myRole = pick(roles);
    const style = 0.6 + rnd() * 1.2;
    const pool = LC.champions.filter((c) => c.roles.includes(roleMap[myRole]));
    const mains = [pick(pool), pick(pool), pick(pool)];
    const tier = pick(['SILVER', 'GOLD', 'PLATINUM', 'EMERALD']);
    const puuid = 'demo-' + name;
    const matches = [], timelines = {};
    for (let g = 0; g < count; g++) {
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
      participants.forEach((p) => {
        const jg = p.teamPosition === 'JUNGLE', sup = p.teamPosition === 'UTILITY', isMe = p.puuid === puuid;
        const flavour = isMe ? style : 1;
        p.largestMultiKill = p.kills >= 6 && rnd() < 0.4 ? 2 + Math.floor(rnd() * 2) : p.kills ? 1 : 0;
        p.firstBloodKill = false; p.firstBloodAssist = rnd() < 0.15;
        p.damageDealtToBuildings = Math.round((sup ? 800 : 2500 + rnd() * 5000) * (p.win ? 1.3 : 0.8));
        p.detectorWardsPlaced = Math.round((sup ? 3 : jg ? 2 : 1) * (0.5 + rnd()));
        p.challenges = {
          takedownsFirstXMinutes: Math.round((jg ? 2.2 : 1) * flavour * (0.4 + rnd() * 1.2)), soloKills: sup || jg ? 0 : Math.round(0.8 * flavour * rnd() * 2),
          laneMinionsFirst10Minutes: sup ? 6 : jg ? 4 : Math.round(55 + rnd() * 25), jungleCsBefore10Minutes: jg ? Math.round(42 + rnd() * 16) : 0,
          enemyJungleMonsterKills: jg ? Math.round(rnd() * 6 * flavour) : 0, initialCrabCount: jg && rnd() < 0.6 ? 1 : 0,
          dragonTakedowns: Math.round(rnd() * 3), baronTakedowns: rnd() < 0.3 ? 1 : 0, riftHeraldTakedowns: rnd() < 0.4 ? 1 : 0,
          turretPlatesTaken: sup || jg ? 0 : Math.floor(rnd() * 4), laningPhaseGoldExpAdvantage: rnd() < 0.45 * flavour ? 1 : 0,
          maxCsAdvantageOnLaneOpponent: Math.round(rnd() * 30), killsOnOtherLanesEarlyJungleAsLaner: rnd() < 0.3 ? 1 : 0,
          effectiveHealAndShielding: sup ? Math.round(2000 + rnd() * 5000) : 0, enemyChampionImmobilizations: Math.round((sup ? 14 : 6) * (0.5 + rnd())),
          damageTakenOnTeamPercentage: 0.1 + rnd() * 0.25, controlWardsPlaced: p.detectorWardsPlaced, epicMonsterSteals: rnd() < 0.05 ? 1 : 0,
        };
      });
      participants.find((p) => p.teamId === (win ? 100 : 200) && p.kills > 0).firstBloodKill = true;
      const objs = (a, b, w) => ({ dragon: { kills: a }, baron: { kills: b }, horde: { kills: w ? 2 + Math.floor(rnd() * 2) : Math.floor(rnd() * 2) }, riftHerald: { kills: w && rnd() < 0.6 ? 1 : 0 }, inhibitor: { kills: w ? 1 + Math.floor(rnd() * 2) : 0 }, tower: { kills: Math.round(w ? 7 + rnd() * 4 : 2 + rnd() * 3) } });
      matches.push({
        metadata: { matchId: id },
        info: {
          gameDuration: dur, queueId: rnd() < 0.8 ? 420 : 440, gameEndTimestamp: Date.now() - g * 86400000 * (0.3 + rnd()), participants,
          teams: [{ teamId: 100, win, objectives: objs(win ? 3 : 1, win ? 1 : 0, win) }, { teamId: 200, win: !win, objectives: objs(win ? 1 : 3, win ? 0 : 1, !win) }],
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
        frames.push({ timestamp: mi * 60000, participantFrames: pf, events: [6, 12, 18, 24].includes(mi) ? [((t) => ({ type: 'ELITE_MONSTER_KILL', timestamp: mi * 60000, killerTeamId: t, killerId: t === 100 ? 2 : 7, monsterType: 'DRAGON', monsterSubType: pick(['FIRE_DRAGON', 'WATER_DRAGON', 'EARTH_DRAGON', 'AIR_DRAGON', 'HEXTECH_DRAGON', 'CHEMTECH_DRAGON']) }))(rnd() < (win ? 0.7 : 0.3) ? 100 : 200)] : [] });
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
