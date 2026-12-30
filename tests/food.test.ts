import { describe, expect, it } from 'vitest';
import { answer, eat, isFull, left, room, type Tummy } from '../src/features/food/rules';
import { FEED } from '../src/game/tuning';

const base = { food: 'apple', taste: 1, newborn: false, bamboo: true, full: false, first: false } as const;
describe('밥 규칙', () => {
  it('먹으면 배가 차고, 시간이 지나면 꺼진다', () => { let t: Tummy | undefined; for (let i = 0; i < 3; i++) t = eat(t, 100); expect(left(t, 100)).toBeCloseTo(3); expect(left(t, 100 + FEED.digest)).toBeLessThan(left(t, 100)); expect(left(t, 100 + FEED.digest * 20)).toBe(0); });
  it('먹보는 더 많이 먹는다', () => { expect(room(1)).toBeGreaterThan(room(0)); });
  it('배부른 뒤에도 기다리면 다시 먹는다', () => { let t: Tummy | undefined; for (let i = 0; i < 12; i++) t = eat(t, 0); expect(isFull(t, 0, 1, 1)).toBe(true); expect(isFull(t, FEED.digest * 20, 1, 1)).toBe(false); });
  it('갓난아기는 우유만 먹는다', () => { expect(answer({ ...base, newborn: true }, () => 0)).toBe('milk'); expect(answer({ ...base, food: 'milk', newborn: true }, () => 0)).toBe('eat'); });
  it('대나무를 아직 못 먹는 아기는 놓친다', () => { expect(answer({ ...base, food: 'bamboo', bamboo: false }, () => 0)).toBe('drop'); expect(answer({ ...base, bamboo: false }, () => 0)).toBe('eat'); });
  it('시큰둥한 것은 처음엔 고개를 돌리고, 나중엔 가끔 먹는다', () => { expect(answer({ ...base, taste: 0, first: true }, () => 0)).toBe('refuse'); expect(answer({ ...base, taste: 0 }, () => 0)).toBe('eat'); expect(answer({ ...base, taste: 0 }, () => 0.99)).toBe('refuse'); });
  it('배가 부르면 배부르다고 한다', () => { expect(answer({ ...base, full: true }, () => 0)).toBe('full'); });
});
