// weigh.ts — 체중계. 올라가는 모습이 판다마다 다르다.
import { bus, clamp, defineSlice, game, PRIO, SPOTS, type Actor, type Entity, type PandaId, type Script, type Spot, type World } from '../../kit';
import { frontLine, inView, stepAside } from '../food/place';
import { drawDial, drawScale } from './art';
import { gain, needle, record, type Weighed } from './rules';

export const save = defineSlice('care', { initial: () => ({ log: {} as Partial<Record<PandaId, Weighed[]>> }) });
const TOP = 27, sfx = (name: string, a?: Actor) => bus.emit('sfx', { name, panda: a?.id });
export interface Card { a: Actor; /** 잰 자리의 위(갓난아기는 카드가 따라다니지 않는다) */ at: Spot; kg: number; up: number | null; key: number }

/** 마을에 놓인 체중계 */
export class Scale implements Entity {
  gone = false; sortY: number; load = 0; /** 발판이 눌린 정도 */ dip = 0; private vd = 0; ang = needle(0); private va = 0; private pop = 0; leaving = false; readonly front: Entity;
  constructor(public x: number, public y: number) { this.sortY = y - 6; const s = this; this.front = { x, y, sortY: y + 4, draw(g) { s.at(g, () => { g.translate(0, -9 + s.dip * 0.3); g.scale(1.06, 1.06); drawDial(g, s.ang); }); } }; }
  private at(g: CanvasRenderingContext2D, f: () => void) { const k = this.pop < 1 ? this.pop * (1.5 - 0.5 * this.pop) : 1; g.save(); g.translate(this.x, this.y); g.scale(k, k); f(); g.restore(); }
  /** 쿵. 바늘이 출렁 */
  bump(k = 1) { this.va += 26 * k; this.vd += 150 * k; }
  get stand() { return TOP - this.dip; }
  update(dt: number) {
    this.pop = clamp(this.pop + (this.leaving ? -dt : dt) * 3.4); if (this.leaving && this.pop <= 0) this.gone = this.front.gone = true;
    this.va += ((needle(this.load) - this.ang) * 95 - this.va * 5.2) * dt; this.ang = clamp(this.ang + this.va * dt, -2.35, 2.35); this.vd += (((this.load > 0 ? 3 : 0) - this.dip) * 420 - this.vd * 13) * dt; this.dip = clamp(this.dip + this.vd * dt, -3, 11);
  }
  draw(g: CanvasRenderingContext2D) { this.at(g, () => drawScale(g, this.dip)); }
}
/** 훌쩍 뛰어 옮겨 간다 */
function* leap(a: Actor, to: Spot, lift: () => number, sec: number, high: number): Script { const x0 = a.x, y0 = a.y, l0 = a.lift; let t = 0; while (t < sec) { t += yield; const u = clamp(t / sec); a.x = x0 + (to.x - x0) * u; a.y = y0 + (to.y - y0) * u; a.lift = l0 + (lift() - l0) * u; a.panda.hop = Math.sin(u * Math.PI) * high; } a.panda.hop = 0; a.lift = lift(); }

export class Weighing {
  scale: Scale | null = null; card: Card | null = null; private now: Actor | null = null; private next: Actor[] = []; private cardT = 0; private n = 0;
  constructor(private w: World, private changed: () => void) { w.onTick((dt) => { if (this.card && (this.cardT -= dt) <= 0) { this.card = null; changed(); } if (this.now && this.scale && !this.now.newborn) this.now.sortY = this.scale.y; }); }
  /** 체중계를 꺼내 놓는다 */
  put() {
    if (this.scale && !this.scale.leaving && this.w.camera.sees(this.scale.x, 110)) return; if (this.now) return; this.away(); requestAnimationFrame(() => {
      const w = this.w, y = frontLine(w) - 6, nest = w.actors.some((a) => a.newborn) && Math.abs(w.camera.x - SPOTS.nest.x) < 215, s = new Scale(nest ? SPOTS.nest.x - 190 : inView(w, w.camera.x, 125), y); if (nest) w.camera.panTo(s.x + 85); /* 아기 포대기 앞을 막지 않게 옆에 */ this.scale = s; w.entities.push(s, s.front); sfx('place'); stepAside(w, w.actors.find((a) => a.newborn) ?? w.actors[0], s.x - 90, s.x + 90, y);
      const f = w.actors[0]; if (f.y > y - 60 && Math.abs(f.x - s.x) < 130 && f.brain.free(PRIO.asked)) void f.brain.perform('watch', function* (q) { yield* q.walkTo(s.x + (q.x < s.x ? -110 : 110), y - 84); yield* q.pose('sit'); q.lookAt(s.x, s.y, 3); yield* q.wait(3); }, PRIO.social); for (const a of w.actors) if (a.around && !a.asleep) { a.panda.perk(); a.lookAt(s.x, s.y, 2.4); }
    });
  }
  away() { if (this.scale && !this.now) { this.scale.leaving = true; this.scale = null; } }
  closed = true;
  ask(a: Actor) {
    this.put(); if (this.now === a || this.next.includes(a)) return; const babies = a.panda.babies.length ? this.w.actors.filter((b) => b.carrier === a) : []; a.panda.perk(); sfx('pop', a);
    if (babies.length) { a.brain.stop(); a.brain.rest(14); a.express('tender', 6); this.next.push(...babies); } else { if (!a.newborn) { a.release(); a.lookAt(this.scale?.x ?? a.x, this.scale?.y ?? a.y, 1.5); if (this.now) a.say('care-scale', 1.6); } this.next = [...this.next, a].slice(-3); } this.go();
  }
  private go(): void {
    if (this.now) return; const a = this.next.shift(); if (!a) { if (this.closed) this.away(); return; } if (!this.w.actors.includes(a)) return this.go(); this.now = a;
    void a.brain.perform('weigh', a.newborn ? this.baby(a) : this.run(a), PRIO.asked).then(() => { if (this.scale) this.scale.load = 0; this.now = null; setTimeout(() => this.go(), 250); });
  }
  private read(a: Actor) {
    const kg = game.weight(a.id), d = game.day, log = save.get().log[a.id] ?? [], up = gain(log, d, kg); save.change((s) => { s.log[a.id] = record(log, d, kg); }); this.card = { a, at: { x: a.x, y: a.y - 112 }, kg, up, key: ++this.n }; this.cardT = 6; this.changed(); sfx('found', a); bus.emit('weighed', { panda: a.id, kg }); return up;
  }
  private *run(a: Actor): Script {
    const w = this.w; let guard = 0; while (!this.scale && guard < 1) guard += yield; const s = this.scale; if (!s) return; const home = { x: a.x, y: a.y }, side = a.x < s.x ? -1 : 1, kg = game.weight(a.id), stand = () => s.stand;
    try {
      if (a.asleep) { a.panda.react('mumble'); yield* a.wait(0.6); a.express('sleepy', 1.2); yield* a.pose('sit', { sec: 0.7 }); } stepAside(w, a, s.x - 90, s.x + 90, s.y);
      yield* a.walkTo(s.x + side * (100 + a.width * 0.3), s.y, { run: 0.35 + a.temper.bold * 0.5 }); a.face(s.x);
      if (a.id === 'dad') { // 한 번에 털썩! 둘레가 들썩인다
        yield* a.pose('sit', { sec: 0.35 }); a.express('cheery', 1.6); a.panda.S.jelly.d -= 1; yield* a.wait(0.35); yield* leap(a, s, stand, 0.5, 74); s.load = kg; s.bump(1.5); a.panda.S.jelly.d += 2.6; sfx('bounce', a); w.fx.burst('dust', s.x, s.y - 8, { n: 8, k: 0.8, spread: 220, rise: 24, life: 0.8, stagger: 0 });
        for (const o of w.others(a)) if (o.distance(a) < 520 && !o.asleep) { o.panda.S.jelly.d += 1.4; o.panda.perk(); o.express('surprised', 0.9); o.lookAt(a.x, a.y, 1.6); } a.express('surprised', 0.6); yield* a.wait(0.7); a.express('cheery', 2.5);
      } else if (a.id === 'gom') { // 한 발, 또 한 발
        yield* a.pose('care-peek', { sec: 0.4 }); a.express('curious', 3); a.say('question', 1.4); yield* a.wait(0.9); const x0 = a.x, l0 = 0;
        for (let i = 1; i <= 4; i++) { let t = 0; const u0 = (i - 1) / 4, u1 = i / 4; while (t < 0.42) { t += yield; const u = u0 + (u1 - u0) * clamp(t / 0.42); a.x = x0 + (s.x - x0) * u; a.lift = l0 + s.stand * clamp(u * 2); a.panda.hop = Math.sin(clamp(t / 0.42) * Math.PI) * 7; } s.load = kg * (i / 4) ** 2; s.bump(0.12); sfx('step', a); a.express(i % 2 ? 'surprised' : 'curious', 1); a.panda.lookAt(i % 2 ? -0.7 : 0.7, 0.8, 0.6); yield* a.wait(0.42); } s.load = kg; yield* a.pose('sit', { sec: 0.5 }); a.express('composed', 2);
      } else if (a.id === 'hu') { // 폴짝! 폴짝! 바늘이 춤춘다
        yield* leap(a, s, stand, 0.36, 60); for (let i = 0; i < 3; i++) { s.load = kg; s.bump(0.8); a.panda.S.jelly.d += 1.6; sfx('bounce', a); a.express('happy', 1); s.load = 0; yield* leap(a, s, stand, 0.4, 46 - i * 12); } s.load = kg; s.bump(0.6); a.panda.S.jelly.d += 1.4; yield* a.pose('sit', { sec: 0.3 });
      } else if (a.id === 'mom') { // 사뿐히 올라 숨을 참는다
        yield* a.pose('sit', { sec: 0.4 }); yield* leap(a, s, stand, 0.75, 16); s.load = kg; s.bump(0.25); a.express('composed', 2.5); yield* a.pose('care-chest', { sec: 0.5 }); yield* a.wait(0.5);
      } else { // 판디: 냉큼 올라가 커 보이려고 두 팔을 쭉
        yield* a.pose('sit', { sec: 0.25 }); yield* leap(a, s, stand, 0.45, 34); s.load = kg; s.bump(0.6); a.panda.S.jelly.d += 1; sfx('bounce', a); a.express('cheery', 2.5); yield* a.pose('cheer', { sec: 0.3 }); yield* a.wait(0.8); yield* a.pose('sit', { sec: 0.3 });
      }
      a.lift = s.stand; yield* a.wait(0.35); const up = this.read(a), grew = (up ?? 0) > 0.005; yield* a.pose('care-peek', { sec: 0.35 }); a.express('curious', 1.2); yield* a.wait(0.9); yield* a.pose('sit', { sec: 0.3 }); // 숫자를 내려다본다
      if (a.id === 'mom') { a.express('shy', 2.4); yield* a.pose('care-shy', { sec: 0.35 }); yield* a.wait(1.5); yield* a.pose('sit', { sec: 0.35 }); a.express('happy', 1.6); yield* a.wait(0.8); }
      else if (a.id === 'dad') { yield* a.pose('pat', { sec: 0.3 }); a.express('happy', 2.6); let t = 0; while (t < 1.8) { t += yield; s.dip += Math.sin(t * 14) * 0.25; } yield* a.pose('sit', { sec: 0.35 }); }
      else if (a.id === 'gom') { a.express(grew ? 'happy' : 'shy', 2.2); if (grew) a.hearts(2, 0.55); yield* a.wait(1.6); }
      else { a.express('happy', 2.4); yield* a.pose('cheer', { sec: 0.28 }); if (grew) w.fx.burst('star', a.x, a.head.y - a.head.r, { n: 5, k: 0.8, spread: 110 }); let t = 0; while (t < 1.4) { t += yield; a.panda.hop = Math.abs(Math.sin(t * 8)) * 9; } a.panda.hop = 0; yield* a.pose('sit', { sec: 0.3 }); }
      s.load = 0; s.bump(-0.2); const out = inView(w, s.x + side * (125 + a.width * 0.35), 40); sfx('pop', a); yield* leap(a, { x: out, y: s.y - 10 }, () => 0, 0.45, 26); a.panda.S.jelly.d += 0.9; yield* a.walkTo(clamp(home.x, out - 160, out + 160), Math.min(home.y, s.y - 40)); yield* a.pose('sit', { sec: 0.4 }); yield* a.wait(0.6);
    } finally { a.lift = 0; a.panda.hop = 0; a.sortY = null; s.load = 0; }
  }
  /** 갓난아기: 둥실 떠서 살포시 */
  private *baby(a: Actor): Script {
    let guard = 0; while (!this.scale && guard < 1) guard += yield; const s = this.scale; if (!s) return; const home = { x: a.x, y: a.y }, kg = game.weight(a.id), mom = this.w.actor('mom');
    try {
      a.sortY = 2000; a.panda.react('squeak'); mom?.lookAt(s.x, s.y - 40, 5); yield* leap(a, s, () => s.stand, 1.1, 46); a.sortY = s.y; s.load = kg; s.bump(0.2); a.panda.pat(0.6); yield* a.wait(0.7); const up = this.read(a); a.panda.react('squeak'); a.hearts(up ? 3 : 1, 0.5); yield* a.wait(2.4); s.load = 0; a.sortY = 2000; yield* leap(a, home, () => 0, 1.1, 46);
    } finally { a.x = home.x; a.y = home.y; a.lift = 0; a.panda.hop = 0; a.sortY = null; s.load = 0; }
  }
}
