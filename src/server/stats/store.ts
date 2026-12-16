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
/** A Blobs read that takes longer than this is treated as an error (normal reads take ~20 ms). */
const READ_TIMEOUT_MS = 8000;

/** Rejects if `p` hasn't settled after `ms` milliseconds. */
function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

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
      get: async <T>(key: string) => {
        // Inside Netlify's Next.js runtime, get() on a key that doesn't exist never settles
        // (seen with @netlify/blobs 11). getMetadata() answers null quickly, so ask it first.
        const meta = await withTimeout(s.getMetadata(key), READ_TIMEOUT_MS, `blobs metadata ${key}`);
        if (!meta) return null;
        return (
          ((await withTimeout(s.get(key, { type: 'json' }), READ_TIMEOUT_MS, `blobs get ${key}`)) as T | null) ?? null
        );
      },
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
