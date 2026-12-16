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
