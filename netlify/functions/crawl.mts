/**
 * Scheduled Netlify Function: runs the build-stats crawler every 3 minutes.
 * Needs the RIOT_API_KEY environment variable. Optional:
 *   CRAWL_PLATFORMS  regions to read (default "euw1,kr,na1")
 *   CRAWL_SEEDS      seed players per region per run (default 2)
 * See docs/crawler.md.
 */
import type { Config } from '@netlify/functions';
import { crawlOnce } from '../../src/server/stats/crawler';
import { getStatsStore } from '../../src/server/stats/store';

async function crawl() {
  const store = getStatsStore({ strong: true });
  const beat: Record<string, unknown> = { at: Date.now(), ok: false };
  try {
    const key = process.env.RIOT_API_KEY;
    if (!key) throw new Error('RIOT_API_KEY is not available to functions');
    const res = await crawlOnce({
      key,
      store,
      platforms: (process.env.CRAWL_PLATFORMS || 'euw1,kr,na1')
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      seedsPerRun: Number(process.env.CRAWL_SEEDS) || 2,
      log: (...a) => console.log('[crawl]', ...a),
    });
    Object.assign(beat, { ok: true, res });
  } catch (e) {
    beat.error = String((e instanceof Error && e.stack) || e).slice(0, 500);
    console.error('[crawl] failed', e);
  }
  await store.set('heartbeat', beat).catch(() => {});
}

export default crawl;

export const config: Config = { schedule: '*/3 * * * *' };
