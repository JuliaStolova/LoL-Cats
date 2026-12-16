import { describe, expect, it } from 'vitest';
import { summarizeMatch } from '@/lib/match-analysis/summarize';
import { bench, emptyGameData, match } from './fixtures';

describe('summarizeMatch', () => {
  it('keeps the season 2026 role-quest slot (bot lane boots) separate from the 6 item slots', () => {
    // participant 4 = BOTTOM on our team
    const m = match({ 4: { item0: 3031, item1: 3094, roleBoundItem: 3006 } });
    const s = summarizeMatch(emptyGameData(), m, 'p4', {});
    expect(s.role).toBe('BOTTOM');
    expect(s.items).not.toContain(3006);
    expect(s.roleBoundItem).toBe(3006);
  });

  it('marks MVP on the winning team and ACE on the losing team', () => {
    const m = match({ 2: { kills: 15, deaths: 1 }, 9: { kills: 12, deaths: 2 } });
    const s = summarizeMatch(emptyGameData(), m, 'p1', {});
    expect(s.team.find((p) => p.mvp)?.puuid).toBe('p2');
    expect(s.enemy.find((p) => p.ace)?.puuid).toBe('p9');
  });

  it("uses the benchmark for the player's own role, or none", () => {
    const top = bench({ csm: 7 });
    const s = summarizeMatch(emptyGameData(), match(), 'p1', { TOP: top });
    expect(s.bench).toBe(top);
    const mid = summarizeMatch(emptyGameData(), match(), 'p3', { TOP: top });
    expect(mid.bench).toBeNull();
  });

  it('flags remakes (under 5 minutes)', () => {
    const s = summarizeMatch(emptyGameData(), match({}, { gameDuration: 200 }), 'p1', {});
    expect(s.remake).toBe(true);
    expect(s.team.some((p) => p.mvp)).toBe(false);
  });
});
