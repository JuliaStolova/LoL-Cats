/**
 * Where the crawler keeps its running totals.
 *
 * In production this is Netlify Blobs (a free key/value store that comes with every Netlify site).
 * Locally — or on a host without Blobs — it falls back to an in-memory store, so `npm run dev`
 * works without any setup (the data is simply lost on restart).
 */
import { getStore } from '@netlify/blobs';

export interface StatsStore {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  /** "netlify-blobs" or "memory" — shown by /api/builds?op=status. */
  kind: string;
}

const STORE_NAME = 'lolcats-builds';

export function memoryStore(): StatsStore {
  const data = new Map<string, string>();
  return {
    kind: 'memory',
    async get<T>(key: string) {
      const v = data.get(key);
      return v == null ? null : (JSON.parse(v) as T);
    },
    async set(key, value) {
      data.set(key, JSON.stringify(value));
    },
  };
}

let fallback: StatsStore | null = null;

/** The stats store for this environment. */
export function getStatsStore({ strong = false } = {}): StatsStore {
  try {
    const s = getStore({ name: STORE_NAME, consistency: strong ? 'strong' : 'eventual' });
    return {
      kind: 'netlify-blobs',
      get: async <T>(key: string) => ((await s.get(key, { type: 'json' })) as T | null) ?? null,
      set: async (key, value) => {
        await s.setJSON(key, value);
      },
    };
  } catch {
    // Not running on Netlify (no Blobs context): use memory so local development still works.
    fallback ??= memoryStore();
    return fallback;
  }
}
