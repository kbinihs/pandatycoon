// art.ts — 놀이에 쓰는 작은 그림들. 가운데가 원점이다.
import { brush, COLOR as C, css, defineProp, ellipse, puff, spline, type Pt } from '../../kit';
import { CENTERED } from '../../world/art';

for (const id of ['again', 'splash', 'bubble', 'bloom', 'lily', 'bit', 'dizzy']) CENTERED.add(id);
/** 또! */
defineProp('again', (g) => { g.save(); g.fillStyle = css([222, 112, 84]); g.font = '25px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('또!', 0, 1); g.restore(); });
defineProp('splash', (g) => brush(g, 'splash', () => spline([[0, -10], [5, -1], [6, 5], [0, 10], [-6, 5], [-5, -1]], 1), [150, 200, 226], { line: 0.15, vol: 0.4 }));
defineProp('bit', (g) => brush(g, 'bit', () => spline([[-6, 0], [-1, -4], [6, -2], [5, 3], [-2, 4]], 1), [246, 186, 178], { line: 0 }));
defineProp('dizzy', (g, t) => { for (let i = 0; i < 3; i++) { const a = t * 5 + (i / 3) * Math.PI * 2; g.save(); g.translate(Math.cos(a) * 17, Math.sin(a) * 6); g.scale(0.42, 0.42); brush(g, 'dizzy', () => spline(Array.from({ length: 10 }, (_, j): Pt => { const b = -Math.PI / 2 + (j / 10) * Math.PI * 2, r = j % 2 ? 8 : 16; return [Math.cos(b) * r, Math.sin(b) * r]; }), 1), C.yellow, { line: 0.25 }); g.restore(); } });
/** 머리에 얹는 꽃 한 송이 */
defineProp('bloom', (g) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * Math.PI * 2); brush(g, 'bloom-p', () => ellipse(0, -9, 6.6, 8), [250, 190, 180], { line: 0.25 }); g.restore(); } brush(g, 'bloom-c', () => ellipse(0, 0, 5.4, 5.4), C.yellow, { line: 0.2 }); });
/** 연잎 */
defineProp('lily', (g) => { brush(g, 'lily', () => spline([[0, 1], [9, -7], [22, -5], [27, 2], [18, 10], [0, 12], [-18, 10], [-27, 2], [-22, -5], [-7, -8]], 1.2), C.leaf, { line: 0.3 }); });
/** 비눗방울 하나. 한 번 그려 두고 크기만 바꿔 쓴다 */
let soap: HTMLCanvasElement | null = null;
export function soapBubble() {
  if (soap) return soap; const c = (soap = Object.assign(document.createElement('canvas'), { width: 128, height: 128 })), g = c.getContext('2d')!; g.translate(64, 64);
  const body = g.createRadialGradient(-8, -10, 10, 0, 0, 58); body.addColorStop(0, 'rgba(255,255,255,.05)'); body.addColorStop(0.72, 'rgba(214,236,246,.16)'); body.addColorStop(0.9, 'rgba(206,196,240,.42)'); body.addColorStop(1, 'rgba(255,255,255,.75)'); g.fillStyle = body; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill();
  for (const [a, col] of [[0.5, 'rgba(250,190,205,.6)'], [2.3, 'rgba(176,222,236,.75)'], [4.1, 'rgba(250,232,176,.6)']] as const) { g.strokeStyle = col; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 51, a, a + 1.25); g.stroke(); }
  g.strokeStyle = 'rgba(140,160,190,.4)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.stroke(); puff(g, -22, -26, 17, 11, [255, 255, 255], 1, -0.7); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-23, -27, 11, 6, -0.75, 0, 7); g.fill(); g.beginPath(); g.arc(25, 27, 4.5, 0, 7); g.fill(); return c;
}
defineProp('bubble', (g) => { const s = soapBubble(); for (const [x, y, r] of [[-7, 6, 24], [19, -14, 14], [22, 18, 8]]) { g.fillStyle = 'rgba(190,222,236,.5)'; g.beginPath(); g.arc(x, y, r * 0.98, 0, 7); g.fill(); g.drawImage(s, x - r * 1.1, y - r * 1.1, r * 2.2, r * 2.2); } });
