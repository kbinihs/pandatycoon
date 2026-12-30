// fx.ts — 하트·별·음표처럼 잠깐 떠올랐다 사라지는 것들
import { CENTERED, prop } from './art';
import type { Ctx } from '../panda/paint';

interface Bit { id: string; x: number; y: number; vx: number; vy: number; g: number; k: number; t: number; life: number; sway: number; spin: number; seed: number }
export interface BurstOpts { n?: number; /** 크기 */ k?: number; /** 퍼지는 폭 */ spread?: number; /** 떠오르는 빠르기 */ rise?: number; life?: number; /** 하나씩 늦게(초) */ stagger?: number; /** 아래로 떨어지는 힘 */ gravity?: number }
export class Fx {
  private bits: Bit[] = [];
  /** id: 소품 이름(heart, star, spark, note …). (x, y)는 마을 좌표 */
  burst(id: string, x: number, y: number, { n = 3, k = 0.8, spread = 40, rise = 42, life = 1.5, stagger = 0.13, gravity = 0 }: BurstOpts = {}) {
    if (this.bits.length > 90) return;
    for (let i = 0; i < n; i++) { const r = Math.random; this.bits.push({ id, x: x + (r() - 0.5) * spread, y: y + (r() - 0.5) * spread * 0.3, vx: (r() - 0.5) * spread * (gravity ? 2.4 : 0.35), vy: -rise * (0.8 + r() * 0.5), g: gravity, k: k * (0.75 + r() * 0.5), t: -i * stagger, life: life * (0.85 + r() * 0.3), sway: gravity ? 0 : 7, spin: (r() - 0.5) * (gravity ? 5 : 0.5), seed: r() * 6 }); }
  }
  update(dt: number) { for (const b of this.bits) { b.t += dt; if (b.t > 0) { b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; } } this.bits = this.bits.filter((b) => b.t < b.life); }
  draw(ctx: Ctx) {
    for (const b of this.bits) {
      if (b.t < 0) continue; const u = b.t / b.life, pop = Math.min(1, u * 6), k = b.k * (pop < 1 ? pop * (1.5 - 0.5 * pop) : 1), off = CENTERED.has(b.id) ? 0 : -50 * k;
      ctx.save(); ctx.globalAlpha = Math.min(1, (1 - u) * 2.4); ctx.translate(b.x + Math.sin(b.t * 3 + b.seed) * b.sway, b.y); ctx.rotate(Math.sin(b.t * 2 + b.seed) * 0.22 + b.spin * b.t); prop(ctx, b.id, off, off, k, 0, 2); ctx.restore();
    }
  }
}
