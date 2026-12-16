import { handleBuilds } from '@/server/stats/handler';
import { getStatsStore } from '@/server/stats/store';

/** Build statistics and rank averages. See src/server/stats/handler.ts. */
export function GET(request: Request) {
  return handleBuilds(request, getStatsStore());
}
