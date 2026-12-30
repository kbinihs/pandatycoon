import { describe, expect, it } from 'vitest';
import { choose } from '../src/behavior/brain';
import { StrokeMeter } from '../src/features/hand/stroke';
import { nextTap, TAPS } from '../src/features/hand/taps';
import { HAND } from '../src/game/tuning';
import { josa } from '../src/kit/josa';

const seeded = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
describe('행동 고르기', () => {
  const list = [{ b: { id: 'a' }, w: 1 }, { b: { id: 'b' }, w: 1 }, { b: { id: 'c' }, w: 0 }];
  it('하고 싶지 않은 일(0)은 고르지 않는다', () => { const r = seeded(7); for (let i = 0; i < 300; i++) expect(choose(list, () => 1e4, r)!.id).not.toBe('c'); });
  it('방금 한 일은 거의 되풀이하지 않는다', () => { const r = seeded(3); let again = 0; for (let i = 0; i < 1000; i++) if (choose(list, (id) => (id === 'a' ? 2 : 1e4), r)!.id === 'a') again++; expect(again).toBeLessThan(80); });
  it('할 일이 없으면 null', () => { expect(choose([], () => 0, Math.random)).toBeNull(); });
});
describe('쓰다듬기', () => {
  const rub = (m: StrokeMeter, px: number, fav: boolean) => { const n = { heart: 0, petted: 0, found: 0 }; for (let i = 0; i < px / 10; i++) { const r = m.add(10, fav); for (const k of ['heart', 'petted', 'found'] as const) if (r[k]) n[k]++; } return n; };
  it('좋아하는 곳은 하트가 더 많다', () => { const a = rub(new StrokeMeter(), 1000, false), b = rub(new StrokeMeter(), 1000, true); expect(b.heart).toBeGreaterThan(a.heart * 1.5); expect([a.petted, a.found, b.petted, b.found]).toEqual([1, 0, 1, 1]); });
  it('손을 뗐다 다시 대도 이어지고, 오래 쉬면 처음부터', () => { const m = new StrokeMeter(), half = HAND.pettedAt * 0.6; rub(m, half, false); m.idle(HAND.keep * 0.8); expect(rub(m, half, false).petted).toBe(1); m.idle(HAND.keep + 1); expect(m.going).toBe(false); expect(rub(m, half, false).petted).toBe(0); });
});
describe('톡 반응', () => {
  it('처음은 간판 반응, 연달아 같은 반응은 없다', () => { const r = seeded(11); for (const id of Object.keys(TAPS) as (keyof typeof TAPS)[]) { expect(nextTap(id, null, true, r)).toBe(TAPS[id][0]); let last = TAPS[id][0]; for (let i = 0; i < 200; i++) { const n = nextTap(id, last, false, r); expect(n).not.toBe(last); last = n; } } });
});
it('조사', () => { expect([josa('판디', '이/가'), josa('판돌', '이/가'), josa('누룽지', '을/를'), josa('판돌', '은/는')]).toEqual(['판디가', '판돌이', '누룽지를', '판돌은']); });
