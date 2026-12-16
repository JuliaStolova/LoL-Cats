import { describe, expect, it } from 'vitest';
import { playerScore } from '@/lib/match-analysis/summarize';
import { match } from './fixtures';

describe('playerScore (0–100, compared with the same lobby)', () => {
  it('scores an exactly-average player about 52, plus 6 for a win', () => {
    const m = match();
    const [winner] = m.info.participants;
    const loser = m.info.participants[5];
    expect(playerScore(loser, m.info.participants, 30)).toBeCloseTo(52, 0);
    expect(playerScore(winner, m.info.participants, 30)).toBeCloseTo(58, 0);
  });

  it('rewards beating your lane opponent', () => {
    const m = match({ 3: { totalDamageDealtToChampions: 35000, totalMinionsKilled: 240, kills: 10, deaths: 2 } });
    const mid = m.info.participants[2];
    const enemyMid = m.info.participants[7];
    expect(playerScore(mid, m.info.participants, 30)).toBeGreaterThan(
      playerScore(enemyMid, m.info.participants, 30) + 15,
    );
  });

  it('stays between 0 and 100 even for extreme games', () => {
    const stomp = match({
      1: {
        kills: 40,
        deaths: 0,
        assists: 30,
        totalDamageDealtToChampions: 200000,
        visionScore: 200,
        totalMinionsKilled: 500,
      },
    });
    const feed = match({
      6: { kills: 0, deaths: 25, assists: 0, totalDamageDealtToChampions: 0, visionScore: 0, totalMinionsKilled: 0 },
    });
    expect(playerScore(stomp.info.participants[0], stomp.info.participants, 30)).toBeLessThanOrEqual(100);
    expect(playerScore(feed.info.participants[5], feed.info.participants, 30)).toBeGreaterThanOrEqual(0);
  });

  it('weighs vision more than CS for supports', () => {
    const lowCs = { totalMinionsKilled: 20 };
    const m = match({ 5: lowCs, 4: lowCs }); // support (5) and mid... (4 = BOTTOM)
    const support = m.info.participants[4];
    const adc = m.info.participants[3];
    // both lost the same CS vs their opponent, but the support loses fewer points for it
    expect(playerScore(support, m.info.participants, 30)).toBeGreaterThan(playerScore(adc, m.info.participants, 30));
  });
});
