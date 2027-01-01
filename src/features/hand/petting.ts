// petting.ts — 쓰다듬기를 알려 주는 손. 버튼을 누르면 손이 내려와 대신 쓰다듬고, 아직 익숙하지 않은 아이에게는 손 그림이 좌우로 움직이며 "여기를 문질러 봐" 하고 보여 준다.
import { clamp, defineSlice, HAND, lerp, PET, smooth, type Actor, type Ctx, type World } from '../../kit';
import type { Zone } from '../../panda/panda';
import { strokingHand } from './arms';

/** 아이가 스스로 문질러 쓰다듬은 횟수. 몇 번 해 보면 안내가 사라진다 */
export const learned = defineSlice('hand', { initial: () => ({ rubs: 0 }) });
export const needsHint = () => learned.get().rubs < PET.hintUntil;

const ORDER: Zone[] = ['head', 'cheek', 'belly', 'back'];
interface Palm { /** 손바닥 가운데(마을 좌표) */ x: number; y: number; /** 손목이 들린 정도 */ rot: number }
/** 그 부위를 털결 따라 쓸어내리는 길. u 0에서 시작해 1까지. side: 손이 들어오는 쪽(오른쪽 1). 눈·코·입에는 손끝이 닿지 않는다 */
function pathOf(a: Actor, zone: Zone, side: -1 | 1, u: number, size: number): Palm {
  const h = a.head, f = a.figure(), out = 0.8 + (46 * size) / h.r, round = (deg: number, k: number) => ({ x: h.x + side * Math.cos((deg * Math.PI) / 180) * h.r * k, y: h.y + Math.sin((deg * Math.PI) / 180) * h.r * k * 0.9 });
  if (a.newborn) return { x: a.x + side * lerp(-10, 14, u), y: a.y - 62 * a.k, rot: lerp(0.3, 0.16, u) };
  if (zone === 'head') return { ...round(lerp(-108, -66, u), 1), rot: lerp(0.34, 0.16, u) }; if (zone === 'cheek') return { ...round(lerp(-4, 34, u), out), rot: lerp(-0.16, -0.3, u) };
  if (a.panda.lying) return { x: a.x + side * lerp(-0.1, 0.16, u) * f.bw, y: f.by - f.bh * lerp(0.5, 0.36, u), rot: lerp(0.26, 0.12, u) };
  return zone === 'belly' ? { x: a.x + side * f.bw * lerp(0.24, 0.3, u), y: a.y - f.bh * lerp(0.66, 0.42, u), rot: lerp(-0.14, -0.3, u) } : { x: a.x + side * f.bw * lerp(0.74, 0.92, u), y: a.y - f.bh * lerp(1.08, 0.8, u), rot: lerp(0.02, -0.2, u) };
}
export class Petting {
  /** 버튼으로 쓰다듬는 중인 판다 */
  a: Actor | null = null; private t = 0; private zone: Zone = 'head'; private turn = new Map<string, number>(); private hint: { a: Actor; t: number } | null = null; private show = 0; /** 지금 그리는 손. 서서히 사라지는 동안에도 마지막 자리와 각도를 지킨다 */ private palm: Palm = { x: 0, y: 0, rot: 0 }; private side: -1 | 1 = 1; private small = false;
  /** rub: 한 번 문지른 만큼의 반응을 부탁한다 */
  constructor(private w: World, private rub: (a: Actor, zone: Zone, x: number, y: number, px: number) => void) {}
  /** 손이 내려와 쓰다듬는다. 누를 때마다 다른 곳(머리 → 볼 → 배 → 등) */
  start(a: Actor) { const n = this.turn.get(a.id) ?? 0; this.turn.set(a.id, n + 1); this.a = a; this.t = 0; this.zone = a.newborn ? 'back' : ORDER[n % 4]; this.hint = null; a.hush(); a.attend(PET.auto + 1.4); this.aim(a); this.palm = pathOf(a, this.zone, this.side, 0, this.size); }
  /** 손이 들어올 쪽. 누웠으면 머리 쪽, 화면 오른쪽 끝에 있으면 왼쪽에서, 그 밖에는 오른손 */
  private get size() { return (this.small ? PET.handBaby : PET.hand) / Math.max(0.9, this.w.camera.zoom) ** 0.5; }
  private aim(a: Actor) { const c = this.w.camera; this.small = a.newborn; this.side = a.panda.lying ? (a.head.x < a.x ? -1 : 1) : a.x > c.x + c.viewW * 0.24 ? -1 : 1; }
  /** 판다를 톡 누른 뒤: 머리를 내밀고 기다리며 손 그림이 좌우로 움직인다 */
  invite(a: Actor) { if (needsHint() && !a.asleep && !a.newborn) this.hint = { a, t: -PET.hintDelay }; }
  stop() { this.a = null; this.hint = null; }
  /** 안내가 떠 있는 동안에는 버튼도 남아 있어야 한다 */
  get inviting() { return !!this.hint; }
  tick(dt: number) {
    const a = this.a, h = this.hint; let on = false;
    if (a) {
      this.t += dt; if (this.t > PET.auto || a.hidden || a.carrier) { this.a = null; if (!a.hidden && !a.carrier) this.invite(a); }
      else { // 천천히 쓸어내리고, 살짝 들어 처음 자리로 돌아간다
        const p = (this.t / PET.stroke) % 1, down = smooth(0, 0.66, p), back = smooth(0.66, 1, p), q = pathOf(a, this.zone, this.side, down - back, this.size); a.hush(); on = this.t < PET.auto - 0.25; this.palm = { ...q, y: q.y - Math.sin(back * Math.PI) * 9 }; const { x, y } = q; if (this.t > 0.3) { this.rub(a, this.zone, x, y, (dt / (PET.auto - 0.3)) * HAND.pettedAt * PET.autoRub); } }
    } else if (h) {
      if (h.a.panda.reacting && h.t < 0) h.t = -PET.hintDelay; h.t += dt; if (h.t > PET.hint || h.a.hidden || h.a.carrier || this.w.busy || h.a.asleep) this.hint = null;
      else if (h.t > 0) { const sway = Math.sin(h.t * 3.6); h.a.hush(); if (h.t < dt * 2) this.aim(h.a); on = h.t < PET.hint - 0.3; this.palm = { ...pathOf(h.a, 'head', this.side, 0.5 + sway * this.side * 0.62, this.size), rot: 0.26 }; h.a.attend(0.4); h.a.panda.stroke(sway * 0.45, -0.7); if (h.t < dt * 2) h.a.express('cheery', PET.hint); }
    }
    if (on) this.clearAir(); this.show += ((on ? 1 : 0) - this.show) * (1 - Math.exp(-dt * 10));
  }
  /** 손과 소매가 지나는 자리에 뜬 이웃 판다의 말풍선은 거둔다 */
  private clearAir() {
    const { x, y, rot } = this.palm, k = this.size, s = this.side, bx = s * Math.cos(rot) * 190 * k, by = -Math.sin(rot) * 190 * k, x0 = x - s * 46 * k; for (const o of this.w.actors) { if (o.hidden || o.carrier) continue; const q = this.w.bubbleAt(o); if (!q) continue; const cx = q.x + (q.right ? 26 : -26) - x0, cy = q.y - 34 - y, u = clamp((cx * bx + cy * by) / (bx * bx + by * by)); if (Math.hypot(cx - bx * u, cy - by * u) < 32 + 44 * k) o.hush(); }
  }
  draw(g: Ctx) {
    const e = this.show; if (e < 0.03) return; const k = this.size, live = !!this.a, { x, y, rot } = this.palm;
    if (!live && this.hint) { g.save(); g.globalAlpha = e * 0.85; g.strokeStyle = 'rgba(255,253,246,.95)'; g.lineWidth = 5; g.lineCap = 'round'; const o = this.hint.a.head, s = { x: o.x, y: o.y - o.r * 0.8, w: o.r * 0.42 }; for (const d of [-1, 1]) { const u = clamp(Math.sin(this.hint.t * 3.6) * d); g.globalAlpha = e * (0.35 + 0.6 * u); for (const q of [1.5, 1.85]) { g.beginPath(); g.arc(s.x, s.y + 40, s.w * q + 18, d > 0 ? -0.75 : Math.PI + 0.45, d > 0 ? -0.45 : Math.PI + 0.75); g.stroke(); } } g.restore(); }
    strokingHand(g, x + this.side * (1 - e) * 34, y - (1 - e) * 16, rot, k, this.side, smooth(0, 0.6, e));
  }
}
