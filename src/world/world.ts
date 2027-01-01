// world.ts — 판다 마을 전체. 판다·물건·빛·카메라를 모아 매 장면을 움직이고 그린다.
import { bus } from '../game/events';
import { game } from '../game/game';
import { ageOn } from '../game/growth';
import { SPACE, type PandaId } from '../game/tuning';
import { Panda, type Zone } from '../panda/panda';
import { clamp, type Ctx } from '../panda/paint';
import { brush, COLOR } from './art';
import { ellipse, puff } from '../panda/paint';
import { Actor, rand } from './actor';
import { baseZoom, Camera } from './camera';
import { Fx } from './fx';
import { getItem, type Placed } from './items';
import { GROUND, kidBoost, PANDA_SIZE, SLOTS, SPOTS, type Spot } from './layout';
import { Pointer } from './pointer';
import { Scene, type Light } from './scene';
import { clash } from './spacing';
import { PRIO, type Script } from '../behavior/brain';

export type TimeOfDay = 'day' | 'dusk' | 'night';
/** 마을에 잠깐 놓이는 것(공, 응가, 비눗방울 …) */
export interface Entity { x: number; y: number; draw(ctx: Ctx, w: World): void; update?(dt: number, w: World): void; /** 눌렀을 때. true면 처리했다 */ tap?(w: World): boolean | void; /** 누를 수 있는 반지름 */ r?: number; /** true가 되면 사라진다 */ gone?: boolean; /** 다른 기능이 알아보는 이름표. 'mess' 치울 것 */ kind?: string; sortY?: number }
type Hook = (ctx: Ctx, w: World) => void;
/** 처음 화면에 꼭 있어야 하는 포즈. 나머지는 놀면서 조금씩 굽는다 */
const EARLY = ['sit', 'walk', 'wave', 'cheer', 'cradle'];

export class World {
  readonly ctx: Ctx; readonly camera = new Camera(); readonly scene = new Scene(); readonly fx = new Fx(); readonly pointer: Pointer;
  actors: Actor[] = []; entities: Entity[] = []; placed = new Map<string, Placed>();
  t = 0;
  readonly light: Light = { dusk: 0, night: 0 }; private lightTo: Light = { dusk: 0, night: 0 }; private lightRate = 0.4; time: TimeOfDay = 'day';
  private hooks: { at: 'under' | 'over' | 'screen'; fn: Hook }[] = []; private ticks = new Set<(dt: number) => void>();
  /** 가까이 보기 같은 연출 중에는 마을의 판다들이 손길을 받지 않는다 */
  busy = false;
  /** 화면 전체를 덮는 연출 중이면 마을은 그리지 않는다(움직임은 계속) */
  covered = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!; this.pointer = new Pointer(canvas, this);
    let vx = 0, lx = 0, lt = 0;
    this.pointer.add({ id: 'pan', priority: 0, // 빈 곳을 밀면 마을이 넘어간다
      down: (t) => { this.camera.stop(); lx = t.sx; lt = performance.now(); vx = 0; return true; },
      move: (t) => { const n = performance.now(), d = t.sx - lx; vx = vx * 0.6 + (d / Math.max(1, n - lt)) * 400; lx = t.sx; lt = n; if (t.moved > 6) { this.camera.drag(d); this.follow = null; } },
      up: (t, _w, tap) => { if (tap) { this.tapGround(t.x, t.y); return; } if (performance.now() - lt < 60) this.camera.fling(vx); } });
    bus.on('placed', () => this.syncItems());
  }
  private tapGround(x: number, y: number) {
    for (const e of [...this.entities].reverse()) if (e.tap && Math.hypot(x - e.x, y - e.y) < Math.max(e.r ?? 30, 24 / this.camera.zoom) && e.tap(this) !== false) return;
    for (const p of this.placed.values()) { const [w, h] = p.def.size ?? [80, 120]; if (p.def.tap && Math.abs(x - p.slot.x) < w * p.slot.k && y < p.slot.y + 10 && y > p.slot.y - h * p.slot.k && p.def.tap(p, this) !== false) return; }
    if (y > 560) this.fx.burst('petal', x, y, { n: 4, k: 0.5, spread: 30, rise: 70, gravity: 150, life: 0.9, stagger: 0 });
  }

  // ---------- 크기 ----------
  /** 화소 배율 상한. 느린 기기에서는 앱이 낮춘다 */
  maxDpr = 2;
  resize(w: number, h: number) { const d = Math.min(window.devicePixelRatio || 1, this.maxDpr); this.canvas.width = Math.round(w * d); this.canvas.height = Math.round(h * d); this.camera.resize(w, h, d); }
  /** 이 기기에서 판다를 얼마나 곱게 구울지. 가로·세로로 돌려도 다시 굽지 않게 큰 쪽에 맞춘다 */
  pandaRes(age: number, scale: number, zoom = 0) { const { w, h, dpr } = this.camera, z = zoom || Math.min(1.35, Math.max(baseZoom(w, h), baseZoom(h, w))); return Math.max(0.5, Math.min(zoom ? 2.6 : 1.7, PANDA_SIZE * 1.1 * kidBoost(age) * z * dpr * scale)); }

  // ---------- 식구 ----------
  actor(id: PandaId) { return this.actors.find((a) => a.id === id) ?? null; }
  /** 저장된 식구대로 판다들을 만든다. 이미 있는 판다가 자랐으면 새 모습을 구워 바꿔 끼운다. 이사하는 쌍둥이는 떠나는 장면까지 함께 있고, 식구가 아니게 된 판다는 사라진다 */
  syncActors() {
    const guests = game.leaving, here = [...game.family, ...guests]; for (const a of [...this.actors]) if (!here.some((p) => p.id === a.id)) this.drop(a);
    for (const p of here) {
      const guest = guests.find((g) => g === p) ?? null, age = Math.round(ageOn(p, game.day) * 20) / 20, old = this.actor(p.id); if (old && old.age === age && old.panda.dna.seed === p.dna.seed) { old.guest = guest; continue; }
      const probe = new Panda(p.dna, age, 0.5), panda = new Panda(p.dna, age, this.pandaRes(age, probe.scale));
      if (old) { panda.t = old.panda.t; this.drop(old); }
      const s = old ?? this.freeSpot(null) , a = new Actor(this, p.id, panda, s.x, s.y); a.guest = guest; if (a.newborn) { const i = p.id === 'hu' ? 1 : 0; /* 날이 바뀌어 새로 만들 때도 둘이 나란히 */ a.x = SPOTS.nest.x - 34 + i * 74; a.y = SPOTS.nest.y + i * 6; a.dir = i ? 1 : -1; panda.to('newborn', { dir: a.dir }); }
      this.actors.push(a);
    }
    if (this.actors.some((a) => a.newborn) && !this.entities.some((e) => e === this.nest)) this.entities.push(this.nest); else if (!this.actors.some((a) => a.newborn)) this.entities = this.entities.filter((e) => e !== this.nest);
  }
  private drop(a: Actor) { a.brain.stop(); for (const o of this.actors) if (o.panda.babies.includes(a.panda)) { o.brain.stop(); o.panda.babies = o.panda.babies.filter((b) => b !== a.panda); } a.panda.parts.dispose(); this.actors = this.actors.filter((o) => o !== a); }
  private nest: Entity = { ...SPOTS.nest, sortY: SPOTS.nest.y - 30, draw: (g) => { g.save(); g.translate(SPOTS.nest.x, SPOTS.nest.y); puff(g, 0, 4, 120, 20, [112, 124, 92], 0.4); g.scale(1.15, 1.1); brush(g, 'nest', () => ellipse(0, -6, 88, 24), [226, 200, 150], { vol: 0.9, strokes: 1.2, flow: () => 0.1 }); brush(g, 'nest2', () => ellipse(0, -10, 74, 17), COLOR.pink, { line: 0.2, vol: 0.5 }); g.restore(); } };
  /** 화면에 꼭 필요한 포즈를 먼저, 나머지는 나중에. 시간(ms)만큼만 굽는다. 첫 화면 준비가 끝났으면 true */
  /** 모두 앉은 모습까지는 구워졌는지. 이만큼이면 첫 화면을 보여 줄 수 있다 */
  get seated() { return this.actors.every((a) => a.panda.ready('sit')); }
  warm(ms: number, all = false): boolean {
    const end = performance.now() + ms; let ok = true; const order = [...this.actors].sort((a, b) => Number(b.id === 'first') - Number(a.id === 'first'));
    for (const list of [['sit'], EARLY]) { for (const a of order) { const left = end - performance.now(); if (left <= 0) return false; if (!a.panda.warm(left, list)) ok = false; } if (!ok) return false; }
    if (ok && all) for (const a of order) { const left = end - performance.now(); if (left <= 0) return false; if (!a.panda.warm(left)) return false; }
    return ok;
  }
  get warmProgress() { const n = this.actors.length || 1; return this.actors.reduce((s, a) => s + EARLY.filter((p) => a.panda.ready(p) || !a.panda.can(p)).length / EARLY.length, 0) / n; }
  /** 손가락을 눈으로 따라온다. 붙임성이 좋을수록 고개까지 돌린다 */
  gaze(x: number, y: number) { for (const a of this.actors) if (!a.hidden && !a.asleep && !a.newborn && a.distance({ x, y }) < 420 + a.temper.social * 500) a.lookAt(x, y, 1 + a.temper.social * 1.6); }
  actorAt(x: number, y: number): { actor: Actor; zone: Zone } | null {
    const list = this.actors.filter((a) => !a.hidden && !a.carrier).sort((a, b) => (b.sortY ?? b.y) - (a.sortY ?? a.y));
    for (const slack of [0, 14 / this.camera.zoom]) for (const a of list) { const zone = a.hit(x, y, slack); if (zone) return { actor: a, zone }; } return null;
  }

  // ---------- 자리 ----------
  /** 다른 판다나 물건과 겹치지 않는 곳. near 근처를 먼저 찾고, a가 붙임성이 있으면 화면에 보이는 곳을 좋아한다 */
  freeSpot(a: Actor | null, { near, radius = 260, inView = 0.78 }: { near?: Spot; radius?: number; inView?: number } = {}): Spot {
    let best: Spot = { x: 640, y: 700 }, top = -1e9; const c = this.camera, half = Math.min(c.viewW / 2, 560), see = Math.random() < inView;
    for (let i = 0; i < 22; i++) {
      const s = near ? { x: near.x + rand(-1, 1) * radius, y: near.y + rand(-0.4, 0.4) * radius } : see && !c.closeUp ? { x: rand(c.x - half + 60, c.x + half - 60), y: rand(GROUND.y0 + 10, GROUND.y1) } : { x: rand(GROUND.x0, GROUND.x1), y: rand(GROUND.y0, GROUND.y1) };
      s.x = clamp(s.x, GROUND.x0, GROUND.x1); s.y = clamp(s.y, GROUND.y0, GROUND.y1); let score = Math.random() * 40; if (near && a && c.pannable && c.sees(a.x) && !c.sees(s.x, 80)) score -= SPACE.offscreen;
      for (const o of this.actors) { if (o === a || o.hidden) continue; const q = o.goal ?? o, d = Math.hypot(s.x - q.x, (s.y - q.y) * 1.8); if (d < 170) score -= (170 - d) * 3; if (a) score -= clash(a.figure(s), o.figure()) * SPACE.dislike; }
      for (const p of this.placed.values()) { const d = Math.hypot(s.x - p.slot.x, (s.y - p.slot.y) * 2.2); if (d < 110) score -= (110 - d) * 3; }
      if (Math.hypot(s.x - SPOTS.dining.x, (s.y - SPOTS.dining.y) * 2) < 90) score -= 160; const n = Math.hypot(s.x - SPOTS.nest.x, (s.y - SPOTS.nest.y) * 1.6); if (n < 240 && this.actors.some((o) => o.newborn)) score -= (240 - n) * 4; if (a) score -= Math.abs(s.y - a.y) * 0.5; // 옆으로 걷는 편이 자연스럽다
      if (score > top) { top = score; best = s; }
    }
    return best;
  }
  others(a: Actor) { return this.actors.filter((o) => o !== a && o.around); }
  /** 이 판다와 서로 얼굴을 제일 많이 가리는 정도 0~1. 여럿이 지나갈 때는 셈하지 않는다 */
  crowded(a: Actor): number { let m = 0; const f = a.figure(); for (const o of this.others(a)) if (!o.asleep || !a.asleep) m = Math.max(m, clash(f, o.figure())); return m; }
  /** 아이가 만진 판다. 화면 밖으로 걸어 나가면 화면이 따라간다 */
  follow: { a: Actor; t: number; pans: number } | null = null;
  touched(a: Actor) { this.follow = { a, t: SPACE.follow, pans: this.camera.pans }; }
  private chaseCamera(dt: number) { const f = this.follow; if (!f) return; const busy = f.a.brain.prio >= PRIO.asked; f.t -= busy ? dt * 0.25 : dt; if (f.t <= 0 || f.pans !== this.camera.pans || !this.actors.includes(f.a)) { this.follow = null; return; } if (f.a.hidden || this.busy) return; const a = f.a; if (!a.panda.lying) { this.camera.keep(a.x, a.x, SPACE.followMargin); return; }
    const b = a.panda.bodyBox(), h = a.head, l = h.x < a.x, body = a.x + (l ? b.x1 : b.x0) * a.k, face = h.x + (l ? -1.1 : 1.1) * h.r; this.camera.keep(face, body, 8); } // 누우면 머리부터 발끝까지
  /** 가운데 앞쪽(아이와 가까운 곳) */
  frontSpot(): Spot { return { x: this.camera.x + rand(-60, 60), y: GROUND.y1 - 16 }; }

  // ---------- 물건 ----------
  syncItems() { for (const s of SLOTS) { const id = game.state.placed[s.id] ?? null, cur = this.placed.get(s.id); if (cur?.def.id === id) continue; if (cur) { cur.user?.brain.stop(); this.placed.delete(s.id); } const def = id ? getItem(id) : null; if (def) this.placed.set(s.id, { slot: s, def, t: 0, user: null, data: {} }); } }
  /** 판다에게 물건을 쓰게 한다. 다른 판다가 쓰는 중이거나 바쁘면 false */
  async use(a: Actor, item: Placed, prio: number = PRIO.asked): Promise<boolean> { if (!item.def.use || item.user || !a.brain.free(prio + 1)) return false; if (prio >= PRIO.asked) this.touched(a); return a.brain.perform('use:' + item.def.id, this.using(a, item), prio); }
  *using(a: Actor, item: Placed): Script { if (!item.def.use || item.user) return; item.user = a; try { yield* item.def.use(a, item, this); } finally { if (item.user === a) item.user = null; a.lift = 0; a.sortY = null; a.panda.grounded = true; } }

  // ---------- 빛 ----------
  /** 하늘빛 바꾸기. sec 동안 서서히 */
  setTime(t: TimeOfDay, sec = 6) { this.time = t; this.lightTo = { dusk: t === 'dusk' ? 1 : 0, night: t === 'night' ? 1 : 0 }; this.lightRate = 1 / Math.max(0.01, sec); if (sec <= 0) Object.assign(this.light, this.lightTo); }

  /** 그리기에 끼어들기. under 판다들 뒤, over 판다들 앞(마을 좌표), screen 맨 위(화면 px) */
  onDraw(at: 'under' | 'over' | 'screen', fn: Hook) { const h = { at, fn }; this.hooks.push(h); return () => { this.hooks = this.hooks.filter((o) => o !== h); }; }
  onTick(fn: (dt: number) => void) { this.ticks.add(fn); return () => { this.ticks.delete(fn); }; }

  // ---------- 매 장면 ----------
  update(dt: number) {
    dt = Math.min(dt, 0.05); this.t += dt; this.pointer.tick(); for (const k of ['dusk', 'night'] as const) { const d = this.lightTo[k] - this.light[k], s = dt * this.lightRate; this.light[k] += clamp(d, -s, s); }
    this.chaseCamera(dt); this.camera.update(dt); for (const f of [...this.ticks]) f(dt); for (const a of [...this.actors]) a.update(dt);
    for (const p of this.placed.values()) { p.t += dt; p.def.update?.(p, dt, this); }
    for (const e of [...this.entities]) e.update?.(dt, this); if (this.entities.some((e) => e.gone)) this.entities = this.entities.filter((e) => !e.gone); this.fx.update(dt);
  }
  draw() {
    if (this.covered) { this.ctx.setTransform(this.camera.dpr, 0, 0, this.camera.dpr, 0, 0); this.run('screen'); return; }
    const g = this.ctx, c = this.camera; c.apply(g); this.scene.drawBack(g, this.light, this.t); this.run('under');
    const list: { y: number; draw(): void }[] = [{ y: Scene.HOUSE.y, draw: () => this.scene.drawHouse(g) }, { y: SPOTS.dining.y, draw: () => this.scene.drawDining(g) }];
    for (const p of this.placed.values()) { const at = (fn?: (ctx: Ctx, i: Placed) => void) => () => { if (!fn) return; g.save(); g.translate(p.slot.x, p.slot.y); g.scale(p.slot.k, p.slot.k); fn.call(p.def, g, p); g.restore(); }; list.push({ y: p.slot.y, draw: at(p.def.draw) }); if (p.def.drawFront) list.push({ y: p.slot.y + 1, draw: at(p.def.drawFront) }); }
    for (const e of this.entities) list.push({ y: e.sortY ?? e.y, draw: () => e.draw(g, this) });
    const half = c.viewW / 2 + 170; for (const a of this.actors) if (!a.hidden && !a.carrier && Math.abs(a.x - c.x) < half) list.push({ y: a.sortY ?? a.y, draw: () => a.draw(g) });
    list.sort((a, b) => a.y - b.y); for (const d of list) d.draw();
    this.scene.drawFront(g); this.run('over'); this.scene.drawLight(g, this.light, (x, y) => !this.actorAt(x, y), { ...c.toWorld(c.moon.x, c.moon.y), r: c.moon.r / c.zoom }); this.fx.draw(g);
    for (const a of this.actors) if (a.bubble && !a.hidden && !a.carrier) { const q = this.bubbleAt(a)!; a.bubble.draw(g, q.x, q.y, 0.85, q.right); }
    g.setTransform(c.dpr, 0, 0, c.dpr, 0, 0); this.run('screen');
  }
  /** 말풍선 꼬리 끝의 자리와 뻗는 쪽. 떠 있지 않으면 null */
  bubbleAt(a: Actor) { const b = a.bubble, c = this.camera; if (!b) return null; const h = a.head, q = (b.spot ??= this.bubbleSpot(a)), d = q.right ? 1 : -1; return { x: h.x + d * (16 + q.side * h.r * 0.78), y: Math.max(a.headTop.y - 2 + q.side * h.r * 0.5, c.y - (c.h / 2 - 110) / c.zoom + 62), right: q.right }; }
  /** 말풍선이 다른 판다의 얼굴을 가리지 않는 쪽: 머리 위 오른쪽·왼쪽, 귀 옆 오른쪽·왼쪽 */
  private bubbleSpot(a: Actor) {
    const h = a.head, c = this.camera, half = c.viewW / 2; let best = { right: true, side: 0 }, top = 1e9;
    for (const side of [0, 1]) for (const right of [true, false]) { const d = right ? 1 : -1, x = h.x + d * (42 + side * h.r * 0.78), y = a.headTop.y - 36 + side * h.r * 0.5; let cost = side * 12 + (right ? 0 : 4) + (Math.abs(x - c.x) > half - 34 ? 200 : 0); for (const o of this.others(a)) cost += Math.max(0, o.head.r + 24 - Math.hypot(x - o.head.x, y - o.head.y - o.head.r * 0.1)); if (cost < top) { top = cost; best = { right, side }; } }
    return best;
  }
  private run(at: string) { for (const h of this.hooks) if (h.at === at) { this.ctx.save(); h.fn(this.ctx, this); this.ctx.restore(); } }
  get bytes() { return { scene: this.scene.bytes, pandas: this.actors.reduce((s, a) => s + a.panda.parts.bytes, 0) }; }
}
