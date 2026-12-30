// scene.js — 쇼케이스용 수채화 풀밭 (한 번 굽고 재사용)
import { bake, resample, spline, rng, lerp, wash, trace, css, puff } from './paint.js';
export function meadow(w, h, { ground = 0.72, seed = 1, res = 1.5, flowers = 1, hills = true } = {}) {
  const c = document.createElement('canvas'); c.width = w * res; c.height = h * res; const g = c.getContext('2d'); g.scale(res, res);
  const r = rng(seed), gy = h * ground, m = 16;
  const wobble = (x0, y0, x1, y1, a) => { const p = []; const e = (ax, ay, bx, by, n) => { for (let i = 0; i < n; i++) { const t = i / n; p.push([lerp(ax, bx, t) + wash(i * 23 + seed * 9, ay) * a, lerp(ay, by, t) + wash(ax + seed * 7, i * 23) * a]); } }; e(x0, y0, x1, y0, 14); e(x1, y0, x1, y1, 7); e(x1, y1, x0, y1, 14); e(x0, y1, x0, y0, 7); return spline(p, 4); };
  const wet = (shapes, base, o = {}) => bake({ shapes, base, res, vol: 0, wash: 1.25, rim: 0.9, strokes: 0.06, strokeLen: 26, flow: () => 0.1, seed: seed + (o.s || 0), rimTint: [0.9, 0.9, 0.82], ...o }).draw(g);
  // 하늘 물칠
  const sheet = wobble(m, m, w - m, h - m, 7);
  wet([sheet], [243, 240, 222], { s: 1, paint: (q) => { puff(q, w * 0.3, h * 0.2, w * 0.4, h * 0.35, [214, 230, 226], 0.8); puff(q, w * 0.82, h * 0.25, w * 0.35, h * 0.3, [252, 226, 204], 0.7); } });
  g.save(); trace(g, sheet); g.clip();
  if (hills) wet([spline([[m + 4, gy + 30], [m + 6, gy - 44], [w * 0.2, gy - 72], [w * 0.42, gy - 40], [w * 0.62, gy - 66], [w * 0.84, gy - 84], [w - m - 6, gy - 50], [w - m - 4, gy + 30]], 4)], [222, 230, 202], { s: 2 });
  wet([spline([[m + 2, h - m - 6], [m, gy + 6], [w * 0.25, gy - 12], [w * 0.55, gy - 4], [w * 0.8, gy - 14], [w - m, gy + 4], [w - m - 2, h - m - 6], [w * 0.7, h - m], [w * 0.3, h - m - 2]], 4)], [200, 215, 166], { s: 3, paint: (q) => puff(q, w / 2, h, w * 0.6, h * 0.24, [176, 199, 142], 0.7) });
  g.restore();
  // 풀포기와 들꽃
  g.lineCap = 'round';
  const n = Math.round(w / 13);
  for (let i = 0; i < n; i++) { const x = lerp(m + 14, w - m - 14, r()), y = lerp(gy + 2, h - m - 12, r()), k = 0.6 + (y - gy) / (h - gy) * 0.7; for (let j = 0; j < 4; j++) { const a = (j - 1.5) * 0.28 + (r() - 0.5) * 0.2, L = (8 + r() * 9) * k; g.strokeStyle = css([128 + r() * 30, 158 + r() * 22, 98], 0.35 + r() * 0.3); g.lineWidth = 1.4 * k; g.beginPath(); g.moveTo(x + j * 1.5, y); g.quadraticCurveTo(x + j * 1.5 + a * L * 0.3, y - L * 0.6, x + j * 1.5 + a * L, y - L); g.stroke(); } }
  for (let i = 0; i < n * 0.28 * flowers; i++) { const x = lerp(m + 20, w - m - 20, r()), y = lerp(gy + 12, h - m - 14, r()), col = [[255, 250, 240], [250, 206, 190], [250, 226, 158]][(r() * 3) | 0]; for (let j = 0; j < 5; j++) { const a = j * 1.257 + r() * 0.3; g.fillStyle = css(col, 0.9); g.beginPath(); g.ellipse(x + Math.cos(a) * 2.7, y + Math.sin(a) * 2.2, 2.3, 1.7, a, 0, 7); g.fill(); } g.fillStyle = 'rgba(226,172,92,.95)'; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill(); }
  return { draw: (ctx) => ctx.drawImage(c, 0, 0, w, h) };
}
// 표정 액자용 둥근 물감 얼룩
export function blob(R, color, seed, res) { const p = []; for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, q = R * (1 + wash(i * 17, seed * 40) * 0.035); p.push([Math.cos(a) * q, Math.sin(a) * q]); } return { sp: bake({ shapes: [spline(p, 3)], base: color, res, vol: 0, wash: 2.2, rim: 0.9, strokes: 0.1, seed, rimTint: [0.9, 0.86, 0.8] }), poly: spline(p, 3) }; }

// 화면 끝까지 차는 풍경(제안서 표지). 부드러운 그림이라 낮은 해상도로 구워도 티가 나지 않는다.
export function landscape(w, h, { ground = 0.62, seed = 3, res = 1, grove = true } = {}) {
  const c = document.createElement('canvas'); c.width = w * res; c.height = h * res; const g = c.getContext('2d'); g.scale(res, res); g.lineCap = 'round';
  const r = rng(seed), gy = h * ground, wet = (pts, base, o = {}) => bake({ shapes: [spline(pts, 6)], base, res, vol: 0, wash: 1.3, rim: 0.7, strokes: 0.04, strokeLen: 30, flow: () => 0.1, rimTint: [0.93, 0.94, 0.88], ...o }).draw(g);
  wet([[-40, -40], [w / 2, -44], [w + 40, -40], [w + 40, h + 40], [w / 2, h + 44], [-40, h + 40]], [226, 238, 236], { seed: 1, paint: (q) => { puff(q, w * 0.25, h * 0.1, w * 0.5, h * 0.4, [200, 226, 232], 0.9); puff(q, w * 0.85, h * 0.3, w * 0.5, h * 0.4, [255, 228, 204], 0.95); puff(q, w * 0.3, gy, w * 0.6, h * 0.2, [255, 246, 222], 0.8); } });
  wet([[-40, gy + 80], [-40, gy - h * 0.13], [w * 0.16, gy - h * 0.2], [w * 0.4, gy - h * 0.09], [w * 0.62, gy - h * 0.16], [w * 0.86, gy - h * 0.22], [w + 40, gy - h * 0.12], [w + 40, gy + 80]], [206, 222, 190], { seed: 2 });
  if (grove) { // 멀리 보이는 대나무 숲
    const stalk = (x, k) => { const top = gy - h * (0.42 + r() * 0.2) * k, sway = (r() - 0.5) * 26, col = [150 + r() * 26, 184 + r() * 18, 128 + r() * 20]; let y = gy + 10, px = x; const seg = 34 + r() * 14; while (y > top) { const ny = y - seg, nx = x + sway * ((gy - ny) / h); g.strokeStyle = css(col, 0.5); g.lineWidth = 7 * k; g.beginPath(); g.moveTo(px, y - 1.5); g.lineTo(nx, ny + 1.5); g.stroke(); if (r() < 0.75) for (let i = 0; i < 3; i++) { const a = (r() < 0.5 ? 0.35 : 2.8) + (r() - 0.5) * 0.9, L = 20 + r() * 16; g.fillStyle = css([140 + r() * 30, 182 + r() * 16, 116], 0.42); g.beginPath(); g.ellipse(nx + Math.cos(a) * L * 0.6, ny + Math.sin(a) * L * 0.6, L * 0.55, 3.6, a, 0, 7); g.fill(); } y = ny; px = nx; } };
    const n = Math.max(4, Math.round(w / 110)); for (let i = 0; i < n; i++) { stalk(w * (0.01 + 0.2 * (i / n)) , 0.8 + r() * 0.35); stalk(w * (0.99 - 0.2 * (i / n)), 0.8 + r() * 0.35); }
  }
  wet([[-40, h + 40], [-40, gy + 4], [w * 0.22, gy - 12], [w * 0.52, gy + 2], [w * 0.8, gy - 12], [w + 40, gy + 2], [w + 40, h + 40], [w / 2, h + 44]], [196, 214, 160], { seed: 3, paint: (q) => puff(q, w / 2, h, w * 0.7, h * 0.3, [172, 198, 136], 0.8) });
  const n = Math.round(w / 9);
  for (let i = 0; i < n; i++) { const x = r() * w, y = lerp(gy + 6, h, r()), k = 0.6 + (y - gy) / (h - gy) * 0.9; for (let j = 0; j < 4; j++) { const a = (j - 1.5) * 0.28 + (r() - 0.5) * 0.2, L = (8 + r() * 9) * k; g.strokeStyle = css([128 + r() * 30, 160 + r() * 22, 98], 0.3 + r() * 0.3); g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(x + j * 1.5, y); g.quadraticCurveTo(x + j * 1.5 + a * L * 0.3, y - L * 0.6, x + j * 1.5 + a * L, y - L); g.stroke(); } }
  for (let i = 0; i < n * 0.3; i++) { const x = r() * w, y = lerp(gy + 14, h - 6, r()), k = 0.7 + (y - gy) / (h - gy) * 0.7, col = [[255, 250, 240], [250, 206, 190], [250, 226, 158]][(r() * 3) | 0]; for (let j = 0; j < 5; j++) { const a = j * 1.257; g.fillStyle = css(col, 0.92); g.beginPath(); g.ellipse(x + Math.cos(a) * 2.9 * k, y + Math.sin(a) * 2.4 * k, 2.4 * k, 1.8 * k, a, 0, 7); g.fill(); } g.fillStyle = 'rgba(226,172,92,.95)'; g.beginPath(); g.arc(x, y, 1.5 * k, 0, 7); g.fill(); }
  return { draw: (ctx) => ctx.drawImage(c, 0, 0, w, h) };
}
