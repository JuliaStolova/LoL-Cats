import { describe, expect, it } from 'vitest';
import { classifyItems } from '@/server/stats/items';
import { makeRecord } from '@/server/stats/record';
import { match } from './fixtures';

const items = classifyItems('16.24.1', {
  '1001': { maps: { '11': true }, tags: ['Boots'], depth: 1, gold: { total: 300 }, into: ['3006'] }, // basic boots: not counted
  '3006': { maps: { '11': true }, tags: ['Boots'], depth: 2, gold: { total: 1000 } },
  '3031': { maps: { '11': true }, gold: { total: 3450 } },
  '3094': { maps: { '11': true }, gold: { total: 2650 } },
  '1055': { maps: { '11': true }, gold: { total: 450 } }, // starter: not finished
});

describe('classifyItems', () => {
  it('splits boots (tier 2) from finished items', () => {
    expect([...items.boots]).toEqual([3006]);
    expect([...items.finished].sort()).toEqual([3031, 3094]);
  });
});

describe('makeRecord', () => {
  it('finds bot lane boots in the season 2026 role-quest slot', () => {
    const m = match({ 4: { item0: 3031, item1: 3094, roleBoundItem: 3006 } });
    const r = makeRecord(m, 'p4', items, null)!;
    expect(r.r).toBe('BOTTOM');
    expect(r.bo).toBe(3006);
    expect(r.it).toEqual([3031, 3094]);
  });

  it('still finds boots in a normal slot for other roles', () => {
    const r = makeRecord(match({ 1: { item2: 3006 } }), 'p1', items, null)!;
    expect(r.bo).toBe(3006);
  });

  it('skips remakes and games without a role', () => {
    expect(makeRecord(match({}, { gameDuration: 300 }), 'p1', items, null)).toBeNull();
    expect(makeRecord(match({ 1: { teamPosition: '' } }), 'p1', items, null)).toBeNull();
  });

  it('never stores the real player id', () => {
    const r = makeRecord(match(), 'p1', items, null)!;
    expect(r.pid).not.toContain('p1');
  });
});
