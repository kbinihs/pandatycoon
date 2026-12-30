import { describe, expect, it } from 'vitest';
import { baseZoom, Camera } from '../src/world/camera';
import { GROUND, PAINTED } from '../src/world/layout';
import { arrange, clash, cover, detour, seated } from '../src/world/spacing';
import { VIEW } from '../src/game/tuning';
import { rng } from '../src/panda/paint';
import type { Measure } from '../src/panda/measure';

const adult = { m: { bodyW: 104, bodyH: 226, headY: -262, headH: 86, scale: 1 } as Measure, age: 3 }, kid = { m: { bodyW: 72, bodyH: 118, headY: -150, headH: 86, scale: 0.8 } as Measure, age: 1 };
describe('서로의 얼굴을 가리지 않는 자리', () => {
  it('바로 앞에 앉으면 가리고, 옆으로 비키면 안 가린다', () => {
    const back = seated(adult, { x: 600, y: 700 }); expect(cover(seated(adult, { x: 600, y: 730 }), back)).toBeGreaterThan(0.6); expect(cover(seated(adult, { x: 900, y: 730 }), back)).toBe(0);
    expect(cover(back, seated(adult, { x: 600, y: 730 }))).toBe(0);
  });
  it('다섯이 아이폰 폭에 모여도 얼굴이 거의 다 보인다', () => {
    const five = [{ ...adult }, { ...adult }, { ...kid }, { ...kid }, { ...kid }];
    for (let s = 1; s < 8; s++) { const spots = arrange(five, { cx: 600, half: 176, rand: rng(s) }), f = five.map((b) => seated(b, spots.get(b)!)); for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) expect(clash(f[i], f[j])).toBeLessThan(0.3); for (const p of spots.values()) { expect(p.y).toBeGreaterThanOrEqual(GROUND.y0); expect(p.y).toBeLessThanOrEqual(GROUND.y1); } }
  });
  it('앞에 아무도 없으면 곧장 걷는다', () => { expect(detour(adult, { x: 200, y: 650 }, { x: 900, y: 650 }, [])).toBe(0); });
});
describe('화면 맞춤', () => {
  for (const [name, w, h, bar] of [['아이폰', 390, 844, 100], ['작은 아이폰', 375, 667, 100], ['아이패드 세로', 820, 1180, 110], ['아이패드 가로', 1180, 820, 110], ['아이폰 가로', 844, 390, 70]] as const) it(`${name}: 앞줄 발이 도구 줄 위에 있고 배경 밖이 보이지 않는다`, () => {
    const c = new Camera(); c.resize(w, h, 2); c.setFloor(bar, true); expect(c.toScreen(600, VIEW.foot).y).toBeLessThanOrEqual(h - bar); expect(c.toScreen(600, VIEW.foot).y).toBeGreaterThan(h * 0.6);
    expect(c.toWorld(0, h).y).toBeLessThanOrEqual(PAINTED.bottom); expect(c.toWorld(0, 0).x).toBeGreaterThanOrEqual(PAINTED.x0 - 0.5); expect(baseZoom(w, h)).toBeGreaterThan(0.6);
  });
});
describe('돌아가는 길', () => {
  it('아무리 휘어도 끝까지 간다', async () => {
    const { along } = await import('../src/world/spacing');
    for (const bend of [160, -160, 70, -35]) for (const to of [{ x: 743, y: 622 }, { x: 300, y: 790 }]) {
      const from = { x: 850, y: 650 }, p = { ...from }, arc = Math.hypot(to.x - from.x, to.y - from.y, bend * 2.1); let gone = 0, n = 0;
      while (Math.hypot(to.x - p.x, to.y - p.y) > 3 && n++ < 3000) { const rest = Math.hypot(to.x - p.x, to.y - p.y), aim = rest > 40 && gone < 0.86 ? along(from, to, bend, gone + 0.14) : to, d = Math.hypot(aim.x - p.x, aim.y - p.y) || 1, s = Math.min(rest, 2); gone += s / arc; p.x += ((aim.x - p.x) / d) * s; p.y += ((aim.y - p.y) / d) * s; } expect(n).toBeLessThan(900);
    }
  });
});
