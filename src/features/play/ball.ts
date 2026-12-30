// ball.ts — 공놀이. 공 하나가 아이와 판다들 사이를 오간다. 판다마다 받는 모습이 다르다.
import { clamp, defineSlice, lerp, PLAY, prop, PRIO, puff, rand, type Actor, type Ctx, type Entity, type PandaId, type Script, type World } from '../../kit';
import { setCue, cue } from '../../panda/poses/play-cue';
import { depth, GROUND } from '../../world/layout';
import { passTo } from './rules';
import { canPlay, comeUp, floor, joy, playerOf, sfx, spotOf } from './share';

/** 누누가 공에 익숙해지는 정도 같은 작은 기억 */
export const memory = defineSlice('play', { initial: () => ({ ball: {} as Partial<Record<PandaId, number>> }) });
interface Path { x0: number; y0: number; x1: number; y1: number; t: number; sec: number; /** 떠오르는 높이 */ arc: number; /** 통통 튀는 횟수 */ hops: number }

export class Ball implements Entity {
  z = 0; vz = 0; rot = 0; r = 60; gone = false; /** 몸에 안고 있는 판다 */ held: Actor | null = null; sortY?: number;
  private path: Path | null = null; private sq = 0; private swap: { x: number; y: number } | null = null; private lx = 0;
  constructor(readonly w: World, public x: number, public y: number, private onTap: () => void) { this.lx = x; }
  get moving() { return !!this.path || this.z > 6; }
  get size() { return PLAY.ball.r * depth(this.y); }
  go(x: number, y: number, { sec, arc = 0, hops = 0 }: { sec?: number; arc?: number; hops?: number } = {}) {
    const d = Math.hypot(x - this.x, y - this.y); this.path = { x0: this.x, y0: this.y, x1: clamp(x, GROUND.x0 - 40, GROUND.x1 + 40), y1: clamp(y, GROUND.y0, 806), t: 0, sec: sec ?? clamp(d / PLAY.ball.speed, 0.55, 1.9), arc: Math.max(arc, 0), hops }; this.sortY = undefined;
  }
  /** 제자리에서 통 */
  pop(v = 260) { this.vz = v; }
  /** 판다가 안는다. 포즈가 공을 그리므로 여기서는 그리지 않는다 */
  hold(a: Actor) { const s = a.k * a.panda.scale, r = PLAY.ball.r * depth(a.y); this.path = null; this.z = this.vz = 0; this.held = a; this.swap = { x: this.x, y: this.y - r }; setCue(a.panda, { w: r / s, toy: { draw: (g) => { if (!this.swap) prop(g, 'ball', 0, 0, r / s / 20, this.rot, 2); } } }); }
  /** 놓는다. 몸에 있던 자리에서 이어진다 */
  drop() { const a = this.held; if (!a) return; const s = spotOf(a, 'toy'), r = PLAY.ball.r * depth(a.y); this.held = null; this.swap = null; this.x = clamp(s?.x ?? a.x, GROUND.x0 - 40, GROUND.x1 + 40); this.y = Math.min(806, a.y + 10); this.z = Math.max(0, this.y - (s?.y ?? a.y - r) - r); this.vz = 40; cue(a.panda).toy = { draw() {} }; }
  update(dt: number) {
    const p = this.path;
    if (this.held) { const a = this.held, s = spotOf(a, 'toy'); if (this.swap && s) { const k = 1 - Math.exp(-dt * 16); this.swap.x += (s.x - this.swap.x) * k; this.swap.y += (s.y - this.swap.y) * k; if (!a.panda.turning && Math.hypot(s.x - this.swap.x, s.y - this.swap.y) < 4) this.swap = null; } if (s) { this.x = s.x; this.y = a.y + 10; } this.sortY = a.y + 1; this.lx = this.x; return; }
    if (p) { p.t += dt; const u = Math.min(1, p.t / p.sec), e = p.arc ? u : 1 - (1 - u) ** 1.7; this.x = lerp(p.x0, p.x1, e); this.y = lerp(p.y0, p.y1, e); const h = p.hops ? Math.abs(Math.sin(u * Math.PI * p.hops)) * 34 * (1 - u) : 0, z = p.arc * 4 * u * (1 - u) + h; if (this.z > 4 && z < 4 && !this.vz) this.thud(0.5); this.z = Math.max(z, 0); this.vz = 0; if (u >= 1) this.path = null; }
    else if (this.z > 0 || this.vz) { this.vz -= 980 * dt; this.z += this.vz * dt; if (this.z <= 0) { this.z = 0; const v = -this.vz; this.vz = v > 90 ? v * PLAY.ball.bounce : 0; if (v > 90) this.thud(Math.min(1, v / 420)); } }
    this.rot += (this.x - this.lx) / this.size; this.lx = this.x; this.sq *= Math.exp(-dt * 11);
  }
  private thud(k: number) { this.sq = 0.24 * k; if (k > 0.3) sfx('bounce'); }
  draw(g: Ctx) {
    if (this.held && !this.swap) return; const r = this.size, x = this.swap?.x ?? this.x, y = this.swap?.y ?? this.y - this.z - r * (1 - this.sq * 0.7);
    if (!this.swap) puff(g, this.x, this.y, r * (1.15 - Math.min(0.5, this.z / 260)), r * 0.34, [112, 124, 92], 0.5 - Math.min(0.34, this.z / 400)); g.save(); g.translate(x, y); g.scale(1 + this.sq * 0.6, 1 - this.sq); prop(g, 'ball', 0, 0, r / 20, this.rot, 3); g.restore();
  }
  tap() { this.onTap(); return true; }
}

const PASSED = { asked: false, n: 0 };
export class BallGame {
  ball: Ball | null = null; private chain = { ...PASSED }; private styles = new Map<PandaId, string>(); private quiet = 0;
  constructor(readonly w: World) { w.onTick((dt) => this.tick(dt)); }
  get idle() { return !!this.ball && !this.ball.held && !this.ball.moving && this.quiet > 2.5; }
  /** 공이 없으면 화면 아래쪽에서 통통 굴러 들어온다 */
  private bring(x: number): Ball { if (this.ball) return this.ball; const w = this.w, b = new Ball(w, clamp(lerp(w.camera.x, x, 0.4), GROUND.x0, GROUND.x1), floor(w), () => this.tapBall()); b.z = 150; this.ball = b; w.entities.push(b); return b; }
  /** 처음 장난감 상자를 열면 가운데 앞에 공이 톡 떨어진다 */
  offer() { if (!this.ball) { const b = this.bring(this.w.camera.x); b.x = this.w.camera.x; b.z = 240; } else if (!this.ball.held && (!this.w.camera.sees(this.ball.x, 30) || this.ball.y > floor(this.w))) this.ball.go(this.w.camera.sees(this.ball.x, 30) ? this.ball.x : this.w.camera.x, floor(this.w), { hops: 3 }); }
  /** 공을 누르면 가까운 판다에게 굴러간다 */
  tapBall() { const b = this.ball; if (!b || b.held) return; const a = this.ready(b).sort((p, q) => p.distance(b) - q.distance(b))[0]; if (a) this.throwTo(a); else { b.pop(330); sfx('bounce'); } }
  private ready(at: { x: number; y: number }, not: Actor | null = null) { return this.w.actors.filter((a) => a !== not && canPlay(a) && a.brain.free(PRIO.asked) && !a.attending && !a.asleep && a.distance(at) < 760); }

  /** 아이가 판다에게 굴려 준다 */
  throwTo(a: Actor): boolean {
    if (!canPlay(a) || a.brain.prio > PRIO.asked) return false; const b = this.bring(a.x); if (b.held === a) { a.panda.pat(1); a.express('happy', 1.5); return true; } if (b.held) { b.held.brain.stop(); }
    this.chain = { asked: true, n: 0 }; sfx('bounce'); this.toward(a, b, PRIO.asked); this.chase(a); return true;
  }
  /** 빈 땅을 누르면 그리로 굴러가고, 신난 아이가 쫓아간다 */
  rollTo(x: number, y: number) {
    y = Math.min(y, floor(this.w)); const b = this.bring(x); if (b.held) return; b.go(x, y, { hops: 2 }); sfx('bounce'); this.chain = { asked: true, n: 0 };
    const a = this.ready({ x, y }).sort((p, q) => p.distance({ x, y }) - q.distance({ x, y }) + (q.temper.bold - p.temper.bold) * 160)[0]; if (a) { b.go(x, y, { hops: 2 }); void a.brain.perform('ball', this.fetch(a, b), PRIO.asked); }
  }
  /** 공이 갈 자리: 판다 바로 앞 옆 */
  private toward(a: Actor, b: Ball, prio: number, arc = 0) { const s = this.sideOf(a, b), x = a.x + s * a.width * 0.42, y = a.y + 14; b.go(x, y, { hops: arc ? 0 : 3, arc }); void a.brain.perform('ball', this.receive(a, b, s, x, y), prio); }
  private sideOf(a: Actor, b: Ball): -1 | 1 { return a.x < GROUND.x0 + 60 ? 1 : a.x > GROUND.x1 - 60 ? -1 : b.x < a.x ? -1 : 1; }
  /** 옆에서 보던 씩씩한 아이가 굴러가는 공을 졸졸 쫓아간다 */
  private chase(not: Actor) { const b = this.ball!, a = this.ready(b, not).find((o) => o.temper.bold > 0.7 && o.role === 'kid' && o.canWalk); if (!a || Math.random() > 0.55) return; void a.brain.perform('chase', function* (): Script { a.express('happy', 2); yield* a.walkTo(b.x, b.y, { run: 0.9, gap: 40, follow: () => ({ x: b.x + (a.x < b.x ? -120 : 120), y: b.y - 6 }) }); yield* a.pose('sit', { sec: 0.35 }); yield* a.react('hop'); }, PRIO.social); }

  // ---------- 받는 모습 ----------
  private *watch(a: Actor, b: Ball, max = 3): Script { let t = 0; while (b.moving && t < max) { a.lookAt(b.x, b.y - b.z - 20, 0.4); t += yield; } }
  private *receive(a: Actor, b: Ball, side: -1 | 1, x: number, y: number): Script {
    if (a.y > floor(this.w)) { yield* comeUp(a); y = a.y + 14; b.go(x, y, { hops: 2 }); }
    if (a.panda.pose !== 'sit') { if (a.panda.lying || a.asleep) a.express('surprised', 0.8); yield* a.pose('sit', { sec: 0.35 }); } const known = memory.get().ball[a.id] ?? 0;
    if (a.temper.bold > 0.9 && a.canWalk && Math.random() < 0.6) { yield* this.charge(a, b); return; }
    if (a.temper.bold < 0.2 && known < PLAY.braveAfter) { yield* this.shy(a, b, side); return; }
    a.express('cheery', 2); a.panda.to('reach', { sec: 0.3 }); yield* this.watch(a, b); if (Math.hypot(b.x - x, b.y - y) > 60 || b.held) { yield* a.pose('sit', { sec: 0.3 }); return; }
    yield* this.act(a, b, side);
  }
  /** 공을 갖고 노는 방식. 바로 앞과 같은 것은 하지 않는다 */
  private *act(a: Actor, b: Ball, side: -1 | 1): Script {
    const menu: Record<PandaId, string[]> = { mom: ['cuddle', 'bat'], dad: ['belly', 'belly', 'bat'], first: ['bat', 'topple', 'bat'], gom: ['cuddle', 'bat'], hu: ['topple', 'bat', 'topple'] }, l = menu[a.id].filter((s) => s !== this.styles.get(a.id)), s = l[(Math.random() * l.length) | 0]; this.styles.set(a.id, s);
    memory.change((d) => { d.ball[a.id] = (d.ball[a.id] ?? 0) + 1; });
    if (s === 'bat') yield* this.bat(a, b, side); else if (s === 'belly') yield* this.belly(a, b); else yield* this.hug(a, b, s === 'topple');
  }
  /** 두 앞발로 통! */
  private *bat(a: Actor, b: Ball, side: -1 | 1, quick = false): Script {
    const c = setCue(a.panda, { v: side }), sec = quick ? 0.6 : 0.85; a.panda.to('play-bat', { sec: 0.2 }); a.panda.lookAt(side * 0.7, 0.5, 1); let hit = false, t = 0;
    while (t < sec) { t += yield; c.u = Math.min(1, t / sec); if (!hit && c.u > 0.54) { hit = true; a.panda.pat(0.8); sfx('bounce', a); this.w.fx.burst('spark', b.x, b.y - 26, { n: 3, k: 0.5, spread: 46, life: 0.5, stagger: 0 }); this.pass(a, b); } }
    a.express('happy', 1.8); yield* a.pose('sit', { sec: 0.35 }); let u = 0; while (u < 1.3) { u += yield; a.lookAt(b.x, b.y - b.z - 20, 0.4); } if (Math.random() < 0.5) yield* a.react(a.temper.active > 0.6 ? 'hop' : 'nod');
  }
  /** 꼭 껴안기. topple이면 껴안은 채 뒤로 벌러덩 */
  private *hug(a: Actor, b: Ball, topple: boolean): Script {
    try {
      b.hold(a); a.panda.to('play-hug', { sec: 0.3 }); a.express(topple ? 'happy' : 'tender', 2.4); sfx('hug', a); yield* a.wait(topple ? 1 : 1.5); a.hearts(1, 0.5); joy(a, 'ball', this.chain.asked);
      if (topple) { a.express('surprised', 0.7); cue(a.panda).v = 1; a.panda.to('play-lie', { dir: a.x < 330 ? 1 : a.x > 870 ? -1 : a.dir, sec: 0.42 }); yield* a.wait(0.45); a.panda.pat(1.4); sfx('bounce', a); a.express('happy', 3); yield* a.wait(2.4); a.panda.to('play-hug', { sec: 0.5 }); yield* a.wait(0.7); }
      else { a.panda.stroke(0.3, 0.6); yield* a.wait(1.2); }
      a.express('cheery', 1.6); b.drop(); a.panda.to('cheer', { sec: 0.25 }); this.pass(a, b, true); yield* a.wait(0.7); yield* a.pose('sit', { sec: 0.4 }); yield* a.wait(0.8);
    } finally { if (b.held === a) b.drop(); }
  }
  /** 판돌: 벌러덩 누워 배 위에 올려놓고 통통 튀긴다. 마지막은 배로 뻥 */
  private *belly(a: Actor, b: Ball): Script {
    const dir = a.x < 330 ? 1 : a.x > 870 ? -1 : a.dir; a.express('happy', 1.4);
    try {
      b.hold(a); const c = cue(a.panda); a.panda.to('play-hug', { sec: 0.3 }); yield* a.wait(0.7); a.express('cheery', 6); a.panda.to('play-lie', { dir, sec: 0.7 }); yield* a.wait(1.2); a.panda.pat(1); joy(a, 'ball', this.chain.asked);
      const s = a.k * a.panda.scale; for (const [h, sec] of [[26, 0.42], [52, 0.58], [92, 0.8], [40, 0.5]] as const) { let t = 0; a.panda.pat(0.9); a.panda.S.jelly.d += 0.9; sfx('bounce', a); while (t < sec) { t += yield; const u = Math.min(1, t / sec); c.u = (h / s) * 4 * u * (1 - u); a.panda.lookAt(dir * 0.3, -0.3 - h / 200, 0.3); } c.u = 0; yield* a.wait(0.08); }
      a.express('soothed', 1.2); yield* a.wait(1.1); a.express('happy', 2.4); a.panda.S.jelly.d += 2; sfx('bounce', a); b.drop(); this.pass(a, b, true, 90); yield* a.wait(1.6);
    } finally { if (b.held === a) b.drop(); }
    yield* a.pose('sit', { sec: 0.8 }); yield* a.react('giggle');
  }
  /** 누룽지: 일단 달려들었다가 공에 걸려 데굴데굴 */
  private *charge(a: Actor, b: Ball): Script {
    a.express('happy', 3); sfx('step', a); yield* a.walkTo(b.x, b.y, { run: 1, follow: () => ({ x: b.x, y: b.y - 6 }), gap: a.width * 0.42 }); const d = b.x < a.x ? -1 : 1; if (b.held) return;
    b.go(b.x + d * 90, b.y, { sec: 0.95, arc: 110 }); sfx('bounce', a); a.dir = d; a.panda.dir = d; a.panda.react('tumble'); let t = 0; while (a.panda.reacting && t < 3) { const dt = yield; t += dt; if (t > 0.55 && t < 1.5) a.x = clamp(a.x + d * 95 * dt, GROUND.x0, GROUND.x1); }
    yield* a.pose('sit', { sec: 0.35 }); a.say('dizzy', 1.5); a.express('surprised', 0.8); yield* a.wait(1); yield* a.react('giggle'); joy(a, 'ball', this.chain.asked);
    yield* a.walkTo(b.x - d * a.width * 0.42, b.y - 14, { run: 0.6 }); yield* a.pose('sit', { sec: 0.3 }); if (!b.held) yield* this.act(a, b, b.x < a.x ? -1 : 1);
  }
  /** 누누: 멀찍이서 한참 보다가, 한 발로 톡. 공이 움직이면 움찔. 몇 번 놀고 나면 겁이 없어진다 */
  private *shy(a: Actor, b: Ball, side: -1 | 1): Script {
    a.express('surprised', 0.9); b.go(a.x + side * a.width * 1.05, a.y + 18, { hops: 2 }); yield* this.watch(a, b); a.say('question', 2); a.express('curious', PLAY.shyWatch); let t = 0; while (t < PLAY.shyWatch) { t += yield; a.panda.S.pitch.t = 0.2; a.lookAt(b.x, b.y - 10, 0.4); }
    yield* a.walkTo(b.x - side * a.width * 0.46, b.y - 14); yield* a.pose('sit', { sec: 0.4 }); a.lookAt(b.x, b.y, 1.4); yield* a.wait(0.7);
    const c = setCue(a.panda, { v: side }); a.panda.to('play-bat', { sec: 0.3 }); t = 0; let hit = false; while (t < 1.3) { t += yield; c.u = Math.min(1, t / 1.3); if (!hit && c.u > 0.56) { hit = true; b.pop(120); b.go(b.x + side * 26, b.y, { sec: 0.5 }); sfx('pop', a); a.express('surprised', 0.9); } }
    yield* a.pose('sit', { sec: 0.3 }); yield* a.wait(0.8); a.express('shy', 1.6); yield* a.wait(0.8); joy(a, 'ball', this.chain.asked); memory.change((d) => { d.ball[a.id] = (d.ball[a.id] ?? 0) + 1; }); yield* a.walkTo(b.x - side * a.width * 0.44, b.y - 14); yield* a.pose('sit', { sec: 0.3 }); if (!b.held) yield* this.bat(a, b, side);
  }
  /** 굴러간 공을 쫓아가서 갖고 논다 */
  private *fetch(a: Actor, b: Ball): Script {
    if (a.temper.bold < 0.2 && (memory.get().ball[a.id] ?? 0) < PLAY.braveAfter) { yield* this.shy(a, b, a.x < b.x ? 1 : -1); return; }
    if (a.temper.bold > 0.9 && a.canWalk && Math.random() < 0.6) { yield* this.charge(a, b); return; }
    a.express('cheery', 2); const s = a.x < b.x ? 1 : -1; yield* a.walkTo(b.x, b.y, { run: a.temper.active, follow: () => ({ x: b.x - s * a.width * 0.42, y: b.y - 14 }) }); yield* a.pose('sit', { sec: 0.35 }); if (!b.held && a.distance(b) < 190) yield* this.act(a, b, b.x < a.x ? -1 : 1);
  }
  // ---------- 보내기 ----------
  /** 다음은 누구에게? 다른 판다나 아이에게 */
  private pass(a: Actor, b: Ball, soft = false, arc = 0) {
    const near = this.ready(a, a), id = passTo(playerOf(a), near.map((o) => ({ p: playerOf(o), far: a.distance(o) })), this.chain.n, Math.random), to = id === 'child' ? null : this.w.actor(id); if (!soft) joy(a, 'ball', this.chain.asked);
    if (to) { this.chain.n++; this.toward(to, b, this.chain.asked ? PRIO.asked : PRIO.social, Math.max(arc, a.temper.bold > 0.6 ? 70 : 0)); return; }
    this.chain.n = 0; const c = this.w.camera, half = Math.min(c.viewW / 2 - 40, 540), d = a.x > c.x + 40 ? -1 : a.x < c.x - 40 ? 1 : Math.random() < 0.5 ? -1 : 1, x = clamp(a.x + d * (a.width * 0.5 + rand(90, 190)), c.x - half, c.x + half);
    b.go(clamp(x, GROUND.x0, GROUND.x1), floor(this.w), { hops: 3, arc: arc || (a.temper.bold > 0.6 ? 60 : 0) }); // 아이에게 돌아온다
  }
  /** 가만히 있는 공을 보고 판다들이 스스로 논다 */
  *ownPlay(a: Actor): Script { const b = this.ball; if (!b || !this.idle) return; this.chain = { asked: false, n: 1 }; this.quiet = 0; yield* this.fetch(a, b); }
  wish(a: Actor) { return this.idle && canPlay(a) && a.canWalk && this.w.time !== 'night' && a.distance(this.ball!) < 620 ? 0.12 + a.temper.active * 0.4 : 0; }
  private tick(dt: number) {
    const b = this.ball; if (!b) return; if (b.gone) { this.ball = null; return; } this.quiet = b.held || b.moving ? 0 : this.quiet + dt; if (b.held && b.held.brain.doing !== 'ball') b.drop();
    if (this.quiet < 1) for (const a of this.w.actors) if (canPlay(a) && !a.asleep && a !== b.held && a.panda.pose === 'sit' && a.brain.prio <= PRIO.idle && a.distance(b) < 520) a.lookAt(b.x, b.y - b.z - 30, 0.4); // 앉아 있던 판다들은 공을 눈으로 좇는다
  }
}
