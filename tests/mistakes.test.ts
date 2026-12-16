import { describe, expect, it } from 'vitest';
import { findMistakes, LOW_CS } from '@/lib/match-analysis/mistakes';
import { SOURCES } from '@/lib/match-analysis/sources';
import { summarizeMatch } from '@/lib/match-analysis/summarize';
import { bench, emptyGameData, match } from './fixtures';

const lowCsGame = () => match({ 1: { totalMinionsKilled: 100 } }); // 3.3 CS/min as TOP

describe('findMistakes', () => {
  it('flags low CS only when a measured benchmark exists', () => {
    const withBench = summarizeMatch(emptyGameData(), lowCsGame(), 'p1', { TOP: bench({ csm: 6 }) });
    expect(withBench.csm).toBeLessThan(6 * LOW_CS);
    const found = findMistakes(withBench, null, null).bad;
    expect(found.some((f) => f.usesBenchmark && /CS|farm/i.test(f.title))).toBe(true);

    // No benchmark (not enough measured games yet): the rule is skipped instead of guessing.
    const noBench = summarizeMatch(emptyGameData(), lowCsGame(), 'p1', {});
    expect(findMistakes(noBench, null, null).bad.some((f) => f.usesBenchmark)).toBe(false);
  });

  it('cites at least one real source for every finding', () => {
    const s = summarizeMatch(
      emptyGameData(),
      match({ 1: { totalMinionsKilled: 100, deaths: 12, visionScore: 2 } }),
      'p1',
      { TOP: bench() },
    );
    const { bad, good } = findMistakes(s, null, null);
    expect(bad.length).toBeGreaterThan(0);
    for (const f of [...bad, ...good]) {
      expect(f.sources.length).toBeGreaterThan(0);
      // external coaching pages, or our own measured-data endpoint
      for (const id of f.sources) expect(SOURCES[id]?.url).toMatch(/^https:\/\/|^\/api\//);
    }
  });

  it('never says "Never died" when the player died', () => {
    const s = summarizeMatch(emptyGameData(), match({ 1: { deaths: 3 } }), 'p1', {});
    // a timeline without kill events (Riot sometimes omits them) must not fool the rule
    const tl = {
      metadata: { matchId: 'x' },
      info: { frameInterval: 60000, participants: [{ participantId: 1, puuid: 'p1' }], frames: [] },
    };
    const { good } = findMistakes(s, tl, null);
    expect(good.some((f) => f.title === 'Never died')).toBe(false);
  });

  it("skips non-Summoner's Rift games", () => {
    const s = summarizeMatch(emptyGameData(), match({}, { queueId: 450 }), 'p1', {});
    expect(findMistakes(s, null, null)).toEqual({ bad: [], good: [] });
  });
});

describe('SOURCES', () => {
  it('has a title, publisher and https link for each entry', () => {
    for (const s of Object.values(SOURCES)) {
      expect(s.title.length).toBeGreaterThan(3);
      expect(s.publisher.length).toBeGreaterThan(1);
      expect(s.url).toMatch(/^https:\/\/|^\//);
    }
  });
});
