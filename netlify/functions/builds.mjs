// /api/builds – win-rate builds per champion, role and rank (data collected by crawl.mjs)
import { getStore } from '@netlify/blobs';
import { handleBuilds } from '../../server/builds-core.mjs';

export default async (request) => {
  const s = getStore('lolcats-builds');
  return handleBuilds(request, { get: (k) => s.get(k, { type: 'json' }), set: (k, v) => s.setJSON(k, v) });
};
export const config = { path: '/api/builds' };
