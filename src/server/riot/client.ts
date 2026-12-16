/**
 * Calls the Riot API with the secret key from the RIOT_API_KEY environment variable.
 * Server-only: the key must never reach the browser.
 */

export class RiotError extends Error {
  constructor(
    public status: number,
    path: string,
    public retryAfter: string | null = null,
  ) {
    super(`Riot API ${status} on ${path.split('?')[0]}`);
  }
}

export type RiotFetch = <T>(host: string, path: string) => Promise<T>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * A Riot API caller with a simple per-host pacer (requests per second) and a retry on 429.
 * The proxy uses `retries: 0` (the browser retries itself); the crawler uses the defaults.
 *
 * Development API keys allow 20 requests/second and 100 per 2 minutes, so the crawler
 * keeps well below that. https://developer.riotgames.com/docs/portal#web-apis_rate-limiting
 */
export function riotClient(key: string, { perSecond = 12, retries = 2 } = {}): RiotFetch {
  const last: Record<string, number> = {};
  return async function riot<T>(host: string, path: string): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const now = Date.now();
      const wait = Math.max(0, (last[host] ?? 0) + 1000 / perSecond - now);
      last[host] = now + wait;
      if (wait) await sleep(wait);

      const res = await fetch(`https://${host}.api.riotgames.com${path}`, {
        headers: { 'X-Riot-Token': key },
        cache: 'no-store',
      });
      if (res.ok) return (await res.json()) as T;
      if (res.status === 429 && attempt < retries) {
        await sleep(Math.min(10, Number(res.headers.get('retry-after')) || 3) * 1000);
        continue;
      }
      throw new RiotError(res.status, path, res.headers.get('retry-after'));
    }
  };
}

/** The API key, or null when it isn't configured. */
export const riotKey = () => process.env.RIOT_API_KEY || null;
