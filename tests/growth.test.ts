import { describe, expect, it } from 'vitest';
import { ageOn, can, isBorn, milestonesOn, stageOf, weightOn } from '../src/game/growth';
import { newGame } from '../src/game/state';

const of = (id: string) => newGame().pandas.find((p) => p.id === id)!;
describe('자라기 (설계서 7장)', () => {
  it('판디: 1일 아기, 12일 어린이, 25일 어른', () => { const p = of('first'); expect([1, 11, 12, 24, 25, 60].map((d) => stageOf(ageOn(p, d)))).toEqual(['baby', 'baby', 'child', 'child', 'adult', 'adult']); });
  it('쌍둥이: 5일 탄생, 9일 아기, 30일 어린이', () => { const p = of('gom'); expect(isBorn(p, 4)).toBe(false); expect(isBorn(p, 5)).toBe(true); expect([5, 8, 9, 29, 30].map((d) => stageOf(ageOn(p, d)))).toEqual(['newborn', 'newborn', 'baby', 'baby', 'child']); });
  it('날마다 줄지 않고 자란다', () => { for (const id of ['first', 'gom', 'hu']) for (let d = 1; d < 60; d++) { const p = of(id); expect(ageOn(p, d + 1)).toBeGreaterThanOrEqual(ageOn(p, d)); if (d >= p.bornDay) expect(weightOn(p, d + 1)).toBeGreaterThanOrEqual(weightOn(p, d)); } });
  it('할 수 있게 되는 날', () => { const f = of('first'), g = of('gom'); expect([can(f, 'roll', 1), can(f, 'roll', 2), can(f, 'bamboo', 2), can(f, 'bamboo', 3), can(f, 'ride', 6), can(f, 'ride', 7)]).toEqual([false, true, false, true, false, true]); expect([can(g, 'walk', 15), can(g, 'walk', 16), can(g, 'play', 9)]).toEqual([false, true, true]); });
  it('새로운 일이 있는 날', () => { expect([1, 2, 3, 5, 7, 9, 12, 16, 25, 30].every((d) => milestonesOn(d).length > 0)).toBe(true); expect(milestonesOn(4)).toEqual([]); });
});
