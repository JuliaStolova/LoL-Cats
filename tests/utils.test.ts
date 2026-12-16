import { describe, expect, it } from 'vitest';
import { analyze, emptyDraft } from '@/lib/draft/engine';
import { cleanText, hash, mmss, pct, seededRandom } from '@/lib/utils';

describe('utils', () => {
  it('formats numbers', () => {
    expect(pct(0.534)).toBe('53%');
    expect(mmss(125_000)).toBe('2:05');
  });

  it('hashes and seeds deterministically', () => {
    expect(hash('Kitty#MEOW')).toBe(hash('Kitty#MEOW'));
    const a = seededRandom(42);
    const b = seededRandom(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('strips Riot markup', () => {
    expect(cleanText('<mainText>Deals <magicDamage>80</magicDamage> damage.<br>Slows.</mainText>')).toBe(
      'Deals 80 damage.\nSlows.',
    );
  });
});

describe('draft engine', () => {
  it('starts with an empty draft', () => {
    const d = emptyDraft();
    expect(d.blue).toHaveLength(5);
    expect(d.bans.red.every((x) => x === null)).toBe(true);
  });

  it('gives an even win chance to two empty teams', () => {
    const a = analyze([null, null, null, null, null], [null, null, null, null, null]);
    expect(a.winBlue).toBeCloseTo(0.5, 1);
  });
});
