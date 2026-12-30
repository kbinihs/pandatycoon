// drop.ts — 날아가는 먹이와 땅에 놓인 먹이
import { clamp, FEED, GROUND, puff, rand, smooth, type Ctx, type Entity, type FoodId, type PandaId, type Spot, type World } from '../../kit';
import { drawFood } from './art';

/** 쟁반에 가리지 않는 가장 앞줄(마을 y) */
export function frontLine(w: World) { const top = document.querySelector('.bottom-bar')?.getBoundingClientRect().top ?? w.camera.h * 0.8; return clamp(w.camera.toWorld(0, top).y - 12, GROUND.y0 + 30, GROUND.y1); }
/** 화면 안으로. l, r은 몸이 왼쪽·오른쪽으로 뻗은 길이 */
export function inView(w: World, x: number, l: number, r = l) { const c = w.camera, lo = c.x - c.viewW / 2 + l + 6, hi = c.x + c.viewW / 2 - r - 6; return clamp(lo > hi ? (lo + hi) / 2 : clamp(x, lo, hi), GROUND.x0, GROUND.x1); }

export interface Toss { done: boolean }
/** 포물선으로 던진다. to는 움직이는 목표여도 된다. k는 닿을 때의 크기 */
export function toss(w: World, food: FoodId, from: Spot, to: () => Spot, k: number, sec = FEED.toss, high = 70): Toss {
  const s: Toss = { done: false }; let t = 0; const spin = rand(-1, 1) * 1.2;
  const e: Entity = { x: from.x, y: from.y, sortY: 3000, update(dt) { t += dt / sec; if (t >= 1) { s.done = true; e.gone = true; } }, draw(g) { const u = Math.min(1, t), q = to(), z = 0.95 + (k - 0.95) * u; g.save(); g.translate(from.x + (q.x - from.x) * u, from.y + (q.y - from.y) * u - Math.sin(u * Math.PI) * high); g.rotate(spin * (1 - u) * 2); g.scale(z, z); drawFood(g, food, 0); g.restore(); } };
  w.entities.push(e); return s;
}

/** 땅에 놓인 먹이 */
export class Dropped implements Entity {
  gone = false; r = 40; t = 0; /** 다시 살펴볼 때까지 */ wait: number = FEED.leftover; /** 이미 고개를 돌린 판다 */ no = new Set<PandaId>(); /** 가지러 오는 중 */ taken = false;
  private vy: number; private z: number; private vx: number; private rot = 0; private fade = 1;
  constructor(readonly food: FoodId, public x: number, public y: number, readonly level: number, readonly k: number, { z = 40, vx = 0, vy = 60 } = {}, private onTap?: (d: Dropped) => void) { this.z = z; this.vx = vx; this.vy = vy; }
  get landed() { return this.z <= 0 && Math.abs(this.vx) < 6; }
  tap() { this.onTap?.(this); return true; }
  update(dt: number) {
    this.t += dt; if (this.z > 0 || this.vy > 0) { this.vy -= 620 * dt; this.z += this.vy * dt; if (this.z <= 0) { this.z = 0; this.vy = this.vy < -90 ? -this.vy * 0.42 : 0; } }
    const s = this.vx * dt; this.x = clamp(this.x + s, GROUND.x0 - 30, GROUND.x1 + 30); this.rot += s / (26 * this.k); if (this.z <= 0) this.vx *= Math.exp(-dt * 3.4);
    if (this.t > 45 && !this.taken) { this.fade -= dt; if (this.fade <= 0) this.gone = true; }
  }
  draw(g: Ctx) { const lie = this.food === 'apple' || this.food === 'bread' ? 26 : 13; puff(g, this.x, this.y, 34 * this.k, 9 * this.k, [90, 104, 72], 0.4 * smooth(80, 0, this.z)); g.save(); g.globalAlpha = Math.max(0, this.fade); g.translate(this.x, this.y - this.z - lie * this.k); g.rotate(this.rot + (lie < 20 ? 1.35 : 0)); g.scale(this.k, this.k); drawFood(g, this.food, this.level); g.restore(); }
}
