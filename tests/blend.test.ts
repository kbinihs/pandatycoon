import { describe, expect, it } from 'vitest';
import { blend, freeze, place, type Frame } from '../src/panda/frame';

const art = (w: number, h: number) => ({ x: -w / 2, y: -h, w, h, draw() {} });
const sit: Frame = { shade: [0, 80, 20], places: [place('body', art(200, 230)), place('legL', art(40, 40), -90), place('armR', art(40, 100), 80, -150)] };
const lie: Frame = { shade: [0, 120, 20], places: [place('body', art(260, 140)), place('handR', art(110, 40), -120), place('tail', art(30, 30), 130)] };
describe('포즈 사이 넘어가기', () => {
  it('비쳐 보이는 부위 뒤에는 언제나 같은 부위의 불투명한 그림이 있다', () => {
    for (let w = 0.01; w < 1; w += 0.01) { const f = blend(sit, lie, w); f.places.forEach((p, i) => { if (p.alpha < 1) expect(f.places.slice(0, i).some((o) => o.alpha === 1 && Math.abs(o.x - p.x) < 90)).toBe(true); }); expect(f.places.some((p) => p.slot === 'body' && p.alpha === 1)).toBe(true); }
  });
  it('몸통은 크기를 이어 가며 바뀐다', () => { let last = 200; for (let w = 0.02; w < 1; w += 0.02) { const b = blend(sit, lie, w).places.filter((p) => p.slot === 'body').pop()!, wide = (b.art as unknown as { w: number }).w * b.sx; expect(Math.abs(wide - last)).toBeLessThan(6); last = wide; } });
  it('도중에 굳히면 부위마다 하나만 남는다', () => { const f = freeze(blend(sit, lie, 0.5)), names = f.places.map((p) => p.slot); expect(new Set(names).size).toBe(names.length); });
});
