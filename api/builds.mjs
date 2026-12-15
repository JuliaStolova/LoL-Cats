// Build statistics need a scheduled crawler + storage (Netlify Functions + Netlify Blobs).
// On Vercel the wiki falls back to Riot's in-game recommendations.
export function GET() {
  return new Response(JSON.stringify({ error: 'unsupported', message: 'Build stats are only collected on Netlify.' }), { status: 501, headers: { 'content-type': 'application/json' } });
}
