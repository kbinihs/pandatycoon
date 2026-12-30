// nurse.ts — 갓난아기에게 젖병 물리기. 포대기에 누워 있어도, 엄마 품에 안겨 있어도 된다.
import { bus, clamp, smooth, type Actor, type Ctx, type World } from '../../kit';
import { drawFood } from './art';

interface Bottle { a: Actor; t: number; /** 지금까지 빤 횟수 */ sucks: number }
const SEC = 4.6;
export class Nursery {
  private list: Bottle[] = [];
  constructor(private w: World, private done: (a: Actor) => void) { w.onTick((dt) => this.tick(dt)); w.onDraw('over', (g) => { for (const b of this.list) this.draw(g, b); }); }
  drinking(a: Actor) { return this.list.some((b) => b.a === a); }
  start(a: Actor) { if (this.drinking(a)) return; this.list.push({ a, t: 0, sucks: 0 }); a.panda.react('squeak'); if (a.carrier) a.carrier.express('tender', SEC); }
  private tick(dt: number) {
    for (const b of this.list) { b.t += dt; if (b.t > 0.5 && b.t < SEC - 0.5) { b.a.panda.squeak = 0.3 + 0.22 * Math.sin(b.t * 11); const n = Math.floor((b.t * 11) / (2 * Math.PI)); if (n > b.sucks) { b.sucks = n; bus.emit('sfx', { name: n % 3 ? 'chew-milk' : 'swallow-milk', panda: b.a.id }); } /* 입이 오물거리는 박자에 맞춘다 */ } if (b.t >= SEC && this.w.actors.includes(b.a)) { b.a.panda.react('squeak'); this.done(b.a); } }
    this.list = this.list.filter((b) => b.t < SEC && this.w.actors.includes(b.a));
  }
  /** 아기 입의 자리와 보는 쪽(마을 좌표) */
  mouth(a: Actor) {
    const c = a.carrier; if (!c) { const s = a.panda.scale * a.k, d = a.panda.dir > 0 ? 1 : -1; return { x: a.x + d * 50 * s, y: a.y - 17 * s, s, d, up: -1 }; }
    const s = c.panda.scale * c.k, i = c.panda.babies.indexOf(a.panda), q = c.panda.compose().places.find((p) => p.slot === 'baby' + i); if (!q) return null; const u = -50 * q.sx, v = -17 * q.sy, r = q.rot; return { x: c.x + (q.x + u * Math.cos(r) - v * Math.sin(r)) * s, y: c.y + (q.y + u * Math.sin(r) + v * Math.cos(r)) * s, s: s * 0.8, d: q.sx > 0 ? -1 : 1, up: 1 };
  }
  private draw(g: Ctx, b: Bottle) {
    const m = this.mouth(b.a); if (!m) return; const e = smooth(0, 0.45, b.t) * (1 - smooth(SEC - 0.4, SEC, b.t)), k = m.s * 0.95, wob = Math.sin(b.t * 11) * 1.2, level = clamp(Math.floor(((b.t - 0.7) / (SEC - 1.4)) * 4), 0, 3), rot = m.up < 0 ? m.d * -2.25 : m.d * -0.75;
    g.save(); g.globalAlpha = e; g.translate(m.x - Math.sin(rot) * (1 - e) * 30, m.y + wob * 0.5 - (1 - e) * 20); g.rotate(rot); g.scale(k, k); g.translate(0, 43); drawFood(g, 'milk', level); g.restore();
  }
}
