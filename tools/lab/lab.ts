// 판다만 따로 보는 개발용 화면. tools/lab.cjs 가 연다.
import { Panda, PRESETS, type ExprName } from '../../src/panda';
interface Spec { p: keyof typeof PRESETS; age: number; pose?: string; expr?: ExprName; x: number; y: number; k: number; dir?: 1 | -1; babies?: number }
const c = document.querySelector('canvas')!, g = c.getContext('2d')!;
const make = (s: Spec, dpr: number) => { const q = new Panda(PRESETS[s.p], s.age, s.k * dpr * 1.05); if (s.expr) q.mood = s.expr; for (let i = 0; i < (s.babies ?? 0); i++) q.babies.push(new Panda(i ? PRESETS.hu : PRESETS.gom, 0, 1.2)); q.warm(1e9); q.babies.forEach((b) => b.warm(1e9)); if (s.pose) q.to(s.pose, { dir: s.dir ?? -1, sec: 0.12 }); return q; };
const api = {
  still(specs: Spec[], w: number, h: number, t = 1.2, dpr = 1) {
    c.width = w * dpr; c.height = h * dpr; g.scale(dpr, dpr); g.fillStyle = '#e3ebcf'; g.fillRect(0, 0, w, h); const t0 = performance.now(), ps = specs.map((s) => make(s, dpr)), ms = performance.now() - t0;
    for (let i = 0; i < t * 60; i++) ps.forEach((p) => { p.update(1 / 60); p.compose(); });
    ps.forEach((p, i) => p.draw(g, specs[i].x, specs[i].y, specs[i].k)); return { ms, mb: ps.reduce((a, p) => a + p.parts.bytes, 0) / 1e6, parts: ps.map((p) => p.parts.count) };
  },
  /** script: [시각, 할 일(코드)] 를 실행하며 step초마다 한 칸씩 찍는다 */
  strip(s: Spec, script: [number, string][], n: number, step: number, cell: number, cols: number, walk = 0) {
    c.width = cell * cols; c.height = cell * Math.ceil(n / cols); g.fillStyle = '#e3ebcf'; g.fillRect(0, 0, c.width, c.height); const q = make(s, 1); for (let i = 0; i < 30; i++) { q.update(1 / 60); q.compose(); } let t = 0; const todo = [...script];
    for (let i = 0; i < n; i++) {
      g.save(); g.beginPath(); g.rect((i % cols) * cell, ((i / cols) | 0) * cell, cell, cell); g.clip(); q.draw(g, (i % cols) * cell + s.x, ((i / cols) | 0) * cell + s.y, s.k); g.restore();
      const sub = Math.round(step * 60); for (let j = 0; j < sub; j++) { while (todo.length && todo[0][0] <= t) new Function('q', todo.shift()![1])(q); if (q.showing === 'walk') q.walked(walk / 60); q.update(1 / 60); q.compose(); t += 1 / 60; }
    }
  },
};
Object.assign(window, { api, ready: true });
