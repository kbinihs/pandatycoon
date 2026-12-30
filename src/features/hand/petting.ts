// petting.ts — 쓰다듬기를 알려 주는 손. 버튼을 누르면 손이 내려와 대신 쓰다듬고, 아직 익숙하지 않은 아이에게는 손 그림이 좌우로 움직이며 "여기를 문질러 봐" 하고 보여 준다.
import { clamp, defineSlice, PET, prop, smooth, type Actor, type Ctx, type World } from '../../kit';
import type { Zone } from '../../panda/panda';
import { pettingHand } from './arms';

/** 아이가 스스로 문질러 쓰다듬은 횟수. 몇 번 해 보면 안내가 사라진다 */
export const learned = defineSlice('hand', { initial: () => ({ rubs: 0 }) });
export const needsHint = () => learned.get().rubs < PET.hintUntil;

const ORDER: Zone[] = ['head', 'cheek', 'belly', 'back'];
/** 그 부위의 가운데(마을 좌표)와 문지르는 폭 */
export function spotOf(a: Actor, zone: Zone): { x: number; y: number; w: number } {
  const h = a.head, f = a.figure(), side = a.dir; if (a.newborn) return { x: a.x, y: a.y - 34 * a.k, w: 26 };
  if (zone === 'head') return { x: h.x, y: h.y - h.r * 0.8, w: h.r * 0.42 }; if (zone === 'cheek') return { x: h.x + h.r * 0.62, y: h.y + h.r * 0.36, w: h.r * 0.24 };
  if (a.panda.lying) return { x: a.x, y: f.by, w: f.bw * 0.4 }; return zone === 'belly' ? { x: a.x, y: a.y - f.bh * 0.62, w: f.bw * 0.34 } : { x: a.x + side * f.bw * 0.76, y: a.y - f.bh * 1.05, w: f.bw * 0.16 };
}
export class Petting {
  /** 버튼으로 쓰다듬는 중인 판다 */
  a: Actor | null = null; private t = 0; private zone: Zone = 'head'; private turn = new Map<string, number>(); private px = 0; private hint: { a: Actor; t: number } | null = null; private show = 0; private at = { x: 0, y: 0 };
  /** rub: 한 번 문지른 만큼의 반응을 부탁한다 */
  constructor(private w: World, private rub: (a: Actor, zone: Zone, x: number, y: number, px: number) => void) {}
  /** 손이 내려와 쓰다듬는다. 누를 때마다 다른 곳(머리 → 볼 → 배 → 등) */
  start(a: Actor) { const n = this.turn.get(a.id) ?? 0; this.turn.set(a.id, n + 1); this.a = a; this.t = 0; this.zone = a.newborn ? 'back' : ORDER[n % 4]; this.hint = null; a.attend(PET.auto + 1.4); const s = spotOf(a, this.zone); this.at = { x: s.x, y: s.y }; this.px = s.x; }
  /** 판다를 톡 누른 뒤: 머리를 내밀고 기다리며 손 그림이 좌우로 움직인다 */
  invite(a: Actor) { if (needsHint() && !a.asleep && !a.newborn) this.hint = { a, t: -PET.hintDelay }; }
  stop() { this.a = null; this.hint = null; }
  /** 안내가 떠 있는 동안에는 버튼도 남아 있어야 한다 */
  get inviting() { return !!this.hint; }
  tick(dt: number) {
    const a = this.a, h = this.hint; let on = false;
    if (a) {
      this.t += dt; if (this.t > PET.auto || a.hidden || a.carrier) { this.a = null; if (!a.hidden && !a.carrier) this.invite(a); }
      else { const s = spotOf(a, this.zone), x = s.x + Math.sin(this.t * 7.4) * s.w, y = s.y + Math.cos(this.t * 14.8) * 3; on = this.t < PET.auto - 0.25; this.at = { x, y }; if (this.t > 0.3) { this.rub(a, this.zone, x, y, Math.abs(x - this.px) * this.w.camera.zoom); } this.px = x; }
    } else if (h) {
      if (h.a.panda.reacting && h.t < 0) h.t = -PET.hintDelay; h.t += dt; if (h.t > PET.hint || h.a.hidden || h.a.carrier || this.w.busy || h.a.asleep) this.hint = null;
      else if (h.t > 0) { const s = spotOf(h.a, 'head'), sway = Math.sin(h.t * 4.2); on = h.t < PET.hint - 0.3; this.at = { x: s.x + sway * s.w * 0.9, y: s.y - 6 }; h.a.attend(0.4); h.a.panda.stroke(sway * 0.45, -0.7); if (h.t < dt * 2) h.a.express('cheery', PET.hint); }
    }
    this.show += ((on ? 1 : 0) - this.show) * (1 - Math.exp(-dt * 10));
  }
  /** 손목이 얼굴 바깥에 오게: 머리는 위에서, 볼은 옆에서, 배와 등은 아래에서 */
  private tilt() { const z = this.a ? this.zone : 'head'; return z === 'head' ? 2.5 : z === 'cheek' ? 3.0 : -2.7; }
  draw(g: Ctx) {
    const e = this.show; if (e < 0.03) return; const k = PET.hand / Math.max(0.9, this.w.camera.zoom) ** 0.5, live = !!this.a, { x, y } = this.at;
    if (!live && this.hint) { g.save(); g.globalAlpha = e * 0.85; g.strokeStyle = 'rgba(255,253,246,.95)'; g.lineWidth = 5; g.lineCap = 'round'; const s = spotOf(this.hint.a, 'head'); for (const d of [-1, 1]) { const u = clamp(Math.sin(this.hint.t * 4.2) * d); g.globalAlpha = e * (0.35 + 0.6 * u); for (const q of [1.5, 1.85]) { g.beginPath(); g.arc(s.x, s.y + 40, s.w * q + 18, d > 0 ? -0.75 : Math.PI + 0.45, d > 0 ? -0.45 : Math.PI + 0.75); g.stroke(); } } g.restore(); }
    pettingHand(g, (q, id) => prop(q, id, 0, 0, 1, 0, 2), x + (1 - e) * 40, y - (1 - e) * 70, this.tilt() + Math.sin(this.w.t * 6) * 0.05, k * (0.7 + 0.3 * e), smooth(0, 0.5, e));
  }
}
