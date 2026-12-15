/* LoL Cats – live, patch-current recommendations straight from Riot's game client data
 * (mirrored by CommunityDragon, which allows browser requests from any site):
 *   • champion-rune-recommendations.json → Riot's recommended rune pages + summoner spells per champion & role
 *   • game/data/characters/<id>/<id>.bin.json → Riot's in-game recommended item sets
 *   • v1/champions/<key>.json → playstyle ratings (damage, toughness, control, mobility, utility)
 */
(function () {
  const LC = window.LC;
  const CDG = 'https://raw.communitydragon.org/latest';
  const GD = CDG + '/plugins/rcp-be-lol-game-data/global/default';
  LC.cdAsset = (p) => (p ? GD + '/' + p.replace(/^\/lol-game-data\/assets\//i, '').toLowerCase() : null);

  // our role ids ↔ Riot position names
  LC.POS = { top: 'TOP', jungle: 'JUNGLE', mid: 'MIDDLE', adc: 'BOTTOM', support: 'UTILITY' };
  const POS_BACK = { TOP: 'top', JUNGLE: 'jungle', MIDDLE: 'mid', BOTTOM: 'adc', UTILITY: 'support' };
  const ITEM_POS = { top: 'top', jungle: 'jungle', mid: 'middle', adc: 'bottom', support: 'utility' };

  const getJSON = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); });

  let recsP = null;
  /** Loads rune recommendations + rune/spell metadata once. */
  LC.loadRiotRecs = function () {
    if (recsP) return recsP;
    recsP = Promise.all([
      getJSON(GD + '/v1/champion-rune-recommendations.json'), getJSON(GD + '/v1/perks.json'),
      getJSON(GD + '/v1/perkstyles.json'), getJSON(GD + '/v1/summoner-spells.json'),
    ]).then(([recs, perks, styles, spells]) => {
      const R = {
        byChamp: Object.fromEntries(recs.map((r) => [String(r.championId), r])),
        perk: Object.fromEntries(perks.map((p) => [p.id, { ...p, img: LC.cdAsset(p.iconPath), desc: LC.cleanText ? LC.cleanText(p.shortDesc || '') : p.shortDesc }])),
        style: Object.fromEntries(styles.styles.map((s) => [s.id, { ...s, img: LC.cdAsset(s.iconPath) }])),
        spell: Object.fromEntries(spells.map((s) => [s.id, { ...s, img: LC.cdAsset(s.iconPath) }])),
      };
      return (LC.riot = R);
    }).catch((e) => { recsP = null; throw e; });
    return recsP;
  };

  /** Rune pages for a champion: { positions: ['jungle', ...], pages: {jungle: [page,...]}, date } */
  LC.runePagesFor = function (champ) {
    const R = LC.riot;
    const rec = R && R.byChamp[String(champ.key)];
    if (!rec) return null;
    const pages = {};
    let date = null;
    const order = [];
    rec.runeRecommendations.filter((r) => r.mapId === 11).forEach((r) => {
      const role = POS_BACK[r.position];
      if (!role) return;
      if (!pages[role]) { pages[role] = []; order.push({ role, def: r.isDefaultPosition }); }
      const ids = r.perkIds;
      pages[role].push({
        primary: R.style[r.primaryPerkStyleId], secondary: R.style[r.secondaryPerkStyleId],
        keystone: R.perk[ids[0]], minors: ids.slice(1, 4).map((i) => R.perk[i]), sec: ids.slice(4, 6).map((i) => R.perk[i]),
        shards: ids.slice(6).map((i) => R.perk[i]), spells: r.summonerSpellIds.map((i) => R.spell[i]).filter(Boolean),
      });
      date = date || (r.recommendationId || '').split('.')[0];
    });
    order.sort((a, b) => b.def - a.def);
    return { positions: order.map((o) => o.role), pages, date };
  };

  const setCache = {};
  /** Riot's in-game recommended item sets (current-patch items only). */
  LC.loadItemSets = function (champ) {
    const id = champ.id.toLowerCase();
    if (setCache[id]) return setCache[id];
    const toItem = (ref) => {
      const raw = String(ref).split('/').pop();
      return LC.itemById[raw] || LC.itemById[raw.slice(-4)] || null; // removed items are dropped
    };
    setCache[id] = getJSON(`${CDG}/game/data/characters/${id}/${id}.bin.json`).then((bin) => {
      const found = [];
      const walk = (o) => {
        if (Array.isArray(o)) return o.forEach(walk);
        if (o && typeof o === 'object') {
          if (o.__type === 'ItemRecommendationOverride') found.push(o);
          Object.values(o).forEach(walk);
        }
      };
      walk(bin);
      return found
        .filter((o) => (o.mOverrideContexts || []).some((c) => c.mMapID === 11))
        .map((o) => {
          const ctx = o.mOverrideContexts.find((c) => c.mMapID === 11);
          const dedupe = (arr) => arr.filter((x, i) => x && arr.findIndex((y) => y && y.id === x.id) === i);
          return {
            position: ctx.mPosition || null,
            start: (o.StartingItemBundles || []).map((b) => (b.items || []).map(toItem).filter(Boolean)).filter((b) => b.length),
            ranges: (o.mRecItemRanges || []).map((r) => dedupe((r.items || []).map(toItem))).filter((r) => r.length),
          };
        })
        .filter((s) => s.ranges.length);
    }).catch(() => []);
    return setCache[id];
  };
  LC.pickItemSet = (sets, role) => (sets || []).find((s) => s.position === ITEM_POS[role]) || (sets || []).find((s) => !s.position) || (sets || [])[0] || null;

  const playCache = {};
  LC.loadPlaystyle = (champ) => (playCache[champ.key] = playCache[champ.key] || getJSON(`${GD}/v1/champions/${champ.key}.json`).catch(() => null));

  /** label a range of a Riot item set */
  LC.labelRange = function (range, i, all) {
    const boots = range.every((it) => (it.tags || []).includes('Boots'));
    if (boots) return 'Boots';
    const firstNonBoot = all.findIndex((r) => !r.every((it) => (it.tags || []).includes('Boots')));
    if (i === firstNonBoot) return 'First item (pick one)';
    if (i === all.length - 1 && range.length > 4) return 'Situational';
    return 'Next items';
  };

  // links to sites with live win-rate statistics
  LC.slug = (c) => { const s = c.name.toLowerCase().replace(/&.*$/, '').replace(/[^a-z]/g, ''); return s === 'renataglasc' ? 'renata' : s; };
  LC.statLinks = (c, role) => {
    const s = LC.slug(c);
    const lola = { top: 'top', jungle: 'jungle', mid: 'middle', adc: 'bottom', support: 'support' }[role];
    return [
      ['u.gg', `https://u.gg/lol/champions/${s}/build?role=${role}`],
      ['op.gg', `https://op.gg/lol/champions/${s}/build/${role}`],
      ['Lolalytics', `https://lolalytics.com/lol/${s}/build/?lane=${lola}`],
      ['DPM.lol', `https://dpm.lol/champions/${s}/build`],
    ];
  };
})();
