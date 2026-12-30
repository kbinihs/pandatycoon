// art.ts — 하루 기능의 소품: 도장, 가리키는 손, 선물 상자, 돌봄 그림들
import { at, box, brush, COLOR as C, css, defineProp, ellipse, leaf, prop, puff, spline, type Ctx, type Pt, type RGB } from '../../kit';

/** 같은 조각을 여러 자리에 그린다(한 번만 굽는다) */
const put = (g: Ctx, id: string, poly: () => Pt[], base: RGB, line: number, x: number, y: number, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); brush(g, id, poly, base, { line }); g.restore(); };
const SKIN: RGB = [252, 218, 190], SEAL: RGB = [222, 98, 84], INK = css(C.ink);
/** 가리키는 손. 손끝은 (40, 9) */
defineProp('day-point', (g) => { brush(g, 'day-point', () => spline([[36, 94], [31, 78], [17, 63], [20, 54], [29, 57], [34, 62], [33, 38], [33, 16], [40, 9], [47, 16], [48, 46], [55, 42], [61, 48], [68, 45], [73, 52], [79, 51], [83, 59], [81, 76], [74, 94], [55, 96]], 1.4), SKIN, { line: 0.6, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.24)'; q.lineWidth = 2.2; q.lineCap = 'round'; for (const [x, y] of [[49, 48], [61.5, 51], [73, 55]]) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + 0.6, y + 13); q.stroke(); } } }); });
/** 빨간 발바닥 도장 */
defineProp('day-seal', (g) => {
  brush(g, 'day-seal', () => Array.from({ length: 60 }, (_, i): Pt => { const a = (i / 60) * Math.PI * 2, r = 46 + Math.sin(a * 7) * 0.8 + Math.sin(a * 17) * 0.6; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; }), SEAL, { line: 0.2, vol: 0.2, strokes: 1.4, wash: 1.6, paint: (q) => {
    q.strokeStyle = 'rgba(255,248,236,.92)'; q.lineWidth = 3; q.beginPath(); q.arc(50, 50, 38.5, 0, 7); q.stroke(); q.fillStyle = 'rgba(255,248,236,.95)'; q.beginPath(); q.moveTo(50, 46); q.bezierCurveTo(63, 46, 71, 60, 67, 68); q.bezierCurveTo(63, 75, 56, 70, 50, 70); q.bezierCurveTo(44, 70, 37, 75, 33, 68); q.bezierCurveTo(29, 60, 37, 46, 50, 46); q.fill();
    for (const [x, y, a] of [[28.5, 45, -0.5], [41, 32.5, -0.14], [59, 32.5, 0.14], [71.5, 45, 0.5]]) { q.beginPath(); q.ellipse(x, y, 5.6, 8, a, 0, 7); q.fill(); }
  } });
});
// ---------- 선물 상자(몸통과 뚜껑이 따로) ----------
const RIBBON: RGB = [250, 214, 128], BOX: RGB = [240, 164, 150];
defineProp('day-box', (g) => { brush(g, 'day-box', () => box(15, 42, 70, 54, 6), BOX, { vol: 0.9, paint: (q) => { q.fillStyle = 'rgba(255,248,236,.6)'; for (const [x, y] of [[26, 56], [26, 80], [74, 56], [74, 80], [35, 68], [65, 68]]) { q.beginPath(); q.arc(x, y, 3, 0, 7); q.fill(); } } }); brush(g, 'day-boxr', () => box(43, 42, 14, 54, 2), RIBBON, { line: 0.3 }); });
defineProp('day-lid', (g) => {
  brush(g, 'day-lid', () => box(9, 28, 82, 19, 6), [246, 180, 164], { vol: 0.8 }); brush(g, 'day-lidr', () => box(42.5, 28, 15, 19, 2), RIBBON, { line: 0.3 });
  for (const s of [-1, 1]) brush(g, 'day-bow' + s, () => spline(([[0, 0], [14, -17], [29, -17], [32, -5], [20, 3]] as Pt[]).map(([x, y]): Pt => [50 + x * s, 25 + y]), 1.5), RIBBON, { line: 0.5, tone: (q) => puff(q, 50 + s * 16, 21, 8, 5, [0, 0, 0], 0.4) }); brush(g, 'day-knot', () => ellipse(50, 24, 7, 6.5), RIBBON, { line: 0.6 });
});
defineProp('day-inside', (g) => { g.fillStyle = 'rgb(150,86,82)'; g.beginPath(); g.ellipse(50, 45, 32, 6, 0, 0, 7); g.fill(); });
defineProp('day-gift', (g) => { prop(g, 'day-box', 0, 0, 1, 0, 2); prop(g, 'day-lid', 0, 0, 1, 0, 2); });
// ---------- 돌봄 ----------
defineProp('day-comb', (g) => { brush(g, 'day-comb', () => at(spline([[-40, -14], [0, -17], [40, -14], [43, -2], [40, 4], [-40, 4], [-43, -2]], 1.4), 50, 40, -0.35), C.yellow); for (let i = 0; i < 9; i++) { const [[x, y]] = at([[-34 + i * 8.5, 1]], 50, 40, -0.35); put(g, 'day-tooth' + (i % 2), () => box(-2.4, 0, 4.8, 27 - (i % 2) * 2, 2), [238, 192, 96], 0.3, x, y, -0.35); } });
defineProp('day-broom', (g) => { brush(g, 'day-stick', () => at(box(-3.5, -52, 7, 62, 3), 48, 56, 0.5), C.woodD); brush(g, 'day-brush', () => at(spline([[-10, 6], [10, 6], [22, 38], [8, 42], [-8, 42], [-22, 38]], 1.4), 48, 56, 0.5), C.yellow, { tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.35)'; q.lineWidth = 1.6; for (const u of [-10, -3, 4, 11]) { const [a, b] = at([[u * 0.6, 14], [u * 1.4, 38]], 48, 56, 0.5); q.beginPath(); q.moveTo(...a); q.lineTo(...b); q.stroke(); } } }); brush(g, 'day-tie', () => at(box(-11, 4, 22, 8, 3), 48, 56, 0.5), C.red, { line: 0.3 }); });
defineProp('day-scope', (g) => { g.lineCap = g.lineJoin = 'round'; for (const [w, c] of [[8.5, 'rgba(70,64,74,.45)'], [6, css(C.blue)]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(24, 14); g.bezierCurveTo(16, 40, 34, 52, 42, 54); g.bezierCurveTo(50, 52, 68, 40, 60, 14); g.moveTo(42, 54); g.bezierCurveTo(42, 88, 74, 92, 76, 70); g.stroke(); } for (const x of [25, 59]) put(g, 'day-ear', () => ellipse(0, 0, 6, 5), C.ink, 0.35, x, 12); brush(g, 'day-bell', () => ellipse(76, 62, 15, 15), C.cream); brush(g, 'day-bell2', () => ellipse(76, 62, 9, 9), C.pink, { line: 0.3 }); });
defineProp('day-twins', (g) => { for (const [x, y, id] of [[31, 44, 'a'], [68, 58, 'b']] as const) { g.save(); g.translate(x, y); for (const q of [-1, 1]) put(g, 'day-tear', () => ellipse(0, 0, 9, 9), C.ink, 0.3, q * 18, -19); brush(g, 'day-tface' + id, () => ellipse(0, 0, 27, 24), C.white); g.fillStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 10, 2, 6.4, 8, -q * 0.55, 0, 7); g.fill(); } g.fillStyle = '#fffdf7'; for (const q of [-1, 1]) { g.beginPath(); g.arc(q * 9.4 - 1, 0, 2.2, 0, 7); g.fill(); } g.fillStyle = INK; g.beginPath(); g.ellipse(0, 9, 3.4, 2.4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(242,150,140,.55)'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 18, 11, 5, 3.4, 0, 0, 7); g.fill(); } g.restore(); } });
defineProp('day-diary', (g) => { brush(g, 'day-book', () => at(box(-32, -38, 64, 76, 6), 50, 50, -0.08), C.blue, { vol: 0.8 }); brush(g, 'day-page', () => at(box(-22, -28, 46, 34, 3), 50, 50, -0.08), C.white, { line: 0.3, paint: (q) => { puff(q, 50, 46, 22, 9, [176, 202, 140], 1); q.fillStyle = css(C.yellow); q.beginPath(); q.arc(38, 30, 5, 0, 7); q.fill(); } }); g.strokeStyle = 'rgba(255,252,246,.95)'; g.lineWidth = 3; g.lineCap = 'round'; for (const y of [15, 25]) { const [a, b] = at([[-20, y], [22, y]], 50, 50, -0.08); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } });
defineProp('day-moon', (g) => { brush(g, 'day-moon', () => { const out: Pt[] = []; for (let i = 0; i <= 26; i++) { const a = -2.1 + (i / 26) * 4.2 + Math.PI; out.push([54 + Math.cos(a) * 36, 50 + Math.sin(a) * 36]); } for (let i = 26; i >= 0; i--) { const a = -1.75 + (i / 26) * 3.5 + Math.PI; out.push([68 + Math.cos(a) * 30, 50 + Math.sin(a) * 31]); } return out; }, [252, 226, 150], { line: 0.35 }); });
/** 키 재는 막대: 자란 날의 축하 장면에 선다. 원점은 바닥 가운데, 높이 220 */
defineProp('day-ruler', (g) => { brush(g, 'day-ruler', () => box(-15, -220, 30, 224, 6), C.wood, { flow: () => 1.57, paint: (q) => { q.strokeStyle = 'rgba(255,250,238,.9)'; q.lineCap = 'round'; for (let i = 1; i < 14; i++) { q.lineWidth = i % 5 ? 2 : 3.4; q.beginPath(); q.moveTo(-12, -i * 15.5); q.lineTo(i % 5 ? -3 : 6, -i * 15.5); q.stroke(); } } }); brush(g, 'day-rleaf', () => leaf(0, -218, -0.9, 34), C.leaf, { line: 0 }); brush(g, 'day-rleaf2', () => leaf(0, -218, -2.2, 28), C.green, { line: 0 }); });
/** 웃는 판다 얼굴(할 일 그림에 쓴다) */
defineProp('day-face', (g) => { for (const q of [-1, 1]) put(g, 'day-fear', () => ellipse(0, 0, 14, 14), C.ink, 0.3, 50 + q * 28, 22); brush(g, 'day-fface', () => ellipse(50, 54, 42, 37), C.white); g.fillStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(50 + q * 16, 54, 10, 13, -q * 0.55, 0, 7); g.fill(); } g.strokeStyle = '#fffdf7'; g.lineWidth = 3; g.lineCap = 'round'; for (const q of [-1, 1]) { g.beginPath(); g.arc(50 + q * 15, 56, 4.6, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.fillStyle = INK; g.beginPath(); g.ellipse(50, 66, 5.4, 3.8, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(45.5, 70, 4.5, 0.2, 2.6); g.moveTo(59, 71); g.arc(54.5, 70, 4.5, 0.5, 2.9); g.stroke(); g.fillStyle = 'rgba(242,150,140,.55)'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(50 + q * 29, 68, 7, 5, 0, 0, 7); g.fill(); } });

// ---------- 부탁의 그림 ----------
/** 좋아하는 곳 찾기: 손과 별 */
defineProp('day-spot', (g) => { prop(g, 'hand', 2, 14, 0.82, 0, 2); prop(g, 'star', 74, 25, 2.3, 0.2, 2); });
/** 찾아서 톡 누르기: 손가락 끝에서 퍼지는 동그라미 */
defineProp('day-hello', (g) => { g.lineCap = 'round'; for (const [r, w, c] of [[25, 5, 'rgba(238,154,108,.5)'], [14, 5.5, 'rgba(238,128,96,.95)']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(40, 28, r, 0, 7); g.stroke(); } prop(g, 'day-point', 8, 21, 0.78, 0, 2); });
/** 비눗방울: 말풍선 안에 들어오는 크기로 */
defineProp('day-bubble', (g) => { prop(g, 'bubble', 22, 24, 0.58, 0, 2); });
/** 토닥여 재우기: 달과 쿨쿨 */
defineProp('day-lull', (g) => { prop(g, 'day-moon', -6, 8, 0.94, 0, 2); prop(g, 'zzz', 74, 34, 1.9, 0, 2); });
/** 모두: 나란한 세 얼굴 */
defineProp('day-all', (g) => { prop(g, 'day-face', 24, 2, 0.52, 0, 2); prop(g, 'day-face', 0, 40, 0.52, 0, 2); prop(g, 'day-face', 48, 40, 0.52, 0, 2); });
