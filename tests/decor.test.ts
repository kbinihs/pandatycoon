import { describe, expect, it } from 'vitest';
import { putDown, shelf, slotOf, type GoodId, type Layout } from '../src/features/decor/rules';
import { PRICE } from '../src/game/tuning';

const apply = (l: Layout, slot: string, item: string) => { const o = { ...l }; for (const s of putDown(l, slot, item)) o[s.slot] = s.item; return o; };
describe('가게', () => {
  it('값은 1~20이고 첫날 선물 5개로 살 수 있는 물건이 있다', () => { for (const v of Object.values(PRICE)) { expect(v).toBeGreaterThanOrEqual(1); expect(v).toBeLessThanOrEqual(20); expect(Number.isInteger(v)).toBe(true); } expect(Object.entries(PRICE).filter(([k, v]) => v <= 5 && !k.startsWith('roof')).length).toBeGreaterThanOrEqual(3); });
  it('잎이 꼭 맞으면 사고, 모자라면 못 산다', () => { const s = (leaves: number) => shelf('swing', { leaves, owned: [], placed: {} }); expect(s(PRICE.swing)).toBe('buy'); expect(s(PRICE.swing - 1)).toBe('short'); });
  it('산 것은 다시 사지 않는다', () => { expect(shelf('pond', { leaves: 0, owned: ['pond'], placed: {} })).toBe('home'); expect(shelf('pond', { leaves: 99, owned: ['pond'], placed: { a: 'pond' } })).toBe('placed'); expect(shelf('roof-blue' as GoodId, { leaves: 0, owned: ['roof-blue'], placed: { roof: 'roof-blue' } })).toBe('placed'); });
});
describe('자리에 놓기', () => {
  it('빈 자리에 놓는다', () => { expect(apply({}, 'a', 'swing')).toEqual({ a: 'swing' }); });
  it('옮기면 전 자리는 빈다', () => { expect(apply({ a: 'swing' }, 'b', 'swing')).toEqual({ a: null, b: 'swing' }); });
  it('놓인 물건끼리는 서로 자리를 바꾼다', () => { expect(apply({ a: 'swing', b: 'pond' }, 'b', 'swing')).toEqual({ a: 'pond', b: 'swing' }); });
  it('새 물건을 찬 자리에 놓으면 있던 것은 치워진다', () => { const l = apply({ a: 'swing' }, 'a', 'pond'); expect(l).toEqual({ a: 'pond' }); expect(slotOf(l, 'swing')).toBeNull(); });
  it('같은 자리면 아무 일도 없고, 한 물건이 두 곳에 놓이지 않는다', () => { expect(putDown({ a: 'swing' }, 'a', 'swing')).toEqual([]); let l: Layout = {}; for (const [s, i] of [['a', 'swing'], ['b', 'pond'], ['a', 'pond'], ['c', 'swing'], ['c', 'pond']] as const) { l = apply(l, s, i); const on = Object.values(l).filter(Boolean); expect(new Set(on).size).toBe(on.length); } });
});
