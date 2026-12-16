/**
 * Small JSON response helper for route handlers.
 *
 * `Netlify-Vary: query` makes Netlify's CDN cache each query string separately. Without it the CDN
 * ignores the query, so `/api/builds?op=status` and `/api/builds?op=bench` would share one cached answer.
 * https://docs.netlify.com/platform/caching/#vary-by-query-parameters
 */
export function json(body: unknown, status = 200, cacheControl = 'no-store'): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
      'netlify-vary': 'query',
    },
  });
}

/** Runs a route handler; an unexpected error becomes a logged `500 { error: 'server-error' }` JSON response. */
export async function safely(name: string, handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (e) {
    console.error(`[${name}] failed`, e);
    return json({ error: 'server-error', message: e instanceof Error ? e.message : String(e) }, 500);
  }
}
