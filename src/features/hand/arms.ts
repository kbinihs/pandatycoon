// arms.ts — 품에 안은 사육사(아이)의 두 팔. 내 눈으로 내려다보는 모습이라 소매와 손만 보인다.
import { brush, defineProp, spline, type Ctx, type Pt, type RGB } from '../../kit';
import { limb, type Knot } from '../../panda/paint';
import { tube } from '../../panda/parts';

const SLEEVE: RGB = [178, 206, 168], CUFF: RGB = [252, 243, 222], SKIN: RGB = [253, 220, 194];
// 감싸 안은 왼팔: 손목이 원점, 화면 왼쪽 아래 바깥에서 둥글게 들어온다
const BEND: Knot[] = [[-300, 330, 78], [-262, 220, 76], [-190, 112, 68], [-100, 40, 56], [-34, 8, 43], [4, 0, 37]];
defineProp('sleeve', (g) => {
  brush(g, 'sleeve', () => tube(limb(BEND)), SLEEVE, { line: 0.45, vol: 1.1, strokes: 0.5, wash: 1.2, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.2)'; q.lineWidth = 3.4; q.lineCap = 'round'; for (const [x, y, a] of [[-66, 52, 0.9], [-112, 84, 0.8], [-214, 200, 0.45]]) { q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x - 4 + a * 10, y - 22, x + 8, y - 40); q.stroke(); } } });
  brush(g, 'cuff', () => spline([[-18, -33], [2, -41], [14, -36], [19, 0], [14, 36], [0, 41], [-16, 42], [-9, 4]], 1.6), CUFF, { line: 0.45, vol: 0.8 });
});
// 손등: 손목이 원점, 손끝이 +x. 엄지는 -y 쪽. 짧고 통통한 아이 손
defineProp('mitt', (g) => {
  brush(g, 'mitt-t', () => spline([[16, -16], [30, -40], [47, -52], [59, -45], [54, -28], [36, -8]], 1.6), SKIN, { line: 0.5, vol: 0.8, wash: 0.6 });
  brush(g, 'mitt', () => spline([[-8, -28], [22, -34], [52, -33], [74, -31], [84, -23], [85, -15], [91, -9], [92, 0], [88, 7], [87, 15], [79, 22], [72, 29], [50, 34], [20, 33], [-8, 28]] as Pt[], 1.6), SKIN, { line: 0.5, vol: 0.9, wash: 0.6, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.26)'; q.lineWidth = 2.2; q.lineCap = 'round'; for (const y of [-16, -1, 14]) { q.beginPath(); q.moveTo(60, y); q.quadraticCurveTo(72, y - 1.5, 82 - Math.abs(y) * 0.2, y); q.stroke(); } } });
});
// 쓰다듬는 손: 소매가 짧게 보인다
defineProp('patsleeve', (g) => { brush(g, 'patsleeve', () => spline([[-64, -33], [-30, -36], [2, -35], [2, 36], [-30, 39], [-64, 38], [-74, 20], [-70, 2], [-75, -16]], 2), SLEEVE, { line: 0.45, vol: 1 }); brush(g, 'cuff', () => spline([[-18, -33], [2, -41], [14, -36], [19, 0], [14, 36], [0, 41], [-16, 42], [-9, 4]], 1.6), CUFF, { line: 0.45, vol: 0.8 }); });

type Draw = (g: Ctx, id: string) => void;
/** 감싸 안은 팔. (x, y)는 손목. rot: 팔 전체 기울기, hand: 손만 더 돌리기, side: 왼팔 -1 오른팔 1 */
export function holdingArm(g: Ctx, draw: Draw, x: number, y: number, rot: number, hand: number, side: -1 | 1, k: number) { g.save(); g.translate(x, y); g.scale(side > 0 ? -k : k, k); g.rotate(rot); g.save(); g.rotate(hand); draw(g, 'mitt'); g.restore(); draw(g, 'sleeve'); g.restore(); }
/** 쓰다듬는 오른손. (x, y)는 손바닥 가운데 */
export function pettingHand(g: Ctx, draw: Draw, x: number, y: number, rot: number, k: number, alpha: number) { g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(k, k); g.translate(-46, 0); draw(g, 'mitt'); draw(g, 'patsleeve'); g.restore(); }
