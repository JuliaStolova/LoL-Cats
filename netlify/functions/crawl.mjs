// Scheduled crawler: every few minutes, reads ranked games of the best players of one rank per region
// and stores compact build records in Netlify Blobs. Needs RIOT_API_KEY.
// Optional env: CRAWL_PLATFORMS (default "euw1,kr,na1"), CRAWL_SEEDS (players per region per run, default 2).
import { getStore } from '@netlify/blobs';
import { crawlOnce } from '../../server/builds-core.mjs';

export default async () => {
  const key = process.env.RIOT_API_KEY;
  if (!key) return;
  const s = getStore({ name: 'lolcats-builds', consistency: 'strong' });
  const res = await crawlOnce({
    key,
    store: { get: (k) => s.get(k, { type: 'json' }), set: (k, v) => s.setJSON(k, v) },
    platforms: (process.env.CRAWL_PLATFORMS || 'euw1,kr,na1').split(',').map((x) => x.trim()).filter(Boolean),
    seedsPerRun: Number(process.env.CRAWL_SEEDS) || 2,
    log: (...a) => console.log('[crawl]', ...a),
  });
  console.log('[crawl] done', JSON.stringify(res));
};
export const config = { schedule: '*/3 * * * *' };
