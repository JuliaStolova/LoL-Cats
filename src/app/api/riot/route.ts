import { safely } from '@/server/http';
import { handleRiotProxy } from '@/server/riot/proxy';

/** Riot API proxy. See src/server/riot/proxy.ts. */
export function GET(request: Request) {
  return safely('api/riot', () => handleRiotProxy(request));
}
