/** FNV-1a hash as a short base-36 string (used to remember games/players without storing ids). */
export function hash36(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/** Compares patch strings numerically: "16.10" > "16.9". */
export const patchCmp = (a: string | null | undefined, b: string | null | undefined) =>
  (a || '').localeCompare(b || '', undefined, { numeric: true });

/** Runs `fn` over `items` with at most `n` in flight at once. */
export async function pool<T, R>(items: T[], n: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (next < items.length) {
        const k = next++;
        out[k] = await fn(items[k], k);
      }
    }),
  );
  return out;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
