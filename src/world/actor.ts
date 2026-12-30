// actor.ts — 마을에 사는 판다 한 마리. 대본에서 쓰는 동작(걷기, 앉기, 기다리기, 말풍선…)이 여기 모여 있다.
import { Brain, type Script } from '../behavior/brain';
import { game } from '../game/game';
import { can } from '../game/growth';
import type { PandaRecord } from '../game/state';
import { PACE, type PandaId } from '../game/tuning';
import { clamp, lerp, smooth, type Ctx } from '../panda/paint';
import type { ExprName } from '../panda/expressions';
import type { Panda, Zone } from '../panda/panda';
import { Bubble } from './bubble';
import { depth, GROUND, kidBoost, PANDA_SIZE, type Spot } from './layout';
import { along, detour, headLead, seated, type Figure } from './spacing';
import type { World } from './world';

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0];

export class Actor {
  readonly brain = new Brain(this);
  dir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
  /** 마을 그림에서 숨긴다(엄마 품에 있거나 가까이 보는 중) */
  hidden = false;
  /** 앞뒤 순서를 억지로 정할 때(놀이기구 안쪽 등). 없으면 y */
  sortY: number | null = null;
  /** 땅에서 들린 높이(마을 단위). 놀이기구 위 */
  lift = 0;
  /** 다른 판다 위에 올라앉은 자리. 매 순간 불러 따라 움직이고, null 이 돌아오면 폴짝 내려온다 */
  perch: (() => { x: number; y: number; lift: number } | null) | null = null; private drop = false;
  /** 올라가 있던 곳에서 내려온다 */
  climbDown() { this.perch = null; if (this.lift > 0 || this.sortY !== null) this.drop = true; }
  private ride(dt: number) {
    if (this.perch) { const s = this.hidden || this.carrier ? null : this.perch(); if (s) { this.x = s.x; this.y = s.y; this.lift = s.lift; this.sortY = s.y + 1; this.panda.grounded = false; this.drop = true; return; } this.perch = null; }
    if (!this.drop) return; if (this.hidden || this.carrier) this.lift = 0; else this.lift -= dt * 260; if (this.lift <= 0) { this.lift = 0; this.drop = false; this.sortY = null; if (!this.hidden) { this.panda.grounded = true; this.panda.pat(1); } }
  }
  /** 가려는 곳. 다른 판다가 같은 데로 오지 않게 한다 */
  goal: Spot | null = null;
  carrier: Actor | null = null;
  bubble: Bubble | null = null;
  private attendT = 0;
  constructor(readonly world: World, readonly id: PandaId, public panda: Panda, public x: number, public y: number) {}

  /** 이사하는 날의 쌍둥이면 그 기록. 자리에는 벌써 다음 아기의 기록이 들어와 있다 */
  guest: PandaRecord | null = null;
  get rec() { return this.guest ?? game.panda(this.id); }
  get temper() { return this.rec.temper; }
  get role() { return this.rec.role; }
  get age() { return this.panda.age; }
  get newborn() { return this.panda.newborn; }
  get canWalk() { return !this.newborn && can(this.rec, 'walk', game.day); }
  /** 그릴 때의 배율(마을 단위) */
  get k() { return PANDA_SIZE * depth(this.y) * kidBoost(this.age); }
  get asleep() { return this.panda.asleep; }
  /** 아이에게 집중하는 중인지 */
  get attending() { return this.attendT > 0; }
  /** 스스로 움직일 수 있는 상태인지 */
  get around() { return !this.hidden && !this.carrier && !this.newborn; }
  get width() { const b = this.panda.bodyBox(); return (b.x1 - b.x0) * this.k; }
  /** 머리 꼭대기 언저리(마을 좌표) */
  get headTop(): Spot { const h = this.panda.headPoint(); return { x: this.x + h.x * this.k, y: this.y - this.lift + (h.y - h.r * 0.95) * this.k }; }
  get head(): Spot & { r: number } { const h = this.panda.headPoint(); return { x: this.x + h.x * this.k, y: this.y - this.lift + h.y * this.k, r: h.r * this.k }; }

  /** 자리를 셈할 때 쓰는 겉모습. 자리를 주면 거기 앉은 모습, 안 주면 지금 모습(가는 중이면 가서 앉은 모습) */
  figure(at?: Spot): Figure {
    const b = { m: this.panda.parts.m, age: this.age }, s = at ?? this.goal; if (s) return seated(b, s); if (!this.panda.lying) return seated(b, this);
    const h = this.head, q = this.panda.bodyBox(), k = this.k; return { x: this.x, y: this.y, hx: h.x, hy: h.y, r: h.r, bx: this.x, by: this.y + ((q.y0 + q.y1) / 2) * k, bw: ((q.x1 - q.x0) / 2) * k, bh: ((q.y1 - q.y0) / 2) * k };
  }

  // ---------- 바로 하는 것 ----------
  /** 그림 말풍선. icon은 소품 이름(heart, bamboo, ball, zzz, question …) */
  say(icon: string, sec = 2.6) { this.bubble = new Bubble(icon, sec); }
  hush() { this.bubble?.close(); }
  hearts(n = 2, k = 0.62) { const h = this.headTop; this.world.fx.burst('heart', h.x, h.y + 12, { n, k, spread: 60 }); }
  express(e: ExprName, sec = 2) { this.panda.express(e, sec); }
  /** 마을의 한 점을 바라본다 */
  lookAt(x: number, y: number, sec = 2) { const h = this.head; this.panda.lookAt((x - h.x) / 230, (y - h.y) / 230, sec); }
  face(x: number) { if (Math.abs(x - this.x) > 4) this.dir = x < this.x ? -1 : 1; }
  /** 하던 일을 잠시 멈추고 아이에게 집중한다. 끝나면 하던 일을 이어서 한다 */
  attend(sec: number) { this.attendT = Math.max(this.attendT, sec); if (this.panda.pose === 'walk') this.panda.to('sit', { sec: 0.4 }); }
  release() { this.attendT = 0; }
  distance(o: Spot) { return Math.hypot(this.x - o.x, (this.y - o.y) * 1.6); }

  update(dt: number) {
    this.ride(dt);
    if (this.attendT > 0) this.attendT -= dt; else if (!this.carrier) this.brain.update(dt, this.world);
    if (!this.carrier) this.panda.update(dt); // 안긴 아기는 안은 판다가 움직여 준다
    if (this.bubble) { this.bubble.update(dt); if (this.bubble.gone) this.bubble = null; }
    if (this.panda.asleep && !this.bubble && Math.random() < dt * 0.12) this.say('zzz', 3.4);
  }
  draw(ctx: Ctx) { this.panda.draw(ctx, this.x, this.y - this.lift, this.k); }
  hit(x: number, y: number, slack: number): Zone | null { const k = this.k; return this.panda.hit((x - this.x) / k, (y - this.y + this.lift) / k, slack / k); }

  // ---------- 대본에서 yield* 로 쓰는 것 ----------
  *wait(sec: number): Script { let t = 0; while (t < sec) t += yield; }
  *until(ok: () => boolean, max = 8): Script { let t = 0; while (!ok() && t < max) t += yield; }
  /** 포즈를 바꾸고 다 바뀔 때까지 기다린다 */
  *pose(id: string, { dir = this.dir, sec = 0.6 }: { dir?: -1 | 1; sec?: number } = {}): Script { this.dir = dir; this.panda.to(id, { dir, sec }); yield* this.until(() => !this.panda.turning && this.panda.showing === this.panda.pose, sec + 2.5); }
  /** 반응 하나를 끝까지 (hop, wave, cheer, giggle, tumble …) */
  *react(name: string): Script { this.panda.react(name); yield* this.until(() => !this.panda.reacting, 6); }
  /** (x, y)까지 걸어간다. run 0~1. gap 만큼 못 미쳐 선다. 아직 못 걷는 아기는 콩콩 뛰어간다 */
  *walkTo(x: number, y: number, { run = 0, gap = 0, follow }: { run?: number; gap?: number; /** 움직이는 목표를 따라갈 때 */ follow?: () => Spot } = {}): Script {
    const put = (s: Spot): Spot => ({ x: clamp(s.x, GROUND.x0, GROUND.x1), y: clamp(s.y, GROUND.y0, GROUND.y1) }); let to = put({ x, y }), v = 0, t = 0; const p = this.panda;
    if (this.newborn) return; this.goal = to; const hops = !this.canWalk, from = { x: this.x, y: this.y }, far = Math.hypot(to.x - from.x, to.y - from.y); let u = 0, gone = 0;
    const bend = follow || hops ? 0 : detour({ m: p.parts.m, age: this.age }, from, to, this.world.others(this).filter((o) => !o.goal).map((o) => o.figure())), arc = Math.hypot(far, bend * 2.1) || 1; // 휜 길의 길이(어림)
    try {
      while (t < 40) {
        if (follow) this.goal = to = put(follow()); const rest = Math.hypot(to.x - this.x, to.y - this.y), left = rest - gap; if (left < 3) break;
        const aim = bend && rest > 40 && gone < 0.86 ? along(from, to, bend, gone + 0.14) : to, dx = aim.x - this.x, dy = aim.y - this.y, d = Math.hypot(dx, dy) || 1;
        if (Math.abs(dx) > 14) this.dir = dx < 0 ? -1 : 1;
        if (hops) { // 엉덩이로 콩콩
          if (p.pose !== 'sit') p.to('sit', { sec: 0.4 }); const dt = yield; t += dt; const u0 = u % 1; u += dt / 0.46; const u1 = u % 1, arc = Math.sin(clamp(u1 / 0.74) * Math.PI); p.hop = arc * 20; if (u0 < 0.74 && u1 >= 0.74) p.S.jelly.d += 0.6;
          const step = arc > 0 ? Math.min(left, dt * 44 * (0.8 + this.temper.active * 0.5)) : 0; this.x += (dx / d) * step; this.y += (dy / d) * step * 0.7; continue;
        }
        if (p.pose !== 'walk' || p.dir !== this.dir) p.to('walk', { dir: this.dir, sec: 0.5 }); p.S.run.t = run;
        const dt = yield; t += dt; const kid = clamp(2 - this.age), pace = lerp(PACE.cadence, PACE.cadenceKid, kid) * lerp(1, PACE.run, run) * (0.88 + this.temper.active * 0.24), top = p.strideLength * this.k * pace;
        const go = p.showing === 'walk' ? Math.min(1, 0.25 + left / 40) : 0; v += (top * go - v) * Math.min(1, dt * 5); if (p.showing !== 'walk') continue;
        const step = Math.min(left, v * dt); gone += step / arc; this.x += (dx / d) * step; this.y += (dy / d) * step; p.walked(step / this.k);
      }
    } finally { this.goal = null; p.hop = 0; p.S.run.t = 0; }
  }
  /** 눕거나 구르기 전에 옆에 자리가 없으면 넓은 데로 옮긴다 */
  *makeRoom(need = 215): Script { if (!this.canWalk || !this.world.others(this).some((o) => Math.abs(o.x - this.x) < need && Math.abs(o.y - this.y) < 70)) return; const s = this.world.freeSpot(this, { near: this, radius: 330 }); yield* this.walkTo(s.x, s.y); }
  /** 가서 앉는다 */
  *goSit(x: number, y: number, o: { run?: number; gap?: number } = {}): Script {
    if (!this.canWalk) { yield* this.walkTo(x, y, o); yield* this.pose('sit'); return; }
    // 걷던 머리 자리로 엉덩이를 당겨 앉는다. 머리가 뒤로 훅 물러나지 않고, 옆 판다 뒤로 얼굴을 들이밀지도 않는다
    const lead = Math.min(headLead({ m: this.panda.parts.m, age: this.age }, y) * 0.62, Math.hypot(x - this.x, y - this.y) * 0.5), gap = o.gap ?? 0; yield* this.walkTo(x, y, { ...o, gap: gap + lead });
    const tx = clamp(x, GROUND.x0, GROUND.x1), ty = clamp(y, GROUND.y0, GROUND.y1), d = Math.hypot(tx - this.x, ty - this.y), go = Math.max(0, d - gap), x0 = this.x, y0 = this.y; this.panda.to('sit', { sec: 0.55 }); let t = 0;
    while (t < 0.55 || this.panda.turning) { t += yield; const u = d > 1 ? (smooth(0, 0.5, t) * go) / d : 0; if (t < 0.6) { this.x = x0 + (tx - x0) * u; this.y = y0 + (ty - y0) * u; } if (t > 3) break; }
  }
}
