// Netlify Function: /api/riot  → Riot API proxy (keeps RIOT_API_KEY secret)
import { handle } from '../../server/riot-core.mjs';

export default async (request) => handle(request);
export const config = { path: '/api/riot' };
