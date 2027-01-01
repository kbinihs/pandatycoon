// 고른 판다 둘레에서 버튼 자리 고르기
import { describe, expect, it } from 'vitest';
import { pairSpot, type Face } from '../src/features/hand/spot';

const area = { x0: 8, y0: 120, x1: 382, y1: 700 }, size = { w: 290, h: 60 }, me = { x: 195, half: 60, top: 300, foot: 460 }, mine: Face = { x: 195, y: 350, r: 50, mine: true };
const box = (s: { x: number; y: number }) => ({ x0: s.x - 145, x1: s.x + 145, y0: s.y - 60, y1: s.y }), off = (f: Face, s: { x: number; y: number }) => { const b = box(s); return Math.hypot(Math.max(b.x0 - f.x, 0, f.x - b.x1), Math.max(b.y0 - f.y, 0, f.y - b.y1)) >= f.r; };
describe('버튼 자리', () => {
  it('가리는 것이 없으면 발밑', () => { expect(pairSpot(area, size, me, [mine], [])).toEqual({ x: 195, y: 534 }); });
  it('앞에 다른 판다가 앉아 있으면 그 얼굴을 가리지 않는 곳으로', () => { const o = { x: 195, y: 505, r: 45 }, s = pairSpot(area, size, me, [mine, o], []); expect(off(o, s)).toBe(true); expect(off(mine, s)).toBe(true); });
  it('어디에 있든 화면 밖으로 나가지 않고 다른 버튼을 덮지 않는다', () => { const bar = { x0: 0, y0: 640, x1: 390, y1: 700 }; for (let x = -40; x < 440; x += 20) for (let foot = 200; foot < 720; foot += 40) { const b = box(pairSpot(area, size, { x, half: 60, top: foot - 160, foot }, [{ x, y: foot - 110, r: 50, mine: true }], [bar])); expect(b.x0).toBeGreaterThanOrEqual(8); expect(b.x1).toBeLessThanOrEqual(382); expect(b.y0).toBeGreaterThanOrEqual(120); expect(b.y1).toBeLessThanOrEqual(640); } });
});
