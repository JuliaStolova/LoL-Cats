// Vercel Function: /api/riot  → Riot API proxy (keeps RIOT_API_KEY secret)
import { handle } from '../server/riot-core.mjs';

export function GET(request) {
  return handle(request);
}
