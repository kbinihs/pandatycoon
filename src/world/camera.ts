// camera.ts — 세로 화면에서는 마을의 일부를 크게, 가로 화면에서는 마을 전체를 보여 준다.
import { clamp, smooth } from '../panda/paint';
import { WORLD } from './layout';

export const baseZoom = (w: number, h: number) => (h > w ? h / 800 : Math.max(Math.min(w / WORLD.w, h / 560), h / 900));
interface Pose { x: number; y: number; z: number }
export class Camera {
  w = 1; h = 1; dpr = 1; x = WORLD.w / 2; y = 500; zoom = 1; base = 1;
  private vx = 0; private goalX: number | null = null; private close: { from: Pose; to: Pose; t: number; sec: number; back: boolean } | null = null; private home: Pose | null = null;
  resize(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.dpr = dpr; this.base = baseZoom(w, h); if (!this.home) { this.zoom = this.base; this.settle(); } else { this.home = null; this.close = null; this.zoom = this.base; this.settle(); } }
  get viewW() { return this.w / this.zoom; }
  /** 옆으로 밀 수 있는지(세로 화면) */
  get pannable() { return this.w / this.base < WORLD.w - 4; }
  get closeUp() { return !!this.home; }
  private limit(x: number) { const half = this.w / this.base / 2; return half * 2 >= WORLD.w ? WORLD.w / 2 : clamp(x, half, WORLD.w - half); }
  private settle() { this.x = this.limit(this.x); this.y = WORLD.bottom - this.h / this.base / 2; }
  drag(dxPx: number) { if (this.home || !this.pannable) return; this.goalX = null; this.x = this.limit(this.x - dxPx / this.zoom); }
  fling(vPx: number) { if (!this.home && this.pannable) this.vx = clamp(-vPx / this.zoom, -1800, 1800); }
  stop() { this.vx = 0; }
  /** 옆으로 부드럽게 옮겨 (x)를 보여 준다 */
  panTo(x: number, now = false) { if (now) { this.x = this.limit(x); this.goalX = null; } else this.goalX = this.limit(x); this.vx = 0; }
  /** 지금 화면 안에 보이는 곳인지 */
  sees(x: number, margin = 0) { const half = this.viewW / 2; return x > this.x - half + margin && x < this.x + half - margin; }
  /** 가까이 당기기. release 로 돌아온다 */
  focus(x: number, y: number, zoom: number, sec = 0.9) { this.home ??= { x: this.x, y: this.y, z: this.zoom }; this.close = { from: { x: this.x, y: this.y, z: this.zoom }, to: { x, y, z: zoom }, t: 0, sec, back: false }; }
  release(sec = 0.8) { if (this.home) this.close = { from: { x: this.x, y: this.y, z: this.zoom }, to: this.home, t: 0, sec, back: true }; }
  update(dt: number) {
    const c = this.close;
    if (c) { c.t = Math.min(1, c.t + dt / c.sec); const e = smooth(0, 1, c.t); this.x = c.from.x + (c.to.x - c.from.x) * e; this.y = c.from.y + (c.to.y - c.from.y) * e; this.zoom = c.from.z * (c.to.z / c.from.z) ** e; if (c.t >= 1) { this.close = null; if (c.back) { this.home = null; this.zoom = this.base; this.settle(); } } return; }
    if (this.home) return;
    if (this.goalX !== null) { this.x += (this.goalX - this.x) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(this.goalX - this.x) < 0.5) { this.x = this.goalX; this.goalX = null; } }
    if (Math.abs(this.vx) > 4) { this.x = this.limit(this.x + this.vx * dt); this.vx *= Math.exp(-dt * 4.2); } else this.vx = 0;
  }
  apply(ctx: CanvasRenderingContext2D) { const z = this.zoom * this.dpr; ctx.setTransform(z, 0, 0, z, Math.round((this.w / 2 - this.x * this.zoom) * this.dpr), Math.round((this.h / 2 - this.y * this.zoom) * this.dpr)); }
  toWorld(px: number, py: number) { return { x: this.x + (px - this.w / 2) / this.zoom, y: this.y + (py - this.h / 2) / this.zoom }; }
  toScreen(x: number, y: number) { return { x: (x - this.x) * this.zoom + this.w / 2, y: (y - this.y) * this.zoom + this.h / 2 }; }
}
