// butterfly.ts — 가끔 마을을 지나가는 나비. 판다 코끝에 앉기도 한다.
import { spline, type Ctx } from '../panda/paint';
import { brush } from './art';
import type { Entity, World } from './world';

const { sin, cos, abs } = Math;
export class Butterfly implements Entity {
  gone = false; sortY = 5000; private t = Math.random() * 9; private vx = 0; private vy = 0; private rest = false; private goal: { x: number; y: number };
  constructor(public x: number, public y: number, private k = 0.8) { this.goal = { x, y }; }
  /** (x, y)로 팔랑팔랑. 가까워지면 true */
  fly(x: number, y: number) { this.rest = false; this.goal = { x, y }; return Math.hypot(x - this.x, y - this.y) < 16; }
  /** 앉아서 날개만 접었다 편다 */
  sit(x: number, y: number) { this.rest = true; this.x = x; this.y = y; this.vx = this.vy = 0; }
  leave() { this.fly(this.x + (Math.random() < 0.5 ? -900 : 900), this.y - 700); this.away = 5; }
  private away = 0;
  update(dt: number) {
    this.t += dt; if (this.away > 0 && (this.away -= dt) <= 0) this.gone = true; if (this.rest) return;
    const dx = this.goal.x - this.x, dy = this.goal.y - this.y, d = Math.hypot(dx, dy) || 1, v = Math.min(this.away ? 230 : 150, d * 2.2); this.vx += ((dx / d) * v - this.vx) * dt * 2.6; this.vy += ((dy / d) * v - this.vy) * dt * 2.6;
    const f = Math.min(1, d / 60); this.x += (this.vx + sin(this.t * 3.1) * 46 * f) * dt; this.y += (this.vy + sin(this.t * 5.3) * 74 * f) * dt;
  }
  draw(g: Ctx, _w: World) {
    const open = this.rest ? 0.3 + 0.7 * abs(cos(this.t * 1.7)) : 0.25 + 0.75 * abs(sin(this.t * 13)); g.save(); g.translate(this.x, this.y); g.scale(this.k, this.k); g.rotate(this.rest ? 0.1 : clampTilt(this.vx));
    for (const s of [-1, 1]) { g.save(); g.scale(s * open, 1); brush(g, 'bf-u', () => spline([[1, 0], [6, -14], [20, -20], [27, -10], [18, 1]], 1.6), [246, 178, 120], { line: 0.5, vol: 0.5, wash: 0.8 }); brush(g, 'bf-d', () => spline([[1, 0], [16, 1], [20, 11], [11, 17], [3, 9]], 1.6), [250, 206, 136], { line: 0.5, vol: 0.5, wash: 0.8 }); g.restore(); }
    g.fillStyle = 'rgba(96,72,64,.9)'; g.beginPath(); g.ellipse(0, 1, 2.2, 9, 0, 0, 7); g.fill(); g.restore();
  }
}
const clampTilt = (v: number) => Math.max(-0.4, Math.min(0.4, v / 300));
