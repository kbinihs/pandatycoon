// bubble.ts — 그림 말풍선. 판다의 마음을 글 대신 그림 하나로 보여 준다.
import { Spring } from '../panda/spring';
import { css, type Ctx } from '../panda/paint';
import { CENTERED, prop } from './art';

export class Bubble {
  private s = new Spring(0, 3.6, 0.5); private left: number; private t = Math.random() * 6;
  constructor(readonly icon: string, sec: number) { this.left = sec; this.s.t = 1; }
  /** 어느 쪽에 띄울지. 뜰 때 한 번 정하고 바꾸지 않는다 */
  spot: { right: boolean; side: number } | null = null;
  get gone() { return this.left <= 0 && this.s.v < 0.05; }
  close() { this.left = 0; }
  update(dt: number) { this.t += dt; this.left -= dt; if (this.left <= 0) { this.s.t = 0; this.s.z = 1; this.s.f = 5; } this.s.step(dt); }
  /** (x, y)는 꼬리 끝. right면 오른쪽 위로 뻗는다 */
  draw(ctx: Ctx, x: number, y: number, k: number, right: boolean) {
    const s = Math.max(0, this.s.v) * k; if (s < 0.03) return; const d = right ? 1 : -1;
    ctx.save(); ctx.translate(x, y + Math.sin(this.t * 1.8) * 2); ctx.scale(s, s); ctx.fillStyle = 'rgba(255,253,246,.96)'; ctx.strokeStyle = 'rgba(150,120,104,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(d * 30, -40, 34, 30, 0, 0, 7); ctx.fill(); ctx.stroke(); for (const [u, v, r] of [[9, -10, 5.5], [2, -1, 3.2]]) { ctx.beginPath(); ctx.arc(d * u, v, r, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = css([255, 253, 246]); const c = CENTERED.has(this.icon), z = c ? 1.25 : 0.46; prop(ctx, this.icon, d * 30 + (c ? 0 : -50 * z), -40 + (c ? 0 : -50 * z), z, 0, 2, this.t); ctx.restore();
  }
}
