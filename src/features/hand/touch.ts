// touch.ts — 마을에서 맨손으로 판다를 만지는 일: 톡, 쓰다듬기, 길게 눌러 안기
import { bus, clamp, game, HAND, josa, PET, PRIO, prop, traitsOf, ui, type Actor, type Touch, type World } from '../../kit';
import type { Zone } from '../../panda/panda';
import { learned, Petting } from './petting';
import { StrokeMeter, type StrokeResult } from './stroke';
import { nextTap } from './taps';

/** 이 판다가 쓰다듬으면 제일 좋아하는 곳 */
export const petSpot = (a: Actor): Zone => traitsOf(a.rec).petSpot;
/** 쓰다듬은 결과를 판다의 몸짓으로. 마을에서도 품에서도 똑같이 쓴다 */
export function petResponse(a: Actor, zone: Zone, r: StrokeResult, favorite: boolean, hearts: (n: number) => void) {
  a.express(favorite ? 'bliss' : 'soothed', favorite ? 1.6 : 1.3); if (favorite && !a.asleep) a.panda.enjoy();
  if (r.heart) { hearts(favorite ? 2 : 1); if (favorite) a.panda.pat(0.5); bus.emit('sfx', { name: 'purr', panda: a.id }); }
  if (r.petted) bus.emit('petted', { panda: a.id, zone, favorite });
  if (r.found) bus.emit('soothed', { panda: a.id });
  if (r.found && game.discover(a.id, 'pet:' + zone)) { hearts(6); ui.say(`${josa(a.rec.name, '은/는')} ${{ head: '머리', cheek: '볼', belly: '배', back: '등' }[zone]} 쓰다듬기를 제일 좋아해요!`, 3.6); bus.emit('sfx', { name: 'found', panda: a.id }); }
}
export class HandTouch {
  /** 안아 주기 버튼이 떠 있는 판다 */
  chosen: Actor | null = null; private chosenT = 0; private petting: Petting;
  private a: Actor | null = null; private rub = false; /** 이번에 아이가 스스로 문지른 거리 */ private own = 0; private lx = 0; private ly = 0; private meters = new Map<string, StrokeMeter>(); private last = new Map<string, { name: string; t: number; n: number }>(); private at: Touch | null = null;
  constructor(private w: World, private onHug: (a: Actor) => void, private prepare: (a: Actor) => void, private changed: () => void) {
    this.petting = new Petting(w, (a, zone, x, y, px) => this.rubAt(a, zone, x, y, px, false));
    w.pointer.add({
      id: 'hand', priority: 10,
      down: (t) => { if (w.busy || !t.actor) return false; this.petting.stop(); this.a = t.actor; this.rub = false; this.own = 0; this.lx = t.sx; this.ly = t.sy; this.at = t; const a = t.actor; if (!a.asleep) { a.attend(1.6); a.panda.perk(); a.lookAt(t.x, t.y, 1.6); } return true; },
      move: (t) => this.move(t), up: (_t, _w, tap) => { if (this.a && tap && !this.rub) this.tap(this.a); this.a = null; this.at = null; }, cancel: () => { this.a = null; this.at = null; },
    });
    w.onTick((dt) => this.tick(dt)); w.onDraw('over', (g) => { this.petting.draw(g); this.drawHold(g); });
  }
  private meter(a: Actor) { let m = this.meters.get(a.id); if (!m) this.meters.set(a.id, (m = new StrokeMeter())); return m; }
  private move(t: Touch) {
    const a = this.a; if (!a) return; this.at = t; if (!this.rub && t.moved < HAND.rubStart) return; this.rub = true;
    for (const p of t.path) { const d = Math.hypot(p.sx - this.lx, p.sy - this.ly); this.lx = p.sx; this.ly = p.sy; const zone = a.hit(p.x, p.y, 40); if (zone) this.rubAt(a, zone, p.x, p.y, Math.min(d, HAND.rubStep), true); }
  }
  /** 버튼으로 쓰다듬기: 손이 내려와 대신 쓰다듬는다 */
  pet(a: Actor) { if (this.w.busy || a.carrier) return; this.petting.start(a); this.w.touched(a); this.chosenT = PET.auto + HAND.hugButton; }
  /** (x, y)를 px만큼 문질렀을 때 */
  private rubAt(a: Actor, zone: Zone, x: number, y: number, px: number, byChild: boolean) {
    const k = a.k, h = a.head, fav = zone === petSpot(a), z = this.w.camera.zoom, t = { x, y };
    a.attend(1.8); a.panda.stroke(clamp((t.x - h.x) / (90 * k), -1, 1), clamp((t.y - h.y) / (90 * k), -1, 1), zone === 'belly');
    if (a.asleep) { if (Math.random() < 0.01) a.panda.react('mumble'); }
    const r = this.meter(a).add(a.newborn ? px * HAND.babyRub : px, fav); if (byChild && (this.own += px) >= HAND.pettedAt) { this.own = -1e9; learned.change((s) => { s.rubs++; }); }
    petResponse(a, zone, r, fav, (n) => { this.w.fx.burst('heart', x, Math.min(y - PET.above / z, h.y - h.r * 0.7), { n, k: (fav ? 1.25 : 1) / z ** 0.4, spread: fav ? 110 : 40, rise: 58, life: 1.7 }); if (fav) this.w.fx.burst('spark', h.x, h.y - h.r, { n: 3, k: 0.7, spread: h.r * 2.6, rise: 30 }); });
  }
  private tap(a: Actor) {
    bus.emit('tapped', { panda: a.id }); bus.emit('sfx', { name: 'pop', panda: a.id }); const l = this.last.get(a.id), now = this.w.t;
    if (a.newborn) a.panda.react('squeak');
    else if (a.asleep) { // 첫 번은 잠꼬대, 자꾸 누르면 부스스 일어난다
      const n = l && now - l.t < 6 ? l.n + 1 : 1; this.last.set(a.id, { name: 'mumble', t: now, n }); if (n < 3) a.panda.react('mumble'); else void a.brain.perform('wake', function* (q) { q.hush(); q.express('sleepy', 1.4); yield* q.pose('sit', { sec: 0.8 }); yield* q.wait(0.5); yield* q.pose('stretch', { sec: 0.5 }); yield* q.wait(1); yield* q.pose('sit', { sec: 0.5 }); q.express('happy', 2); yield* q.wait(1); }, PRIO.asked); return this.choose(a);
    } else { const name = nextTap(a.id, l?.name ?? null, !l || now - l.t > 9); if (a.panda.react(name)) this.last.set(a.id, { name, t: now, n: 1 }); a.attend(4.4); a.panda.lookAt(0, 0.12, 3); if (Math.random() < 0.35) a.hearts(1, 0.5); }
    this.choose(a); this.petting.invite(a);
  }
  choose(a: Actor | null) { this.chosen = a; this.chosenT = HAND.hugButton; if (a) this.prepare(a); this.changed(); }
  private tick(dt: number) {
    this.petting.tick(dt); if (this.petting.inviting && this.chosen) this.chosenT = Math.max(this.chosenT, 1);
    for (const m of this.meters.values()) m.idle(dt);
    if (this.chosen && ((this.chosenT -= dt) <= 0 || this.w.busy || ui.tool || this.chosen.hidden || this.chosen.carrier)) this.choose(null);
    const t = this.at; if (this.a && t && !this.rub && t.age > HAND.holdToHug) { const a = this.a; this.a = null; this.at = null; this.choose(null); this.petting.stop(); this.onHug(a); } else if (this.a && t && !this.rub && t.age > 0.25) this.prepare(this.a);
  }
  /** 길게 누르는 동안 손끝에서 하트가 자란다 */
  private drawHold(g: CanvasRenderingContext2D) { const t = this.at; if (!this.a || !t || this.rub || t.age < 0.18) return; const u = clamp((t.age - 0.18) / (HAND.holdToHug - 0.18)); prop(g, 'heart', t.x, t.y - 46 / this.w.camera.zoom, 0.5 + u * 1.5); }
}
