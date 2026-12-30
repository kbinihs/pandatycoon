// camera.ts — 세로 화면에서는 마을의 일부를 크게, 가로 화면에서는 마을의 4분의 3쯤을 보여 준다. 앞줄 판다의 발이 늘 도구 줄 바로 위에 오게 맞춘다.
import { VIEW } from '../game/tuning';
import { clamp, smooth } from '../panda/paint';
import { PAINTED, WORLD } from './layout';

/** 위쪽 표시와 아래쪽 도구 줄이 차지하는 높이(px) */
const barsOf = (w: number, h: number) => (h > w ? (w < 600 ? 230 : 190) : h < 480 ? 112 : 170);
/** 화면 크기에 맞는 기본 배율 */
export function baseZoom(w: number, h: number) {
  const units = h > w ? Math.max(300, VIEW.tall + (w - 390) * VIEW.tallPer) : VIEW.wide;
  return Math.max(Math.min(w / units, (h - barsOf(w, h)) / VIEW.stage), w / (PAINTED.x1 - PAINTED.x0));
}
interface Pose { x: number; y: number; z: number }
export class Camera {
  w = 1; h = 1; dpr = 1; x = WORLD.w / 2; y = 500; zoom = 1; base = 1;
  private vx = 0; private goalX: number | null = null; private close: { from: Pose; to: Pose; t: number; sec: number; back: boolean } | null = null; private home: Pose | null = null;
  /** 아래쪽 도구 줄·쟁반이 가리는 높이(px). 발이 그 바로 위에 오도록 마을이 부드럽게 오르내린다 */
  floor = VIEW.floorMin; private floorGoal = VIEW.floorMin;
  /** 위쪽 표시가 시작하는 높이와, 제목과 도장 사이 빈칸의 가운데(px) */ inset = { top: 10, gap: 330 };
  /** 밤하늘에서 달이 뜨는 화면 자리(px). 제목·도장·잎 개수가 없는 빈 하늘 */
  get moon() { const { w, h, inset: i } = this; return h > w ? (w < 600 ? { x: 36, y: i.top + 90, r: 21 } : { x: w * 0.2, y: i.top + 128, r: 38 }) : { x: i.gap, y: i.top + (h < 480 ? 24 : 32), r: h < 480 ? 19 : 25 }; }
  /** 도구 줄·쟁반만의 높이(px) */
  bar = 0;
  setFloor(px: number, now = false) { this.bar = px; const tall = this.h > this.w, top = tall && this.w < 600 ? 122 : 64, slack = this.h - top - px - (VIEW.stage + (tall ? 0 : VIEW.house)) * this.base; // 쟁반이 열리면 틈부터 줄여 뒷줄 귀와 지붕이 잘리지 않게 한다
    this.floorGoal = clamp(px + VIEW.floorGap + clamp(slack * 0.6, 0, VIEW.floorAir), VIEW.floorMin, Math.max(VIEW.floorMin, this.h * VIEW.floorMax)); if (now) this.floor = this.floorGoal; if (now && !this.home) this.settle(); }
  resize(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.dpr = dpr; this.base = baseZoom(w, h); if (!this.home) { this.zoom = this.base; this.settle(); } else { this.home = null; this.close = null; this.zoom = this.base; this.settle(); } }
  get viewW() { return this.w / this.zoom; }
  /** 옆으로 밀 수 있는지. 마을이 한눈에 다 들어오면(가로 아이폰) 밀지 않는다 */
  get pannable() { return this.w / this.base < WORLD.w - 4; }
  get closeUp() { return !!this.home; }
  private limit(x: number) { const half = this.w / this.base / 2; return half * 2 >= WORLD.w ? WORLD.w / 2 : clamp(x, half, WORLD.w - half); }
  private settle() { this.x = this.limit(this.x); this.y = this.groundY; }
  private get groundY() { return VIEW.foot - (this.h / 2 - this.floor) / this.base; }
  drag(dxPx: number) { if (this.home || !this.pannable) return; this.goalX = null; this.x = this.limit(this.x - dxPx / this.zoom); }
  fling(vPx: number) { if (!this.home && this.pannable) this.vx = clamp(-vPx / this.zoom, -1800, 1800); }
  stop() { this.vx = 0; }
  /** 옆으로 부드럽게 옮겨 (x)를 보여 준다 */
  pans = 0;
  panTo(x: number, now = false) { this.pans++; if (now) { this.x = this.limit(x); this.goalX = null; } else this.goalX = this.limit(x); this.vx = 0; }
  /** face 부터 other 까지가 화면 안쪽에 머물 만큼만 옮긴다. 다 못 담으면 face 쪽을 보여 준다 */
  keep(face: number, other: number, margin: number) { if (this.home || !this.pannable) return; const half = Math.max(10, this.viewW / 2 - margin), now = this.goalX ?? this.x, to = clamp(clamp(now, other - half, other + half), face - half, face + half); if (Math.abs(to - (this.goalX ?? this.x)) > 1) { this.goalX = this.limit(to); this.vx = 0; } }
  /** 지금 화면 안에 보이는 곳인지 */
  sees(x: number, margin = 0) { const half = this.viewW / 2; return x > this.x - half + margin && x < this.x + half - margin; }
  /** 가까이 당기기. release 로 돌아온다 */
  focus(x: number, y: number, zoom: number, sec = 0.9) { this.home ??= { x: this.x, y: this.y, z: this.zoom }; this.close = { from: { x: this.x, y: this.y, z: this.zoom }, to: { x, y, z: zoom }, t: 0, sec, back: false }; }
  release(sec = 0.8) { if (this.home) this.close = { from: { x: this.x, y: this.y, z: this.zoom }, to: this.home, t: 0, sec, back: true }; }
  update(dt: number) {
    const c = this.close; if (Math.abs(this.floorGoal - this.floor) > 0.3) { this.floor += (this.floorGoal - this.floor) * (1 - Math.exp(-dt * 9)); if (!this.home) this.y = this.groundY; else this.home.y = this.groundY; } else if (this.floor !== this.floorGoal) { this.floor = this.floorGoal; if (!this.home) this.y = this.groundY; }
    if (c) { c.t = Math.min(1, c.t + dt / c.sec); const e = smooth(0, 1, c.t); this.x = c.from.x + (c.to.x - c.from.x) * e; this.y = c.from.y + (c.to.y - c.from.y) * e; this.zoom = c.from.z * (c.to.z / c.from.z) ** e; if (c.t >= 1) { this.close = null; if (c.back) { this.home = null; this.zoom = this.base; this.settle(); } } return; }
    if (this.home) return;
    if (this.goalX !== null) { this.x += (this.goalX - this.x) * (1 - Math.exp(-dt * 4.5)); if (Math.abs(this.goalX - this.x) < 0.5) { this.x = this.goalX; this.goalX = null; } }
    if (Math.abs(this.vx) > 4) { this.x = this.limit(this.x + this.vx * dt); this.vx *= Math.exp(-dt * 4.2); } else this.vx = 0;
  }
  apply(ctx: CanvasRenderingContext2D) { const z = this.zoom * this.dpr; ctx.setTransform(z, 0, 0, z, Math.round((this.w / 2 - this.x * this.zoom) * this.dpr), Math.round((this.h / 2 - this.y * this.zoom) * this.dpr)); }
  toWorld(px: number, py: number) { return { x: this.x + (px - this.w / 2) / this.zoom, y: this.y + (py - this.h / 2) / this.zoom }; }
  toScreen(x: number, y: number) { return { x: (x - this.x) * this.zoom + this.w / 2, y: (y - this.y) * this.zoom + this.h / 2 }; }
}
