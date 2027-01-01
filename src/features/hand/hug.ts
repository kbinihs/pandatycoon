// hug.ts — 안아 주기. 마을이 흐려지고 판다가 가까이 와서 품에 안긴다. 토닥이고 쓰다듬을 수 있다.
import { bus, clamp, HAND, lerp, prop, smooth, ui, type Actor, type Ctx, type Touch, type World } from '../../kit';
import type { Panda } from '../../panda/panda';
import type { Parts } from '../../panda/parts';
import { backOff, drawArm, mixBones, reachBones, restBones, sideBones, swingBones } from './arms';
import { petResponse, petSpot } from './touch';
import { StrokeMeter } from './stroke';

type Phase = 'open' | 'hold' | 'close';
interface Fine { a: Actor; twin: Panda; poses: string[]; ready: boolean }
const canvas = () => document.createElement('canvas');
export class Hug {
  actor: Actor | null = null; phase: Phase = 'open'; asleep = false;
  private u = 0; private t = 0; private pats = 0; private told = false; private slept = false; private meter = new StrokeMeter(); private fine: Fine | null = null; private plain: { parts: Parts; poses: string[] } | null = null;
  private from = { x: 0, y: 0, k: 1 }; private veil = canvas(); private unhush: (() => void) | null = null;
  /** 만지는 손. (x, y)는 손가락이 닿은 화면 자리, side: 가까운 쪽 팔(왼팔 -1), s: 팔이 머무는 자리(0 정수리, 1 볼 옆, 2 배), by: 배에서의 높이, q: 안고 있던 자리에서 뻗어 나온 정도 */
  private hand = { x: 0, y: 0, on: 0, down: 0, side: 1 as -1 | 1, s: 1.6, by: 0, q: 0 }; private lx = 0; private ly = 0; private rub = false;
  constructor(private w: World, private changed: () => void) {
    w.onTick((dt) => this.tick(dt)); w.onDraw('screen', (g) => this.draw(g));
    w.pointer.add({ id: 'hug', priority: 200, down: (t) => { if (!this.actor) return false; this.lx = t.sx; this.ly = t.sy; this.rub = false; this.reach(t, true); return true; }, move: (t) => this.stroke(t), up: (t, _w, tap) => { if (tap || !this.rub) this.pat(t); } });
  }
  // ---------- 가까이서 봐도 고운 그림 준비 ----------
  /** 안아 줄 것 같은 판다를 미리 곱게 굽기 시작한다 */
  prepare(a: Actor) {
    if (this.actor || (this.fine?.a === a && this.fine.twin.age === a.age)) return; this.fine?.twin.parts.dispose(); const p = a.panda, poses = a.newborn ? ['newborn'] : ['sit', this.poseOf(a)], place = this.place(a);
    this.fine = { a, twin: p.twin(Math.min(2.6, place.k * p.scale * this.w.camera.dpr)), poses, ready: false };
  }
  private poseOf(a: Actor) { return a.age < 2 ? 'held' : 'hug'; }
  /** 품에 안겼을 때의 자리와 크기(화면 px) */
  private place(a: Actor) {
    const { w, h } = this.w.camera, p = a.panda, m = p.parts.m, k0 = p.scale; if (a.newborn) { const k = Math.min(w * 0.62, h * 0.6, 460) / (220 * k0); return { x: w / 2, y: h * 0.64, k }; }
    const tall = (-m.headY + 112) * k0, big = a.age >= 2, wide = (big ? this.span(a) : Math.max(250, m.bodyW * 2.1)) * k0, k = Math.min((h * (big ? 0.9 : 0.64)) / tall, (big ? w * HAND.hugWide : Math.min(w, 760) * 0.86) / wide); return { x: w / 2, y: big ? Math.min(h * 0.5 + tall * k * 0.567, h > w ? h - 92 : 1e9) : Math.min(h * 0.83, h * 0.5 + tall * k * 0.55), k };
  }
  /** 두 팔을 벌려 안은 포즈(hug)의 왼 팔꿈치에서 오른 팔꿈치까지. 좁은 화면에서도 어깨와 팔이 다 들어오게 이 폭에 맞춘다 */
  private span(a: Actor) { const m = a.panda.parts.m; return 2 * (m.shX + a.panda.parts.armU * 1.25 * Math.sin(0.95) + m.armR * 1.1); }
  // ---------- 안고 내리기 ----------
  start(a: Actor) {
    if (this.actor || this.w.busy || a.carrier) return; const w = this.w; a.brain.stop(); a.panda.stopReaction(); a.hush(); this.prepare(a); const c = w.camera, s = c.toScreen(a.x, a.y - a.lift); this.from = { x: s.x, y: s.y, k: a.k * c.zoom };
    this.asleep = a.asleep && a.age < 2; this.snapshot(a); this.actor = a; this.phase = 'open'; this.u = this.t = this.pats = 0; this.told = this.slept = false; this.meter.reset(); this.hand.on = this.hand.q = 0; this.hand.s = 1.6; w.busy = true; a.hidden = true; if (!this.asleep) a.express('surprised', 0.7); a.panda.steady = true; a.panda.grounded = false;
    a.panda.to(this.poseOf(a), { sec: 0.7 }); this.unhush = ui.hush(); bus.emit('sfx', { name: 'hug', panda: a.id }); this.changed();
  }
  stop() { const a = this.actor; if (!a || this.phase !== 'hold') return; this.phase = 'close'; this.w.covered = false; /* 내려놓는 동안은 마을이 다시 그려져야 잔상이 남지 않는다 */ this.tell(); if (!this.asleep) { a.panda.to('sit', { sec: 0.6 }); a.express('happy', 2.6); } this.changed(); }
  private tell() { if (this.told || !this.actor) return; this.told = true; bus.emit('hugged', { panda: this.actor.id }); if (this.asleep) this.lulled(); }
  /** 품에서 잠들었다(자던 아기를 안았으면 그대로 재워 준 것이다) */
  private lulled() { if (this.slept || !this.actor) return; this.slept = true; bus.emit('lulled', { panda: this.actor.id }); }
  private finish() {
    const a = this.actor!, w = this.w; if (this.plain) { a.panda.swapParts(this.plain.parts, this.plain.poses).dispose(); this.plain = null; this.fine = null; }
    a.hidden = false; a.panda.steady = false; a.panda.grounded = true; a.panda.mood = a.panda.dna.mood; a.panda.clearExpress(); w.busy = false; w.covered = false; this.actor = null; this.unhush?.(); this.unhush = null; const nap = this.asleep;
    if (!a.newborn) void a.brain.perform('afterhug', function* (q) { if (nap) { yield* q.pose('sleep', { sec: 0.7 }); q.say('zzz', 3); yield* q.wait(16); q.express('sleepy', 1.4); yield* q.pose('sit', { sec: 0.9 }); yield* q.wait(1); } else { yield* q.pose('sit', { sec: 0.4 }); q.express('happy', 2.4); q.hearts(3); q.panda.lookAt(0, 0.1, 3); yield* q.wait(1); q.panda.pat(1); yield* q.wait(2); } }, 1);
    else a.panda.react('squeak'); this.changed();
  }
  /** 지금 마을을 작게 찍어 흐릿한 배경으로 쓴다 */
  private snapshot(a: Actor) { a.hidden = true; const w = this.w; w.draw(); const s = canvas(), b = w.canvas; s.width = Math.max(8, Math.round(b.width / 26)); s.height = Math.max(8, Math.round(b.height / 26)); const q = s.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(b, 0, 0, s.width, s.height); const v = this.veil; v.width = s.width * 5; v.height = s.height * 5; const g = v.getContext('2d')!; g.imageSmoothingQuality = 'high'; for (const [x, y, o] of [[0, 0, 1], [3, 0, 0.5], [-3, 0, 0.34], [0, 3, 0.25], [0, -3, 0.2]]) { g.globalAlpha = o; g.drawImage(s, x, y, v.width, v.height); } }
  // ---------- 손길 ----------
  /** 만진 곳에서 가까운 쪽 팔이 온다. 문지르는 동안에는 팔을 바꾸지 않는다 */
  private reach(t: Touch, first = false) { const H = this.hand, a = this.actor!; H.x = t.sx; H.y = t.sy; if (first && H.q < 0.1) { const side = !a.newborn && this.w.camera.h > HAND.low /* 낮은 화면은 왼쪽에 버튼이 있어 오른손만 쓴다 */ && this.local(t).x < a.panda.headPoint().x - a.panda.headPoint().r * 0.3 ? -1 : 1; if (side !== H.side) { H.side = side; H.s = 1.6; H.q = 0; } } H.on = 2.2; }
  private local(t: { sx: number; sy: number }) { const p = this.place(this.actor!); return { x: (t.sx - p.x) / p.k, y: (t.sy - p.y) / p.k }; }
  private stroke(t: Touch) {
    if (!this.actor) return; this.reach(t); if (t.moved < HAND.rubStart) return; this.rub = true; for (const p of t.path) this.rubAt(p); }
  private rubAt(p: { sx: number; sy: number }) {
    const a = this.actor; if (!a) return; const d = Math.hypot(p.sx - this.lx, p.sy - this.ly); this.lx = p.sx; this.ly = p.sy; const q = this.local(p), zone = a.newborn ? 'back' : a.panda.hit(q.x, q.y, 30); if (!zone) return;
    const h = a.panda.headPoint(), fav = zone === petSpot(a); a.panda.stroke(clamp((q.x - h.x) / 90, -1, 1), clamp((q.y - h.y) / 90, -1, 1), zone === 'belly'); const r = this.meter.add(Math.min(d, HAND.rubStep), fav);
    if (this.asleep) { if (r.heart) this.hearts(1); if (r.petted) bus.emit('petted', { panda: a.id, zone, favorite: fav }); if (r.found) bus.emit('soothed', { panda: a.id }); return; } petResponse(a, zone, r, fav, (n) => this.hearts(n));
  }
  private pat(t: Touch) {
    const a = this.actor; if (!a || this.phase !== 'hold') return; this.reach(t); this.hand.down = 1; a.panda.pat(a.age < 2 ? 1 : 0.7); this.pats++; bus.emit('sfx', { name: 'pat', panda: a.id }); if (this.pats % 2 === 0) this.hearts(1);
    if (this.asleep || a.newborn) { if (a.newborn && this.pats % 3 === 1) a.panda.react('squeak'); return; }
    const left = HAND.patsToSleep - this.pats; if (a.age < 2 && left <= 0) { this.asleep = true; a.express('asleep', 1e6); a.panda.mood = 'asleep'; bus.emit('sfx', { name: 'sleep', panda: a.id }); this.lulled(); this.changed(); } else a.express(a.age < 2 ? (left < 2 ? 'sleepy' : left < 4 ? 'yawn' : this.pats % 2 ? 'soothed' : 'happy') : (['tender', 'bliss', 'soothed'] as const)[this.pats % 3], a.age < 2 && left < 4 ? 2.4 : 1.8);
  }
  private bits: { x: number; y: number; t: number; k: number; s: number; id: string }[] = [];
  private hearts(n: number) { const h = this.hand, { w } = this.w.camera, u = clamp(w / 600, 0.75, 1.3); for (let i = 0; i < n; i++) this.bits.push({ x: h.x + (Math.random() - 0.5) * 90 * u, y: h.y - 30 * u, t: -i * 0.14, k: (1 + Math.random() * 0.6) * u, s: Math.random() * 6, id: 'heart' }); }
  // ---------- 매 장면 ----------
  private tick(dt: number) {
    const f = this.fine; if (f && !f.ready && !this.plain) { f.ready = f.twin.warm(this.actor ? 9 : 4, f.poses); if (!this.actor && f.a.age !== f.twin.age) { this.fine = null; f.twin.parts.dispose(); } }
    const a = this.actor; for (const b of this.bits) b.t += dt; this.bits = this.bits.filter((b) => b.t < 1.6); if (!a) return; this.t += dt; a.attend(0.4); this.meter.idle(dt);
    if (f?.ready && !this.plain) { this.plain = { parts: a.panda.parts, poses: a.panda.warmedPoses }; a.panda.swapParts(f.twin.parts, f.poses); if (!a.newborn) a.panda.to(this.phase === 'close' && !this.asleep ? 'sit' : this.poseOf(a), { sec: 0.5 }); }
    if (this.phase === 'open') { this.u = Math.min(1, this.u + dt / 0.85); if (this.u === 1) { this.phase = 'hold'; if (this.asleep) { a.panda.mood = 'asleep'; a.express('asleep', 1e6); } else a.express(a.age < 2 ? 'happy' : 'tender', 2.6); this.hand.x = this.w.camera.w / 2; this.hand.y = this.w.camera.h * 0.27; this.hearts(3); this.changed(); } }
    else if (this.phase === 'close') { this.follow(a, dt); this.u -= dt / 0.65; if (this.u <= 0) this.finish(); return; }
    if (this.phase === 'hold' && this.t > 0.85 + HAND.huggedAt) this.tell(); this.w.covered = this.phase === 'hold';
    this.follow(a, dt); if (this.asleep && Math.random() < dt * 0.5) { const p = this.place(a), h = a.panda.headPoint(); this.bits.push({ x: p.x + (h.x + h.r * 0.8) * p.k, y: p.y + (h.y - h.r * 0.7) * p.k, t: 0, k: 1.5, s: 0, id: 'zzz' }); }
  }
  private draw(g: Ctx) {
    const a = this.actor; if (!a) return; const { w, h, dpr } = this.w.camera, e = smooth(0, 1, this.u), to = this.place(a), f = this.from, breath = Math.sin(this.t * 1.6), sway = Math.sin(this.t * 1.15) * e, small = a.age < 2;
    g.globalAlpha = e; const z = 1.04 + e * 0.12; g.drawImage(this.veil, (w - w * z) / 2, (h - h * z) / 2, w * z, h * z); const v = g.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, Math.hypot(w, h) * 0.6); v.addColorStop(0, 'rgba(255,250,234,.72)'); v.addColorStop(1, 'rgba(255,238,214,.28)'); g.fillStyle = v; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    const k = lerp(f.k, to.k, e), x = lerp(f.x, to.x, e), y = lerp(f.y, to.y, e) - Math.sin(this.u * Math.PI) * h * 0.04 + breath * 2.4 * e; g.save(); g.translate(x, y); g.rotate(sway * (small ? 0.05 : 0.022)); g.translate(sway * (small ? w * 0.012 : 0), 0); a.panda.draw(g, 0, 0, k); this.arms(g, a, k, e, w, h, x, y, dpr); g.restore();
    for (const b of this.bits) if (b.t > 0) { const u = b.t / 1.6; g.globalAlpha = Math.min(1, (1 - u) * 2.2); prop(g, b.id, b.x + Math.sin(b.t * 3 + b.s) * 12, b.y - u * h * 0.17, b.k * Math.min(1, b.t * 6), Math.sin(b.t * 2 + b.s) * 0.2, 3, b.t); } g.globalAlpha = 1;
  }
  /** 판다 좌표(발밑이 원점, 화면 px)에서 두 팔을 그린다 */
  private arms(g: Ctx, a: Actor, k: number, e: number, w: number, h: number, x: number, y: number, dpr: number) {
    const m = a.panda.parts.m, s = a.panda.scale * k, W = Math.min(w, 760), small = a.age < 2, thick = clamp(Math.min(W / 390, (h / 844) * 1.2), 0.6, 1.75) * 0.86, rise = (1 - e) * h * 0.45, breath = Math.sin(this.t * 1.6) * 3;
    // 왼팔은 엉덩이를 받치고 오른팔은 옆구리를 감싼다. 만질 때는 가까운 쪽 팔이 그대로 뻗어 온다
    const [lx, ly, lr, rx, ry, rr] = a.newborn ? [-0.3 * m.bodyW * s - 40 * thick, 30 * s, 0.02, 74 * s, 34 * s, 0.05] : small ? [-m.bodyW * 0.5 * s, -m.bodyH * 0.02 * s, -0.06, m.bodyW * 0.62 * s, -m.bodyH * 0.13 * s, 0.06] : [-m.bodyW * 0.74 * s, -m.bodyH * 0.16 * s, 0.3, m.bodyW * 0.76 * s, -m.bodyH * 0.22 * s, 0.34];
    const edge = w * 0.5 - 24 * thick, H = this.hand, q = smooth(0, 1, H.q), lift = breath + rise, /* 넓은 화면에서는 아래가 아니라 가까운 옆 가장자리에서 팔이 들어온다 */ wideView = w > h;
    for (const side of [-1, 1] as const) {
      const me = side === H.side ? q : 0, rest = side < 0 ? restBones(Math.max(lx, -edge), ly + lift, lr, thick) : restBones(-Math.min(rx, edge), ry + lift, rr, thick), turn = side < 0 ? lr - 0.12 : rr - 0.1; if (me < 0.01) { drawArm(g, rest, turn, side, thick, 1, thick * dpr); continue; }
      const p = this.seat(a, k, thick, wideView), size = thick * (a.newborn ? 0.8 : 1), rot = p.rot, wx = -side * p.x - Math.cos(rot) * 46 * size, wy = p.y - Math.sin(rot) * 46 * size, bones = wideView ? swingBones(rest, sideBones(-w * 0.5 - 90 * thick, Math.min(wy + (a.newborn ? 0.02 : 0.1 + Math.max(0, -rot) * 0.4) * (w * 0.5 + wx), h - y - (h <= HAND.low ? 0 : 92) - 66 * size), wx, wy, size), me, -w * 0.5 - 250 * thick, h - y + 200 * thick) : mixBones(rest, reachBones(-Math.min(w * 0.5 + 150 * thick, 500 * thick), h - y + 110 * thick, wx, wy, rot, size), me); drawArm(g, bones, lerp(turn, rot, me), side, lerp(thick, size, me), Math.cos(smooth(0.15, 0.75, me) * Math.PI), thick * dpr); // 손목을 돌려 손등이 보이게 얹는다
    }
  }
  /** 만지는 손의 손바닥 자리(판다 기준 화면 px)와 손끝이 가리키는 쪽. 정수리에서 볼 옆을 지나 배까지 머리 둘레를 따라가므로 눈·코·입을 지나지 않는다 */
  private seat(a: Actor, k: number, thick: number, wide: boolean) {
    const H = this.hand, h = a.panda.headPoint(), r = h.r * k, m = a.panda.parts.m, s = a.panda.scale * k, bump = Math.sin(Math.min(1, H.down) * Math.PI) * 15 * thick; if (a.newborn) return { x: (h.x < 0 ? 0.2 : -0.1) * m.bodyW * s, y: -92 * s - bump, rot: 0.2 };
    const u = Math.min(1, H.s), v = clamp(H.s - 1), deg = ((lerp(-74, 46, u) * Math.PI) / 180), R = lerp(r * 0.96, r * 0.84 + 46 * thick, u) + bump, x = h.x * k + H.side * Math.cos(deg) * R, y = h.y * k + Math.sin(deg) * R * lerp(0.86, 1, u); const rot = lerp(lerp(0.06, -0.62, u), -0.3, v), q = { x: lerp(x, H.side * m.bodyW * 0.5 * s, v), y: lerp(y, H.by, v), rot: wide ? clamp(rot, -0.3, 0.06) : rot }, ux = H.side * Math.cos(deg), uy = Math.sin(deg), o = backOff(q.x, q.y, q.rot, thick, H.side, ux, uy, a.panda.eyePatch(H.side).map((e) => ({ x: e.x * k, y: e.y * k })), 5 * thick); return { ...q, x: q.x + ux * o, y: q.y + uy * o }; // 고개를 기대도 눈무늬에는 닿지 않는다
  }
  /** 손이 손가락을 천천히 따라간다 */
  private follow(a: Actor, dt: number) {
    const H = this.hand, p = this.place(a), h = a.panda.headPoint(), m = a.panda.parts.m, s = a.panda.scale, x = ((H.x - p.x) / p.k - h.x) * H.side, y = (H.y - p.y) / p.k; H.on -= dt; H.down *= Math.exp(-dt * 7); const on = H.on > 0 && this.phase === 'hold';
    const to = !on ? 1.6 : y > h.y + h.r * 0.95 ? 2 : clamp((x / h.r - 0.3) / 0.5 + Math.max(0, (y - h.y) / h.r) * 0.3 * (x > 0 ? 1 : 0)), by = clamp(y, -m.bodyH * 0.6 * s, -m.bodyH * 0.24 * s) * p.k; H.by += (by - H.by) * (1 - Math.exp(-dt * 6)); H.s += clamp((to - H.s) * (1 - Math.exp(-dt * 8)), -dt * 4, dt * 4); H.q += ((on || (H.s < 1.1 && this.phase === 'hold') ? 1 : 0) - H.q) * (1 - Math.exp(-dt * 7));
  }
}
