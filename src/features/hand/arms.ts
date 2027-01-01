// arms.ts — 품에 안은 사육사(아이)의 두 팔. 내 눈으로 내려다보는 모습이라 소매와 손만 보인다.
import { brush, defineProp, prop, spline, type Ctx, type Pt, type RGB } from '../../kit';
import { limb, type Knot } from '../../panda/paint';
import { tube } from '../../panda/parts';

const SLEEVE: RGB = [178, 206, 168], CUFF: RGB = [252, 243, 222], SKIN: RGB = [253, 220, 194];
// 감싸 안은 왼팔: 손목이 원점, 화면 왼쪽 아래 바깥에서 둥글게 들어온다
const BEND: Knot[] = [[-300, 330, 78], [-262, 220, 76], [-190, 112, 68], [-100, 40, 56], [-34, 8, 43], [4, 0, 37]];
// 곧게 편 소매 한 장. 그릴 때 잘게 잘라 팔이 굽은 대로 이어 붙인다
const LONG = 420, HALF = 44;
defineProp('sleeve', (g) => { brush(g, 'sleeve', () => spline([[0, -HALF], [90, -HALF], [210, -HALF], [330, -HALF], [LONG, -HALF], [LONG + 6, 0], [LONG, HALF], [330, HALF], [210, HALF], [90, HALF], [0, HALF], [-6, 0]], 2), SLEEVE, { line: 0, rim: 0, vol: 1.1, strokes: 0.5, wash: 1.2, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.2)'; q.lineWidth = 3.4; q.lineCap = 'round'; for (const [x, a] of [[352, 0.9], [302, 0.6], [190, 0.3]]) { q.beginPath(); q.moveTo(x, HALF); q.quadraticCurveTo(x - 10 + a * 8, HALF - 26, x + 6, HALF - 50); q.stroke(); } } }); });
defineProp('cuff', (g) => { brush(g, 'cuff', () => spline([[-18, -33], [2, -41], [14, -36], [19, 0], [14, 36], [0, 41], [-16, 42], [-9, 4]], 1.6), CUFF, { line: 0.45, vol: 0.8 }); });
// 손: 손목이 원점, 손끝이 +x. 짧고 통통한 아이 손. mitt 은 엄지가 위(-y), pat 은 손등이 보이게 얹은 손이라 엄지가 아래
for (const [id, f] of [['mitt', 1], ['pat', -1]] as const) defineProp(id, (g) => {
  const flip = (l: Pt[]) => l.map(([x, y]): Pt => [x, y * f]);
  brush(g, id + '-t', () => spline(flip([[16, -16], [30, -40], [47, -52], [59, -45], [54, -28], [36, -8]]), 1.6), SKIN, { line: 0.5, vol: 0.8, wash: 0.6 });
  brush(g, id, () => spline(flip([[-8, -28], [22, -34], [52, -33], [74, -31], [84, -23], [85, -15], [91, -9], [92, 0], [88, 7], [87, 15], [79, 22], [72, 29], [50, 34], [20, 33], [-8, 28]]), 1.6), SKIN, { line: 0.5, vol: 0.9, wash: 0.6, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.26)'; q.lineWidth = 2.2; q.lineCap = 'round'; for (const y of [-16, -1, 14]) { q.beginPath(); q.moveTo(60, y * f); q.quadraticCurveTo(72, (y - 1.5) * f, 82 - Math.abs(y) * 0.2, y * f); q.stroke(); } } });
});
// 마을에서 쓰다듬는 손의 소매. 손목 뒤로 갈수록 투명해진다
defineProp('softsleeve', (g) => { brush(g, 'softsleeve', () => tube(limb([[-200, -30, 46], [-130, -13, 43], [-60, -3, 39], [4, 0, 36]])), SLEEVE, { line: 0.45, vol: 1, strokes: 0.5 }); prop(g, 'cuff'); });

const sheets = new Map<string, HTMLCanvasElement>();
/** 소품을 x0~x1, ±half 크기의 종이에 미리 그려 둔다 */
function sheet(id: string, x0: number, x1: number, half: number, res: number, paint: (g: Ctx) => void) { const key = `${id}@${res}`; let c = sheets.get(key); if (!c) { c = Object.assign(document.createElement('canvas'), { width: Math.ceil((x1 - x0) * res), height: Math.ceil(half * 2 * res) }); const g = c.getContext('2d')!; g.setTransform(res, 0, 0, res, -x0 * res, half * res); paint(g); sheets.set(key, c); } return c; }

/** 팔의 등뼈 한 점: 자리와 굵기 */
export type Bone = [x: number, y: number, r: number];
const CUTS = 30, REST = limb(BEND), along = (S: Knot[], u: number): Bone => { const f = u * (S.length - 1), i = Math.min(S.length - 2, f | 0), t = f - i, a = S[i], b = S[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
/** 감싸 안은 팔의 등뼈. (x, y)는 손목, rot: 팔 전체 기울기, k: 크기 */
export const restBones = (x: number, y: number, rot: number, k: number): Bone[] => { const c = Math.cos(rot), s = Math.sin(rot); return Array.from({ length: CUTS + 1 }, (_, i) => { const [u, v, r] = along(REST, i / CUTS); return [x + (u * c - v * s) * k, y + (u * s + v * c) * k, r * k]; }); };
/** 화면 밖 어깨 (ax, ay)에서 손목 (x, y)까지 둥글게 뻗은 팔의 등뼈. rot: 손끝이 가리키는 쪽 */
export const reachBones = (ax: number, ay: number, x: number, y: number, rot: number, k: number): Bone[] => { const d = Math.hypot(x - ax, y - ay), b = d * 0.4, big = 33 * Math.max(1, d / (k * 330)), /* 길게 뻗을수록 어깨 쪽이 가까워 굵다 */ x1 = ax - d * 0.1, y1 = ay - d * 0.42, x2 = x - Math.cos(rot) * b, y2 = y - Math.sin(rot) * b; return Array.from({ length: CUTS + 1 }, (_, i) => { const t = i / CUTS, s = 1 - t, p = s * s * s, q = 3 * s * s * t, r = 3 * s * t * t, e = t * t * t; return [p * ax + q * x1 + r * x2 + e * x, p * ay + q * y1 + r * y2 + e * y, (37 + Math.min(80, big) * s) * k]; }); };
/** 넓은 화면에서 옆 가장자리 밖 (ax, ay)에서 손목 (x, y)까지 거의 곧게 뻗은 팔의 등뼈. 팔꿈치만 살짝 아래로 처진다 */
export const sideBones = (ax: number, ay: number, x: number, y: number, k: number): Bone[] => { const sag = ay < y ? 0 : Math.abs(x - ax) * 0.05; return Array.from({ length: CUTS + 1 }, (_, i) => { const t = i / CUTS, s = 1 - t; return [ax + (x - ax) * t, ay + (y - ay) * t + sag * 4 * s * t * (1.3 - 0.6 * t), (37 + 20 * s) * k]; }); };
/** 감싸 안은 팔 a에서 옆으로 뻗은 팔 b로(t: 0~1). 잘린 어깨 끝이 화면 안을 가로지르지 않게 (cx, cy)의 화면 밖 모서리를 돌아서 간다 */
export const swingBones = (a: Bone[], b: Bone[], t: number, cx: number, cy: number): Bone[] => { const m = mixBones(a, b, t), c = 2 * t * (1 - t), ex = c * (cx - (a[0][0] + b[0][0]) / 2), ey = c * (cy - (a[0][1] + b[0][1]) / 2), n = m.length - 1; return m.map(([x, y, r], i) => { const s = (1 - i / n) ** 2; return [x + ex * s, y + ey * s, r]; }); };
export const mixBones = (a: Bone[], b: Bone[], t: number): Bone[] => (t <= 0 ? a : t >= 1 ? b : a.map((p, i) => [0, 1, 2].map((d) => p[d] + (b[i][d] - p[d]) * t) as Bone));
/** 어깨부터 손끝까지 하나로 이어진 팔. 왼팔을 기준으로 그리고 오른팔은 좌우를 뒤집는다(bones 도 뒤집은 좌표).
 *  hand: 손끝이 가리키는 쪽, roll: 1이면 엄지가 위, -1이면 손등이 보이게 돌아 엄지가 아래 */
export function drawArm(g: Ctx, bones: Bone[], hand: number, side: -1 | 1, k: number, roll: number, res: number) {
  const q = Math.min(3, Math.ceil(res * 2) / 2), tex = sheet('sleeve', -12, LONG + 12, HALF + 8, q, (c) => prop(c, 'sleeve', 0, 0, 1, 0, q)), n = bones.length - 1, [wx, wy] = bones[n], [vx, vy] = bones[n - 1];
  g.save(); if (side > 0) g.scale(-1, 1); g.save(); g.translate(wx, wy); g.rotate(hand); g.scale(k, k * Math.max(0.25, Math.abs(roll))); prop(g, roll < 0 ? 'pat' : 'mitt', 0, 0, 1, 0, q); g.restore();
  // 팔 모양으로 오려 낸 안에 소매 조각을 이어 붙이고, 가장자리는 한 번에 긋는다
  const nx: number[] = [], ny: number[] = []; for (let i = 0; i <= n; i++) { const a = bones[Math.max(0, i - 1)], b = bones[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; nx.push((b[1] - a[1]) / d); ny.push((a[0] - b[0]) / d); }
  const edge = (c: Ctx | Path2D, f: 1 | -1, start: boolean) => { for (let j = 0; j <= n; j++) { const i = f > 0 ? j : n - j, [x, y, r] = bones[i], px = x + nx[i] * r * f, py = y + ny[i] * r * f; if (j === 0 && start) c.moveTo(px, py); else c.lineTo(px, py); } };
  const shape = new Path2D(); edge(shape, 1, true); edge(shape, -1, false); shape.closePath(); g.save(); g.clip(shape);
  for (let i = 0; i < n; i++) { const a = bones[i], b = bones[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), r = (a[2] + b[2]) / 2, lap = r * 0.2 + 1, z = (r * 1.05) / HALF, over = (lap / len) * (LONG / n); g.save(); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.drawImage(tex, Math.max(0, (i * LONG) / n + 12 - over) * q, 0, (LONG / n + over * 2) * q, tex.height, -len / 2 - lap, -(HALF + 8) * z, len + lap * 2, (HALF + 8) * 2 * z); g.restore(); }
  g.restore(); g.strokeStyle = 'rgba(112,88,80,.42)'; g.lineWidth = 1.3 * k; g.lineJoin = 'round'; for (const f of [1, -1] as const) { g.beginPath(); edge(g, f, true); g.stroke(); }
  g.save(); g.translate(wx, wy); g.rotate(Math.atan2(wy - vy, wx - vx)); g.scale(k, k); prop(g, 'cuff', 0, 0, 1, 0, q); g.restore(); g.restore();
}
/** 손이 점들(눈무늬)에 닿지 않게 하려면 (ux, uy) 쪽으로 얼마나 물러나야 하는지. (x, y)는 손바닥 가운데, side: 오른손 1. 손 모양은 손목에서 손끝까지의 둥근 막대와 아래로 처진 엄지 */
export function backOff(x: number, y: number, rot: number, k: number, side: -1 | 1, ux: number, uy: number, points: { x: number; y: number }[], gap: number): number {
  const c = Math.cos(rot), s = Math.sin(rot), near = (o: number) => points.some((p) => { const dx = (p.x - x - ux * o) * -side, dy = p.y - y - uy * o, u = (dx * c + dy * s) / k + 46, v = (-dx * s + dy * c) / k; return Math.hypot(u - Math.max(0, Math.min(58, u)), v) < 35 + gap / k || Math.hypot(u - 50, v - 32) < 21 + gap / k; });
  if (!points.length || !near(0)) return 0; let o = 0; while (o < 160 * k && near(o)) o += 2; return o;
}
/** 마을에서 쓰다듬는 손. 소매가 손목 뒤로 스르르 사라져 잘린 끝이 없다. (x, y)는 손바닥 가운데, side 1이면 오른쪽에서, -1이면 왼쪽에서 들어온다. rot이 +면 손목이 위로 들린다 */
export function strokingHand(g: Ctx, x: number, y: number, rot: number, k: number, side: -1 | 1, alpha: number, res = 2) {
  const c = sheet('soft', -200, 100, 100, res, (q) => { prop(q, 'pat', 0, 0, 1, 0, res); prop(q, 'softsleeve', 0, 0, 1, 0, res); const v = q.createLinearGradient(-40, 0, -185, 0); v.addColorStop(0, '#000'); v.addColorStop(0.3, 'rgba(0,0,0,.84)'); v.addColorStop(0.7, 'rgba(0,0,0,.3)'); v.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = v; q.fillRect(-200, -100, 300, 200); });
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.scale(side > 0 ? -k : k, k); g.rotate(rot); g.drawImage(c, -200 - 46, -100, 300, 200); g.restore();
}
