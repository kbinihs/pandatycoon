// touch.ts — 마을에서 맨손으로 판다를 만지는 일: 톡, 쓰다듬기, 길게 눌러 안기
import { bus, clamp, FAMILY, game, HAND, josa, PRIO, prop, ui, type Actor, type Touch, type World } from '../../kit';
import type { Zone } from '../../panda/panda';
import { StrokeMeter, type StrokeResult } from './stroke';
import { nextTap } from './taps';

/** 이 판다가 쓰다듬으면 제일 좋아하는 곳 */
export const petSpot = (a: Actor): Zone => FAMILY.find((m) => m.id === a.id)!.petSpot;
/** 쓰다듬은 결과를 판다의 몸짓으로. 마을에서도 품에서도 똑같이 쓴다 */
export function petResponse(a: Actor, zone: Zone, r: StrokeResult, favorite: boolean, hearts: (n: number) => void) {
  a.express(favorite ? 'bliss' : 'soothed', favorite ? 1.6 : 1.3);
  if (r.heart) { hearts(favorite ? 2 : 1); if (favorite) a.panda.pat(0.5); bus.emit('sfx', { name: 'purr', panda: a.id }); }
  if (r.petted) bus.emit('petted', { panda: a.id, zone, favorite });
  if (r.found && game.discover(a.id, 'pet:' + zone)) { hearts(6); ui.say(`${josa(a.rec.name, '은/는')} ${{ head: '머리', cheek: '볼', belly: '배', back: '등' }[zone]} 쓰다듬기를 제일 좋아해요!`, 3.6); bus.emit('sfx', { name: 'found', panda: a.id }); }
}
export class HandTouch {
  /** 안아 주기 버튼이 떠 있는 판다 */
  chosen: Actor | null = null; private chosenT = 0;
  private a: Actor | null = null; private rub = false; private lx = 0; private ly = 0; private meters = new Map<string, StrokeMeter>(); private last = new Map<string, { name: string; t: number; n: number }>(); private at: Touch | null = null;
  constructor(private w: World, private onHug: (a: Actor) => void, private prepare: (a: Actor) => void, private changed: () => void) {
    w.pointer.add({
      id: 'hand', priority: 10,
      down: (t) => { if (w.busy || !t.actor) return false; this.a = t.actor; this.rub = false; this.lx = t.sx; this.ly = t.sy; this.at = t; const a = t.actor; if (!a.asleep) { a.attend(1.6); a.panda.perk(); a.lookAt(t.x, t.y, 1.6); } return true; },
      move: (t) => this.move(t), up: (_t, _w, tap) => { if (this.a && tap && !this.rub) this.tap(this.a); this.a = null; this.at = null; }, cancel: () => { this.a = null; this.at = null; },
    });
    w.onTick((dt) => this.tick(dt)); w.onDraw('over', (g) => this.drawHold(g));
  }
  private meter(a: Actor) { let m = this.meters.get(a.id); if (!m) this.meters.set(a.id, (m = new StrokeMeter())); return m; }
  private move(t: Touch) {
    const a = this.a; if (!a) return; this.at = t; if (!this.rub && t.moved < HAND.rubStart) return; const d = Math.hypot(t.sx - this.lx, t.sy - this.ly); this.lx = t.sx; this.ly = t.sy; this.rub = true;
    const k = a.k, zone = a.hit(t.x, t.y, 40) ?? null; if (!zone) return; const h = a.head, fav = zone === petSpot(a);
    a.attend(1.8); a.panda.stroke(clamp((t.x - h.x) / (90 * k), -1, 1), clamp((t.y - h.y) / (90 * k), -1, 1), zone === 'belly');
    if (a.asleep) { if (Math.random() < 0.01) a.panda.react('mumble'); }
    petResponse(a, zone, this.meter(a).add(Math.min(d, 60), fav), fav, (n) => this.w.fx.burst('heart', t.x, t.y - 26, { n, k: fav ? 0.72 : 0.55, spread: fav ? 70 : 30 }));
  }
  private tap(a: Actor) {
    bus.emit('tapped', { panda: a.id }); bus.emit('sfx', { name: 'pop', panda: a.id }); const l = this.last.get(a.id), now = this.w.t;
    if (a.newborn) a.panda.react('squeak');
    else if (a.asleep) { // 첫 번은 잠꼬대, 자꾸 누르면 부스스 일어난다
      const n = l && now - l.t < 6 ? l.n + 1 : 1; this.last.set(a.id, { name: 'mumble', t: now, n }); if (n < 3) a.panda.react('mumble'); else void a.brain.perform('wake', function* (q) { q.hush(); q.express('sleepy', 1.4); yield* q.pose('sit', { sec: 0.8 }); yield* q.wait(0.5); yield* q.pose('stretch', { sec: 0.5 }); yield* q.wait(1); yield* q.pose('sit', { sec: 0.5 }); q.express('happy', 2); yield* q.wait(1); }, PRIO.asked); return this.choose(a);
    } else { const name = nextTap(a.id, l?.name ?? null, !l || now - l.t > 9); if (a.panda.react(name)) this.last.set(a.id, { name, t: now, n: 1 }); a.attend(4.4); a.panda.lookAt(0, 0.12, 3); if (Math.random() < 0.35) a.hearts(1, 0.5); }
    this.choose(a);
  }
  choose(a: Actor | null) { this.chosen = a; this.chosenT = HAND.hugButton; if (a) this.prepare(a); this.changed(); }
  private tick(dt: number) {
    for (const m of this.meters.values()) m.idle(dt);
    if (this.chosen && ((this.chosenT -= dt) <= 0 || this.w.busy || this.chosen.hidden || this.chosen.carrier)) this.choose(null);
    const t = this.at; if (this.a && t && !this.rub && t.age > HAND.holdToHug) { const a = this.a; this.a = null; this.at = null; this.choose(null); this.onHug(a); } else if (this.a && t && !this.rub && t.age > 0.25) this.prepare(this.a);
  }
  /** 길게 누르는 동안 손끝에서 하트가 자란다 */
  private drawHold(g: CanvasRenderingContext2D) { const t = this.at; if (!this.a || !t || this.rub || t.age < 0.18) return; const u = clamp((t.age - 0.18) / (HAND.holdToHug - 0.18)); prop(g, 'heart', t.x, t.y - 46 / this.w.camera.zoom, 0.5 + u * 1.5); }
}
