import { expect, it } from 'vitest';
import { json, safely } from '@/server/http';

it('makes the CDN cache every query string separately', () => {
  // without this, Netlify served /api/builds?op=status for every ?op=… request
  const r = json({ ok: true }, 200, 'public, max-age=60');
  expect(r.headers.get('netlify-vary')).toBe('query');
  expect(r.headers.get('cache-control')).toBe('public, max-age=60');
});

it('turns a crash into a JSON 500', async () => {
  const r = await safely('test', async () => {
    throw new Error('boom');
  });
  expect(r.status).toBe(500);
  expect(await r.json()).toEqual({ error: 'server-error', message: 'boom' });
});
