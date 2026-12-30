// art.ts — 먹이 여섯 가지의 그림. 통째로, 베어 문 모습으로, 손에 쥔 모습으로 쓴다.
import { box, brush, COLOR, css, defineProp, ellipse, leaf, prop, puff, spline, type Ctx, type FoodId, type RGB } from '../../kit';
import type { Morsel } from '../../panda/poses/eat-morsel';

const C = COLOR, SKIN_R: RGB = [226, 104, 92], SHOOT: RGB = [216, 184, 124], BUN: RGB = [238, 194, 132], MILK: RGB = [255, 252, 244];
/** 바구니와 말풍선에 쓰는 소품 이름 */
export const foodIcon = (f: FoodId | string) => 'food-' + f;
type Draw = (g: Ctx, level: number) => void;
interface Look { draw: Draw; /** 가운데에서 위 끝까지 */ h: number; long: boolean; /** 베어 문 속살 */ flesh: RGB; crumb: RGB }

// 모두 한가운데가 원점, 입에 닿는 쪽이 위
const LOOK: Record<FoodId, Look> = {
  bamboo: { h: 58, long: true, flesh: [232, 240, 196], crumb: C.leaf, draw: (g) => {
    for (const [i, x, y, a, L] of [[1, 3, 14, -0.5, 40], [2, -3, 30, 3.5, 38], [3, 2, 42, 0.45, 42], [4, -2, 48, 2.6, 36]]) brush(g, 'fb-lf' + i, () => leaf(x, y, a, L), i % 2 ? C.leaf : [160, 196, 116], { line: 0.3 });
    brush(g, 'fb-st', () => box(-7, -58, 14, 116, 4), [168, 198, 118], { flow: () => 1.57, line: 0.45, paint: (q) => { q.fillStyle = 'rgba(226,236,170,.55)'; q.fillRect(-3.5, -60, 4, 120); q.fillStyle = 'rgba(96,132,70,.75)'; for (const y of [-26, 8, 38]) q.fillRect(-9, y, 18, 2.8); } });
  } },
  shoot: { h: 40, long: true, flesh: [252, 244, 216], crumb: [250, 238, 204], draw: (g) => {
    brush(g, 'fs', () => spline([[0, -41], [9, -24], [19, 4], [25, 28], [17, 39], [0, 41], [-17, 39], [-25, 28], [-19, 4], [-9, -24]], 1.4), SHOOT, { line: 0.5, vol: 0.8, paint: (q) => { puff(q, 0, 42, 32, 18, [252, 242, 214], 1); puff(q, 0, -38, 15, 22, C.leaf, 0.95); }, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.42)'; q.lineWidth = 2; q.lineCap = 'round'; for (const [x0, y0, cx, cy, x1, y1] of [[-24, 20, 2, 22, 14, -8], [-15, 34, 10, 34, 23, 18], [-16, 0, 0, -2, 8, -24]]) { q.beginPath(); q.moveTo(x0, y0); q.quadraticCurveTo(cx, cy, x1, y1); q.stroke(); } } });
    for (const [i, x, y, a] of [[1, -19, 4, -2.0], [2, 19, 14, -1.1]]) brush(g, 'fs-l' + i, () => leaf(x, y, a, 15), C.leaf, { line: 0.3 });
  } },
  carrot: { h: 34, long: true, flesh: [255, 206, 140], crumb: C.orange, draw: (g) => {
    for (const [i, a, L] of [[1, 1.0, 28], [2, 1.57, 32], [3, 2.15, 28]]) brush(g, 'fc-l' + i, () => leaf(0, 24, a, L), i === 2 ? [160, 196, 116] : C.leaf, { line: 0.35 });
    brush(g, 'fc', () => spline([[0, -36], [7, -26], [14, -4], [18, 18], [12, 28], [0, 30], [-12, 28], [-18, 18], [-14, -4], [-7, -26]], 1.4), C.orange, { line: 0.5, vol: 0.8, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.32)'; q.lineWidth = 2; q.lineCap = 'round'; for (const [x, y, w] of [[-13, 12, 11], [3, 3, 10], [-8, -9, 8], [2, 19, 11]]) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y + 1); q.stroke(); } } });
  } },
  apple: { h: 27, long: false, flesh: [255, 246, 214], crumb: [255, 240, 200], draw: (g) => {
    g.strokeStyle = css(C.woodD); g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(1, -30, 5, -36); g.stroke(); brush(g, 'fa-l', () => leaf(3, -28, -0.35, 22), C.leaf, { line: 0.35 });
    brush(g, 'fa', () => spline([[0, -21], [14, -27], [28, -18], [31, 2], [23, 23], [9, 29], [0, 26], [-9, 29], [-23, 23], [-31, 2], [-28, -18], [-14, -27]], 1.5), SKIN_R, { line: 0.5, vol: 0.9, paint: (q) => { puff(q, 12, 14, 26, 22, [244, 156, 104], 0.6); puff(q, 0, -21, 15, 7, [168, 84, 62], 0.55); }, tone: (q) => { puff(q, -15, -9, 7, 11, [255, 255, 255], 1, 0.4); } });
  } },
  bread: { h: 29, long: false, flesh: [255, 244, 214], crumb: BUN, draw: (g) => { // 판다 얼굴 빵
    for (const s of [-1, 1]) brush(g, 'fr-e' + s, () => ellipse(s * 24, -23, 11, 11), [132, 88, 62], { line: 0.4 });
    brush(g, 'fr', () => spline([[0, -29], [20, -26], [34, -10], [36, 8], [25, 24], [0, 28], [-25, 24], [-36, 8], [-34, -10], [-20, -26]], 1.5), BUN, { line: 0.5, vol: 0.9, tone: (q) => puff(q, -8, -14, 22, 9, [255, 255, 255], 0.85) });
    for (const s of [-1, 1]) brush(g, 'fr-p' + s, () => ellipse(s * 14, 0, 7, 9, -s * 0.5), [132, 88, 62], { line: 0 }); g.fillStyle = '#fff6e2'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 13, -2, 2.4, 0, 7); g.fill(); }
    g.fillStyle = css([104, 68, 54]); g.beginPath(); g.ellipse(0, 9, 4, 2.8, 0, 0, 7); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5, 14); g.quadraticCurveTo(-2.5, 17.5, 0, 14); g.quadraticCurveTo(2.5, 17.5, 5, 14); g.stroke();
  } },
  milk: { h: 45, long: true, flesh: MILK, crumb: MILK, draw: (g, level) => { // 젖병. level 만큼 비었다
    const top = [-14, 3, 19, 34][level] ?? 34; brush(g, 'fm-b' + level, () => spline([[-13, -20], [0, -21], [13, -20], [20, -11], [21, 12], [20, 37], [12, 44], [0, 45], [-12, 44], [-20, 37], [-21, 12], [-20, -11]], 1.5), [226, 238, 240], { line: 0.55, vol: 0.5, paint: (q) => { q.fillStyle = css(MILK); q.fillRect(-26, top, 52, 60); q.fillStyle = 'rgba(214,190,160,.5)'; q.fillRect(-26, top, 52, 1.6); q.fillStyle = 'rgba(120,150,168,.55)'; for (const y of [-2, 12, 26]) q.fillRect(6, y, 12, 1.8); }, tone: (q) => puff(q, -12, 8, 4, 24, [255, 255, 255], 0.9) });
    brush(g, 'fm-n', () => spline([[-9, -28], [-6, -34], [-4, -42], [0, -46], [4, -42], [6, -34], [9, -28], [0, -26]], 1.2), [246, 204, 160], { line: 0.5, vol: 0.6 }); brush(g, 'fm-c', () => box(-15, -30, 30, 11, 4), C.pink, { line: 0.5, vol: 0.5 });
    prop(g, 'heart', 0, 32, 0.44);
  } },
};
for (const f of Object.keys(LOOK) as FoodId[]) { // 100×100 상자 안에 꽉 차게
  const L = LOOK[f], k = f === 'bamboo' ? 0.75 : f === 'milk' ? 1.05 : f === 'carrot' ? 1.2 : f === 'shoot' ? 1.16 : 1.36, a = { bamboo: 0.62, shoot: 0.16, carrot: 2.5, apple: 0, bread: 0, milk: 0.3 }[f];
  defineProp(foodIcon(f), (g) => { g.save(); g.translate(50, 52); g.rotate(a); g.scale(k, k); L.draw(g, 0); g.restore(); });
  defineProp('crumb-' + f, (g) => { brush(g, 'crumb-' + f, () => ellipse(50, 50, 7, 5.4, 0.4, 14), L.crumb, { line: 0.2 }); });
}
/** 벗겨 낸 껍질 한 가닥 */
defineProp('husk', (g) => { brush(g, 'husk', () => leaf(32, 52, -0.2, 40), [196, 206, 138], { line: 0.35 }); });
/** 먹이 바구니 */
defineProp('basket', (g) => {
  g.lineCap = 'round'; for (const [w, c] of [[9, C.woodD], [5.5, C.wood]] as const) { g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); g.moveTo(16, 56); g.bezierCurveTo(18, 4, 82, 4, 84, 56); g.stroke(); }
  g.save(); g.translate(34, 42); g.rotate(-0.3); g.scale(0.72, 0.72); LOOK.shoot.draw(g, 0); g.restore(); g.save(); g.translate(64, 40); g.scale(0.8, 0.8); LOOK.apple.draw(g, 0); g.restore();
  brush(g, 'basket', () => spline([[6, 52], [50, 57], [94, 52], [88, 78], [78, 93], [50, 96], [22, 93], [12, 78]], 1.5), [222, 178, 122], { line: 0.5, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.3)'; q.lineWidth = 2; for (const y of [66, 78, 89]) { q.beginPath(); q.moveTo(8, y - 3); q.quadraticCurveTo(50, y + 5, 92, y - 3); q.stroke(); } for (let x = 20; x < 90; x += 12) { q.beginPath(); q.moveTo(x, 54); q.lineTo(50 + (x - 50) * 0.74, 96); q.stroke(); } } });
});

// ---------- 베어 문 모습 ----------
const RES = 2.4, HALF = 64, eaten = new Map<string, HTMLCanvasElement>();
/** 단계마다 위에서부터 물결 모양으로 잘려 나간다. 길쭉한 것은 똑바로, 둥근 것은 비스듬히 */
const CUT = [0, 0.38, 0.84, 1.28], SLANT = -0.62;
/** level 0 통째 … 3 조금 남음 */
function bitten(f: FoodId, level: number): HTMLCanvasElement {
  const key = f + level; let c = eaten.get(key); if (c) return c; const L = LOOK[f], S = HALF * 2 * RES; c = Object.assign(document.createElement('canvas'), { width: S, height: S }); const g = c.getContext('2d')!; g.setTransform(RES, 0, 0, RES, S / 2, S / 2); L.draw(g, f === 'milk' ? level : 0);
  if (level && f !== 'milk') { const y = -L.h * 1.04 + CUT[level] * L.h * 0.92, w = L.long ? 1 : 1.25, dots = (grow: number) => { for (const [x, v, r] of [[-16, -8, 14], [2, -5, 13], [19, -9, 14], [-34, -14, 15], [36, -14, 15], [0, -32, 29], [-30, -34, 24], [30, -34, 24], [0, -76, 48]]) { g.beginPath(); g.arc(x * w, y + v, r + grow, 0, 7); g.fill(); } };
    if (!L.long) g.rotate(SLANT); g.globalCompositeOperation = 'source-atop'; g.fillStyle = css(L.flesh); dots(4.5); g.globalCompositeOperation = 'destination-out'; dots(0); }
  eaten.set(key, c); return c;
}
/** 가운데가 원점인 먹이 */
export const drawFood = (g: Ctx, f: FoodId, level = 0) => { g.drawImage(bitten(f, level), -HALF, -HALF, HALF * 2, HALF * 2); };
/** 한 입 먹을 때마다 짧아진 만큼 입 쪽으로 밀어 준다 */
const shift = (f: FoodId, level: number) => { const L = LOOK[f]; return f === 'milk' ? 0 : L.long ? CUT[level] * L.h * 0.92 : [0, 6, 13, 21][level]; };

export interface Held extends Morsel { food: FoodId; /** 0 통째 … 3 조금 남음, 4 없음 */ level: number }
/** 판다가 손에 쥐는 먹이 하나 */
export function hold(food: FoodId): Held {
  const L = LOOK[food], m: Held = { food, level: 0, h: L.h, long: L.long, bite: 0, chew: 0, v: 0,
    mid: { draw: (g) => { if (m.level < 4) { g.save(); g.translate(0, -shift(food, m.level)); drawFood(g, food, m.level); g.restore(); } } },
    draw: (g) => { if (m.level > 3) return; g.save(); g.translate(0, -46 + L.h); if (!L.long) g.rotate(1.62); g.translate(L.long ? 0 : -shift(food, m.level) * 0.8, L.long ? -shift(food, m.level) : 0); drawFood(g, food, m.level); g.restore(); } };
  return m;
}
