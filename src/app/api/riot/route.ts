import { handleRiotProxy } from '@/server/riot/proxy';

/** Riot API proxy. See src/server/riot/proxy.ts. */
export function GET(request: Request) {
  return handleRiotProxy(request);
}
