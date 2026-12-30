import { describe, expect, it } from 'vitest';
import { beats, gain, gainText, needle, record, showKg, type Weighed } from '../src/features/care/rules';
import { favorites, fill, firsts } from '../src/features/notebook/rules';
import { CARE, type PandaId } from '../src/game/tuning';

describe('몸무게 기록', () => {
  it('같은 날 다시 재면 하나로 남는다', () => { expect(record([{ d: 3, kg: 9 }], 3, 9.2)).toEqual([{ d: 3, kg: 9.2 }]); });
  it('날짜 순서로 쌓이고 정해진 수만 남긴다', () => { let l: Weighed[] = []; for (let d = 1; d <= CARE.keep + 5; d++) l = record(l, d, d); expect(l).toHaveLength(CARE.keep); expect(l[0].d).toBe(6); });
  it('지난번보다 는 양은 더 이른 날과 견준다', () => { const l = [{ d: 5, kg: 0.22 }, { d: 7, kg: 0.9 }]; expect(gain([], 5, 0.22)).toBeNull(); expect(gain(l, 7, 0.9)).toBe(0.68); expect(gain([{ d: 7, kg: 0.9 }], 7, 0.9)).toBeNull(); });
  it('아이가 읽기 쉬운 단위로 쓴다', () => { expect(showKg(0.22)).toBe('220g'); expect(showKg(1)).toBe('1kg'); expect(showKg(9.04)).toBe('9kg'); expect(showKg(18.13)).toBe('18.1kg'); expect(showKg(123.6)).toBe('124kg'); });
  it('카드의 한 줄', () => { expect(gainText(null, false)).toBe('처음 재 봤어요'); expect(gainText(0.68, false)).toBe('지난번보다 680g 늘었어요'); expect(gainText(0, true)).toBe('지난번과 똑같아요'); });
  it('바늘은 무거울수록 돌아가고 넘치지 않는다', () => { expect(needle(0.2)).toBeGreaterThan(needle(0)); expect(needle(100)).toBeGreaterThan(needle(20)); expect(needle(999)).toBeLessThanOrEqual(2.1); });
  it('어릴수록 심장이 빨리 뛴다', () => { expect(beats(0)).toBeGreaterThan(beats(1)); expect(beats(1)).toBeGreaterThan(beats(3)); });
});
describe('수첩', () => {
  const name = (id: PandaId) => ({ mom: '파니', dad: '판돌', first: '별', gom: '누누', hu: '누룽지' })[id];
  it('못 찾은 것은 물음표 칸, 찾은 것은 그림', () => { const l = favorites('dad', ['food:apple']); expect(l.map((f) => f.key)).toEqual(['pet:belly', 'food:shoot', 'food:apple']); expect(l.map((f) => !!f.icon)).toEqual([false, false, true]); });
  it('다른 기능이 찾아낸 것도 뒤에 붙는다', () => { expect(favorites('hu', ['toy:slide']).at(-1)).toMatchObject({ key: 'toy:slide', icon: 'slide', label: '미끄럼틀' }); expect(favorites('first', ['toy:ball']).at(-1)!.label).toBe('공놀이'); });
  it('바꾼 이름에 맞는 조사를 쓴다', () => { expect(fill('{first}가 굴렀어요', name)).toBe('별이 굴렀어요'); expect(fill('{mom}가 왔어요', name)).toBe('파니가 왔어요'); });
  it('그 판다의 일만 날짜대로', () => { expect(firsts('first', { 'first-bamboo': 3, 'first-roll': 2, 'twins-born': 5 }, name).map((m) => m.id)).toEqual(['first-roll', 'first-bamboo']); });
});
