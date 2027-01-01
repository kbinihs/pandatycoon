// panda.ts — DNA + 나이 + 포즈 + 표정 => 살아 있는 판다 한 마리(그림과 몸놀림만. 마을에서의 행동은 src/behavior).
import { clamp, rng, smooth, type Ctx } from './paint';
import { Parts, shadow, type Drawable } from './parts';
import { Spring } from './spring';
import { EXPR, EXPR_KEYS, type Expr, type ExprName } from './expressions';
import { blend, freeze, mirror, swapSides, type Frame } from './frame';
import { getPose, allPoses, type PoseDef, type PoseId, type PoseKit } from './pose';
import { drawHead } from './head';
import { getReaction, type Act, type BodyMove } from './reactions';
import { SWING } from './poses/walk';
import type { DNA } from './dna';
import './tricks';

import.meta.glob('./poses/*.ts', { eager: true }); // 포즈는 파일을 두기만 하면 등록된다

const { sin, cos, PI, max, min } = Math;
let _sc: Ctx | undefined; const scratch = () => (_sc ??= Object.assign(document.createElement('canvas'), { width: 2, height: 2 }).getContext('2d')!);
export type Zone = 'head' | 'cheek' | 'belly' | 'back';
const still: BodyMove = { y: 0, sq: 0, roll: 0, lean: 0, rock: 0, arm: 0, spin: 0, x: 0 };

export class Panda {
  parts: Parts; t: number;
  /** 보는 쪽. 옆모습 포즈에서만 쓴다 */
  dir: -1 | 1 = -1;
  readonly S = {
    yaw: new Spring(0, 1.1, 0.8), pitch: new Spring(0, 1.1, 0.8), tilt: new Spring(0, 1.0, 0.65), lx: new Spring(0, 3.2, 0.9), ly: new Spring(0, 3.2, 0.9),
    earL: new Spring(0, 5, 0.28), earR: new Spring(0, 5, 0.28), arm: new Spring(0, 1.5, 0.75), wig: new Spring(0, 1.6, 0.5), leg: new Spring(0, 2, 0.4), up: new Spring(0, 2.6, 0.55),
    /** 손길 따라 머리가 기우는 정도 */ hx: new Spring(0, 1.8, 0.7), hy: new Spring(0, 1.8, 0.7), /** 손 쪽으로 온몸을 기대는 정도 */ lean: new Spring(0, 1.5, 0.8),
    /** 온몸 말랑임 */ jelly: new Spring(0, 3.1, 0.3), run: new Spring(0, 1.6, 0.9),
  };
  private E = {} as Record<keyof Expr, Spring>;
  /** 이번 프레임의 표정 값 */
  Ev = { ...EXPR.calm } as Expr;
  /** 평소 표정 */
  mood: ExprName; expr: ExprName;
  private temp: { e: ExprName; until: number } | null = null;
  act: Act | null = null; B: BodyMove = { ...still };
  blink = 0; pop = 0; squeak = 0;
  chewAmt = 0; biting = 0; stride = 0;
  /** 손에 쥐거나 배에 올린 먹이 그림. 없으면 대나무. 원점은 쥔 곳, 입에 닿는 끝은 y = -46 */
  held: Drawable | null = null;
  /** 엄마가 안고 있는 갓난아기들 */
  babies: Panda[] = [];
  /** 땅에서 떠오른 높이(배율 1 기준). 콩콩 뛰어 옮길 때처럼 바깥에서 준다 */
  hop = 0;
  /** 그림자를 그릴지. 놀이기구 위에서는 끈다 */
  grounded = true;
  /** 숨은 채 두리번거리지 않기(정면 고정) */
  steady = false;

  private home: PoseId = 'sit'; private guest: PoseId | null = null;
  private now: PoseDef; private from: { def: PoseDef; dir: -1 | 1 } | { snap: Frame } | null = null; private w = 1; private dur = 0.5; private nowDir: -1 | 1 = -1;
  private last: Frame | null = null; private warmed = new Set<PoseId>(); private want: PoseId | null = null;
  private r: () => number; private next = { blink: 0, look: 0, ear: 0, foot: 0 }; private blinkT = -1; private lastV = -1; private gaze: { x: number; y: number; t: number } | null = null;
  private chewT: number; private chewLen: number; private touch: { x: number; y: number; t: number; belly: boolean } | null = null;

  constructor(readonly dna: DNA, public age: number, res: number, seed = dna.seed) {
    this.parts = new Parts(dna, age, res); this.r = rng(seed * 7 + 3); this.t = rng(seed)() * 20; const r = this.r;
    this.mood = this.expr = dna.mood; for (const k of EXPR_KEYS) this.E[k] = new Spring(EXPR[this.mood][k], 2.6, 0.85); this.E.puff.f = 1.8;
    this.next = { blink: this.t + 1 + r() * 3, look: this.t + 0.5 + r() * 2, ear: this.t + 1 + r() * 4, foot: this.t + 1 + r() * 3 };
    this.chewT = r() * 3; this.chewLen = 3.4 + r() * 1.6;
    this.home = this.newborn ? 'newborn' : 'sit'; this.now = getPose(this.home)!;
  }
  get newborn() { return this.age < 0.5; }
  /** 화면 배율에 곱해지는 몸집 */
  get scale() { return this.parts.m.scale; }
  get pose() { return this.home; }
  /** 지금 실제로 보이는 포즈(반응 때문에 잠시 바뀐 것 포함) */
  get showing() { return this.now.id; }
  get lying() { return this.now.view === 'side' && !this.now.lively; }
  get asleep() { return this.now.id === 'sleep'; }
  get turning() { return this.w < 1; }

  // ---------- 포즈 ----------
  can(id: PoseId) { const d = getPose(id); return !!d && !this.newborn && (d.fits?.(this.age) ?? true); }
  /** 포즈 바꾸기. sec 동안 부드럽게 넘어간다. 아직 굽지 않은 포즈면 다 굽는 대로 바꾼다 */
  to(id: PoseId, { dir = this.dir, sec = 0.55 }: { dir?: -1 | 1; sec?: number } = {}) {
    if (this.newborn) id = 'newborn'; else if (!this.can(id)) id = 'sit';
    this.dir = dir; this.home = id; this.shift(sec);
  }
  /** 반응하는 동안만 다른 포즈로. null이면 원래 포즈로 돌아간다 */
  visit(id: PoseId | null, sec = 0.4) { if (id === this.guest || (id && !this.can(id))) return; this.guest = id; this.shift(sec); }
  private shift(sec: number) {
    const def = getPose(this.guest ?? this.home)!; if (def === this.now && (def.view === 'front' || this.dir === this.nowDir)) return;
    if (!this.warmed.has(def.id)) { this.want = def.id; return; }
    this.want = null;
    this.from = this.w < 1 && this.last ? { snap: freeze(this.last) } : { def: this.now, dir: this.nowDir };
    this.now = def; this.nowDir = this.dir; this.w = 0; this.dur = max(0.12, sec); this.S.jelly.d -= 0.35;
  }

  // ---------- 굽기 ----------
  ready(id: PoseId = 'sit') { return this.warmed.has(this.newborn ? 'newborn' : id); }
  /** 나눠 굽기: ms만큼만 굽고, 시킨 포즈를 다 구웠으면 true. ids를 비우면 할 수 있는 포즈 전부 */
  warm(ms = 8, ids?: PoseId[]): boolean {
    const list = this.newborn ? ['newborn'] : (ids ?? allPoses().map((d) => d.id)).filter((id) => this.can(id));
    const end = performance.now() + ms;
    for (const id of list) {
      if (this.warmed.has(id)) continue; const left = end - performance.now(); if (left <= 0) return false;
      Parts.budget = left; Parts.miss = 0;
      try { const g = scratch(); g.save(); this.paint(g, getPose(id)!.frame(this.kit())); g.restore(); } finally { Parts.budget = null; }
      if (Parts.miss) return false; this.warmed.add(id);
    }
    if (this.want && this.warmed.has(this.want)) this.shift(this.dur || 0.5);
    return true;
  }
  /** 같은 판다를 더 곱게(또는 자란 모습으로) 다시 구울 때. 다 구운 Parts 로 바꿔 끼운다 */
  swapParts(p: Parts, poses: PoseId[]) { const old = this.parts; this.parts = p; this.age = p.age; this.warmed = new Set(poses); return old; }
  /** 다른 해상도로 구울 준비를 하는 그림자 판다 */
  twin(res: number, age = this.age) { return new Panda(this.dna, age, res); }
  get warmedPoses() { return [...this.warmed]; }

  // ---------- 표정과 눈길 ----------
  /** 잠깐 짓는 표정 */
  express(e: ExprName, sec = 1.6) { this.temp = { e, until: this.t + sec }; }
  clearExpress() { this.temp = null; }
  /** 화면 기준 방향(-1~1)으로 눈길을 준다 */
  lookAt(x: number, y: number, sec = 2.6) { this.gaze = { x: clamp(x, -1, 1), y: clamp(y, -1, 1), t: sec }; }
  perk() { const a = 6 + this.r() * 5; this.S.earL.d -= a; this.S.earR.d += a * (0.6 + this.r() * 0.7); this.pop = 1; if (this.r() < 0.35 && this.blinkT < 0) this.blinkT = 0; }
  /** 손길: 화면 기준 방향(-1~1)으로 머리를 기댄다. 문지르는 동안 계속 부른다 */
  stroke(x: number, y: number, belly = false) { this.touch = { x: clamp(x, -1, 1), y: clamp(y, -1, 1), t: 0.4, belly }; }
  /** 제일 좋아하는 곳을 만졌다: 발을 구르고 귀를 떤다. 문지르는 동안 계속 부른다 */
  enjoy() { this.joy = 1; }
  private joy = 0;
  /** 토닥 */
  pat(k = 1) { this.S.jelly.d += 1.1 * k; this.S.earL.d -= 3 * k; this.S.earR.d += 3 * k; this.S.wig.d += (this.r() - 0.5) * 6; }

  // ---------- 반응 ----------
  get reacting() { return !!this.act; }
  /** 톡! 귀와 눈은 바로, 몸은 조금 뒤에. 이미 반응 중이면 귀와 눈만 */
  react(name: string, { dir }: { dir?: -1 | 1 } = {}): boolean {
    const def = getReaction(name); this.perk(); this.S.wig.d += (this.r() - 0.5) * 8; if (!def || (this.act && this.act.t < this.act.d + 0.9)) return false;
    const r = this.r; let v: number; do v = (r() * 3) | 0; while (v === this.lastV); this.lastV = v;
    this.act = { name, t: 0, d: def.quick ? 0.4 + r() * 0.08 : 0.42 + r() * 0.36, dir: dir ?? (r() < 0.5 ? -1 : 1), amp: 0.8 + r() * 0.4, n: 2 + ((r() * 3) | 0), v, f: 0.9 + r() * 0.25, stage: -1 };
    return true;
  }
  stopReaction() { this.act = null; this.visit(null, 0.35); }
  /** 걸음 진행. 실제로 움직인 거리(그릴 때의 배율 1 기준)를 넣는다 */
  walked(dist: number) { this.stride += dist / this.strideLength; }
  /** 걸음 한 바퀴에 나아가는 거리(배율 1 기준) */
  get strideLength() { const run = clamp(this.S.run.v); return (2 * sin(SWING * (1 + run * 0.35)) * 0.78 * this.parts.m.bodyH * 0.42 * this.scale) / (0.62 - run * 0.1); }

  breath(rate = 0.27) { const p = (this.t * rate) % 1; return p < 0.42 ? smooth(0, 0.42, p) : 1 - smooth(0.42, 0.95, p); }

  // ---------- 시간 ----------
  update(dt: number) {
    dt = min(dt, 0.05); const t = (this.t += dt), n = this.next, r = this.r, S = this.S;
    if (this.blinkT < 0 && t > n.blink) { this.blinkT = 0; n.blink = t + (r() < 0.18 ? 0.32 : 2 + r() * 3.6); }
    if (this.blinkT >= 0) { this.blinkT += dt; const b = this.blinkT; this.blink = b < 0.07 ? b / 0.07 : b < 0.11 ? 1 : max(0, 1 - (b - 0.11) / 0.16); if (b > 0.28) { this.blinkT = -1; this.blink = 0; } }
    if (!this.steady && t > n.look) { const big = r() < 0.55; S.yaw.t = big ? (r() - 0.5) * 0.7 : 0; S.pitch.t = big ? (r() - 0.5) * 0.4 : 0; S.tilt.t = (r() - 0.5) * 7; S.lx.t = S.yaw.t * 1.4; S.ly.t = S.pitch.t; n.look = t + 1.6 + r() * 3.4; }
    if (t > n.ear) { const e = r() < 0.5 ? S.earL : S.earR; e.d += (r() < 0.5 ? -1 : 1) * 7; n.ear = r() < 0.3 ? t + 0.22 : t + 2 + r() * 5; }
    if (t > n.foot) { S.wig.d += (r() - 0.5) * 9; S.leg.d += (r() - 0.5) * 6; n.foot = t + 1.4 + r() * 3; }
    if (this.expr === 'sleepy') { const u = (t * 0.16) % 1, nod = smooth(0.35, 0.8, u) * (1 - smooth(0.84, 0.9, u)); this.E.open.t = 0.34 - nod * 0.3; this.E.pitch.t = 0.8 + nod * 0.55; } // 꾸벅… 화들짝
    // 씹기: 우물우물 N번 → 꿀꺽 쉬고 → 한 입 더
    this.chewT += dt; if (this.chewT > this.chewLen) { this.chewT = 0; this.chewLen = 3.4 + r() * 1.8; }
    this.biting = smooth(0, 0.35, this.chewT) * (1 - smooth(0.45, 0.95, this.chewT)); S.arm.t = this.biting;
    this.chewAmt = smooth(0.7, 1.0, this.chewT) * (1 - smooth(this.chewLen - 0.7, this.chewLen - 0.35, this.chewT));
    if (this.gaze) { const q = this.gaze; S.lx.t = q.x * 1.15; S.ly.t = q.y * 1.1; S.yaw.t = q.x * 0.55; S.pitch.t = q.y * 0.4; q.t -= dt; if (q.t <= 0) { this.gaze = null; n.look = t + 0.3; } else n.look = t + 1; }
    if (this.touch) { const q = this.touch; q.t -= dt; S.hx.t = q.x * 24; S.hy.t = q.y * 14; S.tilt.t = q.x * 13; S.lean.t = q.x * 0.06; n.look = t + 0.8; if (q.belly) { S.wig.d += (r() - 0.5) * 60 * dt; S.leg.d += (r() - 0.5) * 60 * dt; } if (q.t <= 0) this.touch = null; } else S.hx.t = S.hy.t = S.lean.t = 0;
    if (this.joy > 0.02) { this.joy *= Math.exp(-dt * 2.2); const j = this.joy, w = sin(t * 34); S.earL.d += w * 95 * j * dt; S.earR.d -= w * 95 * j * dt; S.leg.d += sin(t * 21) * 60 * j * dt; S.wig.d += sin(t * 24) * 50 * j * dt; S.jelly.d += sin(t * 21) * 5 * j * dt; } else this.joy = 0;
    this.runAct(dt);
    if (this.w < 1) { this.w = min(1, this.w + dt / this.dur); if (this.w === 1) { this.from = null; S.jelly.d += 0.75; } }
    // 표정: 반응 > 잠깐 표정 > 포즈 표정 > 평소 기분
    if (this.temp && t > this.temp.until) this.temp = null;
    const e = this.act?.expr ?? this.temp?.e ?? this.now.expr ?? this.mood; if (e !== this.expr) { this.expr = e; for (const k of EXPR_KEYS) this.E[k].t = EXPR[e][k]; }
    for (const k in S) S[k as keyof typeof S].step(dt); for (const k of EXPR_KEYS) this.E[k].step(dt);
    for (const b of this.babies) b.update(dt);
  }
  private runAct(dt: number) {
    this.pop *= Math.exp(-dt * 3.2); this.squeak *= Math.exp(-dt * 5); Object.assign(this.B, still); const a = this.act;
    if (a) { a.t += dt; const u = a.t - a.d; if (u > 0) { const end = getReaction(a.name)!.run(u, a, this.B, this); if (u > end) { this.act = null; this.visit(null, 0.4); Object.assign(this.B, still); } } }
    this.S.up.t = this.B.arm; this.B.arm = clamp(this.S.up.v, -0.1, 1.15);
  }

  // ---------- 그리기 ----------
  private kit(): PoseKit {
    const parts = this.parts, p = parts.m, S = this.S, t = this.t;
    return {
      panda: this, parts, p, t, L: p.bodyH * 0.57, T: p.bodyW * 0.66, breath: (rate) => this.breath(rate), chew: this.chewAmt, bite: S.arm.v, wig: S.wig.v, leg: S.leg.v, lift: this.B.arm, rock: this.B.rock,
      joy: this.joy, stride: this.stride, run: clamp(S.run.v), held: this.held ?? parts.bamboo(),
      jaw: (eating) => { if (!eating) return { x: 0, y: 0, open: 0 }; const f = t * 2 * PI * 2.05, a = this.chewAmt; return { x: cos(f) * 4.2 * a, y: (0.5 + 0.5 * sin(f)) * 6 * a, open: this.biting * 0.55 }; }, // 옆니로 갈 듯 타원 궤적
      limb: (slot, name, spine, seed, x = 0, y = 0, rot = 0, opts) => ({ slot, art: parts.limb(name, spine, seed, opts), x, y, rot, sx: 1, sy: 1, alpha: 1 }),
    };
  }
  private frameOf(def: PoseDef, dir: number, kit: PoseKit): Frame { const f = def.frame(kit); return def.view === 'side' && dir > 0 ? mirror(f) : f; }
  /** 이번 순간의 배치. 전환 중이면 두 포즈를 섞은 결과 */
  compose(): Frame {
    const kit = this.kit(); let f = this.frameOf(this.now, this.nowDir, kit);
    const o = this.from;
    if (o && this.w < 1) { // 옆모습(오른쪽) ↔ 정면은 왼쪽·오른쪽 이름을 맞춰 준다
      const right = this.now.view === 'side' && this.nowDir > 0; if (right && ('snap' in o || o.def.view === 'front')) swapSides(f);
      let g = 'snap' in o ? o.snap : this.frameOf(o.def, o.dir, kit); if (!('snap' in o) && o.def.view === 'side' && o.dir > 0 && this.now.view === 'front') g = swapSides(g);
      f = blend(g, f, this.w);
    }
    const h = f.places.find((p) => p.slot === 'head'); if (h) { h.x += this.S.hx.v; h.y += this.S.hy.v; }
    return (this.last = f);
  }
  draw(ctx: Ctx, x: number, y: number, scale = 1) {
    const V = this.Ev, S = this.S, B = this.B; for (const k of EXPR_KEYS) V[k] = this.E[k].v;
    V.lx += S.lx.v; V.ly += S.ly.v; V.pupil += this.pop * 0.14; if (V.open > 0.6) V.open += this.pop * 0.12; V.ear += this.pop * 0.5;
    const f = this.compose(), p = this.parts.m, k = scale * this.scale, high = B.y + this.hop / this.scale, up = 1 - min(0.35, high / 160);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.imageSmoothingQuality = 'medium';
    if (this.grounded) shadow(ctx, f.shade[0] + p.bodyW * B.roll * 0.8, 1, f.shade[1] * up, f.shade[2] * up, 0.3 * up);
    const jelly = B.sq + clamp(S.jelly.v, -0.12, 0.12), R = p.bodyW * 0.95, T = p.bodyW * 0.66;
    if (B.roll) { ctx.translate(R * B.roll * 0.85, -R); ctx.rotate(B.roll); ctx.translate(0, R); }
    if (B.spin) { const hx = p.bodyH * 0.35 * this.dir, lift = max(0, 88 - T + hx * sin(B.spin) - T * 0.28 * cos(B.spin)); ctx.translate(0, -T - lift); ctx.rotate(B.spin); ctx.translate(0, T); }
    ctx.translate(B.x, -high); ctx.rotate(B.lean + S.lean.v); ctx.scale(1 + jelly * 0.6, 1 - jelly);
    this.paint(ctx, f); ctx.restore();
  }
  private paint(ctx: Ctx, f: Frame) {
    for (const q of f.places) {
      if (q.alpha <= 0.01) continue; ctx.save(); if (q.alpha < 1) ctx.globalAlpha *= q.alpha; ctx.translate(q.x, q.y);
      if (q.head) { ctx.rotate(q.rot + (q.head.back ? this.S.tilt.v : this.Ev.tilt + this.S.tilt.v) * PI / 180); if (q.sx !== 1 || q.sy !== 1) ctx.scale(q.sx, q.sy); drawHead(this, ctx, q.head); } else { ctx.rotate(q.rot); if (q.sx !== 1 || q.sy !== 1) ctx.scale(q.sx, q.sy); q.art.draw(ctx); }
      ctx.restore();
    }
  }

  // ---------- 닿기 ----------
  /** 머리 중심 위치(발밑 기준, 배율 1). 말풍선·하트·눈길 계산에 쓴다 */
  headPoint(): { x: number; y: number; r: number } {
    const k = this.scale, h = this.last?.places.find((p) => p.slot === 'head'); if (!h) return { x: (this.newborn ? 52 * (this.nowDir > 0 ? 1 : -1) : 0) * k, y: (this.newborn ? -44 : this.parts.m.headY) * k, r: (this.newborn ? 50 : 100) * k };
    return { x: h.x * k, y: (h.y - this.B.y) * k - this.hop, r: 100 * k };
  }
  /** 눈무늬 둘레의 점들(발밑 기준, 배율 1). 고개와 몸의 기울기까지 셈한다. side: 화면 왼쪽 눈 -1, 오른쪽 눈 1 */
  eyePatch(side: -1 | 1): { x: number; y: number }[] {
    const h = this.last?.places.find((p) => p.slot === 'head'); if (!h?.head || h.head.back) return []; const p = this.parts.m, d = this.dna, V = this.Ev, S = this.S, B = this.B, k = this.scale, yw = clamp(V.yaw + S.yaw.v + h.head.yaw, -1.2, 1.2), pt = clamp(V.pitch + S.pitch.v + h.head.pitch, -1, 1.45);
    const w = this.parts.patchSize, a = h.rot + ((V.tilt + S.tilt.v) * PI) / 180, lean = B.lean + S.lean.v, j = B.sq + clamp(S.jelly.v, -0.12, 0.12), turn = (x: number, y: number, r: number) => [x * cos(r) - y * sin(r), x * sin(r) + y * cos(r)];
    return Array.from({ length: 16 }, (_, i) => { const u = (i / 16) * 2 * PI, [ex, ey] = turn(cos(u) * (w.rx * 1.07 + 3), sin(u) * ((sin(u) < 0 ? w.up : w.dn) * 1.06 + 3), -w.rot), hx = (side * (p.eyeX * (1 + 0.05 * d.faceWide) * (1 - 0.08 * side * yw) + ex) + yw * 15) / h.head!.sq, hy = (p.eyeY + pt * 9 + ey) * h.head!.sq, [x, y] = turn(hx * h.sx, hy * h.sy, a), [bx, by] = turn((h.x + x) * (1 + j * 0.6), (h.y + y) * (1 - j), lean); return { x: (bx + B.x) * k, y: (by - B.y) * k - this.hop }; });
  }
  /** 누웠을 때 배의 꼭대기(발밑 기준, 배율 1)와 몸통 반길이 */
  belly(): { x: number; y: number; r: number } { const k = this.scale, p = this.parts.m, L = p.bodyH * 0.57, T = p.bodyW * 0.66; return { x: -this.nowDir * L * 0.2 * k, y: -(T * 1.9 + this.breath(0.4) * T * 0.045) * k, r: L * k }; }
  /** 몸통 상자(발밑 기준, 배율 1) */
  bodyBox(): { x0: number; x1: number; y0: number; y1: number } {
    const k = this.scale, p = this.parts.m; if (this.newborn) return { x0: -110 * k, x1: 110 * k, y0: -95 * k, y1: 10 * k };
    if (this.now.view === 'side') { const L = p.bodyH * 0.57 * 1.35, y = -p.bodyW * 1.45; return { x0: -L * k, x1: L * k, y0: y * k, y1: 6 * k }; }
    const w = p.footX + p.footR; return { x0: -w * k, x1: w * k, y0: -p.bodyH * k, y1: 6 * k };
  }
  /** 손가락이 닿은 부위. 닿지 않았으면 null. slack 만큼 넉넉하게 본다 */
  hit(x: number, y: number, slack = 0): Zone | null {
    const h = this.headPoint(), dx = x - h.x, dy = y - h.y, R = h.r * 1.08 + slack * 0.6;
    if (dx * dx + dy * dy < R * R) return dy > -h.r * 0.02 && Math.abs(dx) > h.r * 0.3 ? 'cheek' : 'head';
    const b = this.bodyBox(); if (x < b.x0 - slack || x > b.x1 + slack || y < b.y0 - slack || y > b.y1 + slack) return null;
    if (this.now.view === 'side') return this.now.id === 'roll' || this.now.id === 'lounge' ? 'belly' : 'back';
    if (this.now.id === 'back') return 'back';
    return Math.abs(x) > this.parts.m.bodyW * this.scale * 0.72 || y < -this.parts.m.bodyH * this.scale * 0.66 ? 'back' : 'belly';
  }
}
