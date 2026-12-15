// Scheduled crawler: every few minutes, reads new ranked games of the best players of one rank group per region,
// counts all 10 players of each game and adds them to running per-patch totals in Netlify Blobs. Needs RIOT_API_KEY.
// Optional env: CRAWL_PLATFORMS (default "euw1,kr,na1"), CRAWL_SEEDS (players per region per run, default 2).
import { getStore } from '@netlify/blobs';
import { crawlOnce } from '../../server/builds-core.mjs';

export default async () => {
  const s = getStore({ name: 'lolcats-builds', consistency: 'strong' });
  const store = { get: (k) => s.get(k, { type: 'json' }), set: (k, v) => s.setJSON(k, v) };
  const beat = { at: Date.now(), ok: false };
  try {
    const key = process.env.RIOT_API_KEY;
    if (!key) throw new Error('RIOT_API_KEY is not available to functions');
    const res = await crawlOnce({
      key, store,
      platforms: (process.env.CRAWL_PLATFORMS || 'euw1,kr,na1').split(',').map((x) => x.trim()).filter(Boolean),
      seedsPerRun: Number(process.env.CRAWL_SEEDS) || 2,
      log: (...a) => console.log('[crawl]', ...a),
    });
    Object.assign(beat, { ok: true, res });
  } catch (e) {
    beat.error = String(e && e.stack || e).slice(0, 500);
    console.error('[crawl] failed', e);
  }
  await store.set('heartbeat', beat).catch(() => {});
};
export const config = { schedule: '*/3 * * * *' };
