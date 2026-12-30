// art.ts — 돌봄 도구와 응가·낙엽의 그림
import { at, box, brush, COLOR, css, defineProp, ellipse, leaf, lerp, puff, spline, type Ctx, type RGB } from '../../kit';

const C = COLOR, { sin, cos, PI } = Math, STRAW: RGB = [236, 202, 128], POO: RGB = [178, 134, 96];
const face = (g: Ctx, x: number, y: number, k = 1, smile = true) => { g.fillStyle = css([84, 60, 54]); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 9 * k, y, 2.6 * k, 3.4 * k, 0, 0, 7); g.fill(); } g.strokeStyle = g.fillStyle; g.lineWidth = 2 * k; g.lineCap = 'round'; g.beginPath(); if (smile) g.arc(x, y + 2 * k, 4 * k, 0.3, PI - 0.3); g.stroke(); g.fillStyle = 'rgba(236,140,124,.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 16 * k, y + 5 * k, 4 * k, 2.6 * k, 0, 0, 7); g.fill(); } };
/** 바늘 자리: 가운데 (0,0), 반지름 25. 판다 귀가 달렸다 */
export function drawDial(g: Ctx, a: number) {
  for (const s of [-1, 1]) brush(g, 'cs-ear' + s, () => ellipse(s * 19, -19, 9, 9), C.ink, { line: 0.3 }); brush(g, 'cs-dial', () => ellipse(0, 0, 26, 26), C.white, { line: 0.6, vol: 0.4 });
  g.strokeStyle = 'rgba(92,78,80,.45)'; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i <= 8; i++) { const q = -2.1 + (4.2 * i) / 8, r = i % 4 ? 19 : 17; g.beginPath(); g.moveTo(sin(q) * r, -cos(q) * r); g.lineTo(sin(q) * 21.5, -cos(q) * 21.5); g.stroke(); }
  g.strokeStyle = css(C.red); g.lineWidth = 3.4; g.beginPath(); g.moveTo(-sin(a) * 5, cos(a) * 5); g.lineTo(sin(a) * 17, -cos(a) * 17); g.stroke(); g.fillStyle = css(C.red); g.beginPath(); g.arc(0, 0, 3.6, 0, 7); g.fill();
}
/** 넓적한 체중계. 바닥 가운데가 원점, 발판 윗면은 y = -30 + dip */
export function drawScale(g: Ctx, dip: number) {
  puff(g, 0, 0, 128, 14, [92, 104, 78], 0.45); brush(g, 'cs-base', () => spline([[-106, -20], [0, -22], [106, -20], [112, -4], [102, 3], [0, 5], [-102, 3], [-112, -4]], 1.6), C.blue, { line: 0.5, vol: 0.8 });
  g.save(); g.translate(0, dip); brush(g, 'cs-top', () => spline([[-116, -32], [0, -37], [116, -32], [121, -25], [114, -18], [0, -16], [-114, -18], [-121, -25]], 1.6), C.cream, { line: 0.55, vol: 0.6 }); g.restore();
}
const steth = (g: Ctx) => { g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[8.5, [92, 118, 136]], [5.4, [142, 178, 198]]] as [number, RGB][]) { g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); g.moveTo(24, 12); g.bezierCurveTo(16, 48, 34, 54, 42, 56); g.bezierCurveTo(52, 54, 68, 48, 60, 12); g.moveTo(42, 56); g.bezierCurveTo(42, 98, 78, 98, 78, 70); g.stroke(); } for (const x of [24, 60]) brush(g, 'st-e' + x, () => ellipse(x, 10, 5, 6), C.ink, { line: 0.2 }); brush(g, 'st-d', () => ellipse(78, 60, 14, 14), C.cream, { line: 0.6 }); brush(g, 'st-d2', () => ellipse(78, 60, 8.5, 8.5), C.red, { line: 0.2 }); };
defineProp('care-steth', steth);
defineProp('care-scale', (g) => { g.save(); g.translate(50, 78); g.scale(0.42, 0.62); drawScale(g, 0); g.restore(); g.save(); g.translate(50, 44); g.scale(1.12, 1.12); drawDial(g, 0.5); g.restore(); });
/** 빗자루: 솔이 아래(0, 0), 손잡이가 위로 */
export function drawBroom(g: Ctx) {
  brush(g, 'br-h', () => box(-3.6, -128, 7.2, 92, 3), C.wood, { line: 0.5, flow: () => 1.57 }); brush(g, 'br-s', () => spline([[-9, -42], [0, -46], [9, -42], [18, -20], [25, 0], [12, 3], [0, 1], [-12, 3], [-25, 0], [-18, -20]], 1.3), STRAW, { line: 0.5, vol: 0.9, flow: () => 1.57, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.3)'; q.lineWidth = 1.6; for (const x of [-15, -8, 0, 8, 15]) { q.beginPath(); q.moveTo(x * 0.5, -36); q.lineTo(x * 1.25, 0); q.stroke(); } } }); brush(g, 'br-b', () => box(-11, -45, 22, 8, 3), C.red, { line: 0.4 });
}
defineProp('care-broom', (g) => { g.save(); g.translate(26, 88); g.rotate(0.62); g.scale(0.8, 0.8); drawBroom(g); g.restore(); });
/** 빗: 가운데가 원점, 살이 아래로 */
export function drawComb(g: Ctx) { for (let i = 0; i < 8; i++) brush(g, 'cb-t', () => box(-2.4, 2, 4.8, 25, 2), [250, 214, 160], { line: 0.35 }), g.translate(9.2, 0); g.translate(-8 * 9.2, 0); }
const comb = (g: Ctx) => { g.save(); g.translate(-32, 0); drawComb(g); g.restore(); brush(g, 'cb-b', () => spline([[-40, 2], [-36, -12], [0, -18], [36, -12], [40, 2], [38, 9], [0, 7], [-38, 9]], 1.5), C.yellow, { line: 0.5, vol: 0.8 }); g.save(); g.scale(0.62, 0.62); g.fillStyle = 'rgba(234,132,114,.85)'; g.beginPath(); g.moveTo(0, 2); g.bezierCurveTo(-16, -10, -8, -20, 0, -12); g.bezierCurveTo(8, -20, 16, -10, 0, 2); g.fill(); g.restore(); };
export const drawCombTool = comb;
defineProp('care-comb', (g) => { g.save(); g.translate(50, 48); g.rotate(-0.45); g.scale(1.12, 1.12); comb(g); g.restore(); });
/** 응가: 바닥 가운데가 원점. 소프트아이스크림 모양에 웃는 얼굴 */
export function drawPoop(g: Ctx) {
  for (const [i, y, w, h] of [[0, -9, 29, 12], [1, -24, 22, 11], [2, -37, 14, 9.5]]) brush(g, 'poo' + i, () => ellipse(0, y, w, h), POO, { line: 0.5, vol: 0.9, tone: (q) => puff(q, -w * 0.4, y - h * 0.45, w * 0.35, 3, [255, 255, 255], 0.8) });
  brush(g, 'poo3', () => spline([[-8, -42], [-4, -52], [5, -60], [7, -56], [5, -50], [9, -43], [0, -39]], 1.3), POO, { line: 0.45, vol: 0.9 }); face(g, 0, -17, 1);
}
/** 낙엽 한 무더기 */
export function drawPile(g: Ctx) { const cs: RGB[] = [[232, 172, 96], C.orange, [214, 142, 96], C.yellow, [196, 176, 104]]; for (let i = 0; i < 13; i++) { const u = (i * 0.618) % 1, x = lerp(-34, 34, u), y = -4 - (1 - Math.abs(u - 0.5) * 2) * 16 * ((i * 0.37) % 1); brush(g, 'pile' + i, () => at(leaf(-13, 0, 0, 27), x, y, ((i * 2.4) % 1.9) - 0.95), cs[i % 5], { line: 0.4 }); } }
defineProp('care-tuft', (g) => { for (const [x, y, r] of [[42, 52, 13], [57, 48, 15], [52, 60, 12]]) puff(g, x, y, r, r * 0.85, [255, 252, 244], 1, 0.35); });
defineProp('dust', (g) => puff(g, 50, 50, 20, 15, [232, 220, 190], 0.8));
/** "튼튼해요" 도장. 가운데가 원점 */
export function drawStamp(g: Ctx) {
  g.strokeStyle = g.fillStyle = 'rgb(222,104,88)'; g.lineWidth = 4.5; g.beginPath(); g.ellipse(0, 0, 62, 42, 0, 0, 7); g.stroke(); g.lineWidth = 1.8; g.beginPath(); g.ellipse(0, 0, 55, 35.5, 0, 0, 7); g.stroke();
  g.font = '27px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('튼튼해요', 0, -5); for (const s of [-1, 0, 1]) { g.save(); g.translate(s * 17, 19); g.scale(0.42, 0.42); g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-20, -6, -10, -18, 0, -8); g.bezierCurveTo(10, -18, 20, -6, 0, 10); g.fill(); g.restore(); }
}
