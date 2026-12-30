import { Panda, EXPR } from './panda.js';
import { PRESETS } from './dna.js';
import { meadow, blob } from './scene.js';
import { stats, trace } from './paint.js';

const dpr = Math.min(devicePixelRatio || 1, 2), W = 820, shot = new URLSearchParams(location.search).has('shot');
const rows = [];
function row(id, H, items, bg, after) {
  const c = document.getElementById(id); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d');
  const ps = items.map((s) => ({ ...s, panda: new Panda(PRESETS[s.p], { ...s, res: s.k * dpr * 1.1 }) }));
  const R = { c, visible: true, ps, step(dt) { ps.forEach((s) => s.panda.update(dt)); }, draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); bg && bg.draw(g);
    for (const s of ps) { g.save(); if (s.frame) { g.save(); g.translate(s.fx, s.fy); s.frame.sp.draw(g); trace(g, s.frame.poly); g.restore(); g.clip(); } s.panda.draw(g, s.x, s.y, s.k); g.restore(); } } };
  // 톡 건드리면 웃는다 (교감 반응의 최소 예시)
  c.addEventListener('pointerdown', (e) => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width; const s = ps.reduce((a, q) => (Math.abs((q.fx ?? q.x) - x) < Math.abs((a.fx ?? a.x) - x) ? q : a)), p = s.panda; const old = s.expr || 'calm'; p.setExpression('happy'); p.S.earL.d += 9; p.S.earR.d -= 9; p.S.wig.d += 9; p.S.leg.d += 7; clearTimeout(s.tm); s.tm = setTimeout(() => p.setExpression(old), 2200); });
  new IntersectionObserver((es) => es.forEach((q) => (R.visible = q.isIntersecting))).observe(c);
  rows.push(R);
}
// 1. 가족
row('family', 400, [
  { p: 'mom', age: 3, arms: 'eat', x: 146, y: 322, k: 0.7 },
  { p: 'dad', age: 3, x: 678, y: 322, k: 0.7 },
  { p: 'first', age: 1, x: 300, y: 348, k: 0.92, expr: 'curious' },
  { p: 'hu', age: 1, x: 536, y: 348, k: 0.92 },
  { p: 'gom', age: 1, x: 418, y: 362, k: 0.92 },
], meadow(W, 400, { seed: 4, res: dpr, ground: 0.68 }));
// 2. 성장
row('growth', 350, [
  { p: 'first', age: 0, x: 112, y: 300, k: 1.15 },
  { p: 'first', age: 1, x: 268, y: 302, k: 0.86 },
  { p: 'first', age: 2, x: 448, y: 304, k: 0.8 },
  { p: 'first', age: 3, x: 672, y: 306, k: 0.76, arms: 'eat' },
], meadow(W, 350, { seed: 9, res: dpr, ground: 0.76, hills: false }));
// 3. 표정
const cols = [[232, 226, 200], [250, 221, 200], [214, 218, 232], [210, 228, 206], [246, 214, 212]];
row('faces', 178, ['calm', 'happy', 'sleepy', 'curious', 'sulky'].map((e, i) => ({ p: 'gom', age: 1.15, expr: e, still: true, x: 90 + i * 160, y: 189, k: 0.84, fx: 90 + i * 160, fy: 92, frame: blob(74, cols[i], i + 2, dpr) })));
// 4. 포즈
row('poses1', 300, [
  { p: 'mom', age: 3, arms: 'eat', x: 158, y: 262, k: 0.68 },
  { p: 'hu', age: 1, pose: 'roll', expr: 'happy', x: 470, y: 262, k: 1.05 },
  { p: 'dad', age: 3, pose: 'back', x: 672, y: 262, k: 0.66 },
], meadow(W, 300, { seed: 14, res: dpr, ground: 0.72 }));
row('poses2', 270, [
  { p: 'first', age: 2, pose: 'walk', x: 250, y: 226, k: 0.95 },
  { p: 'gom', age: 1.4, pose: 'sleep', expr: 'asleep', x: 600, y: 228, k: 1.05 },
], meadow(W, 270, { seed: 23, res: dpr, ground: 0.70 }));

window.stats = stats; window.rows = rows;
window.advance = (sec) => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) rows.forEach((r) => r.step(1 / 60)); rows.forEach((r) => r.draw()); };
if (shot) { advance(1.2); window.ready = true; } else {
  let last = performance.now();
  const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; for (const r of rows) if (r.visible) { r.step(dt); r.draw(); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
