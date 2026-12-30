// flowers.ts — 꽃밭. 냄새 맡고, 재채기하고, 뒹군다. 나비가 누누 코에 앉는다.
import { box, brush, COLOR as C, defineProp, ellipse, leaf, PRICE, prop, puff, type Actor, type Ctx, type Entity, type ItemDef, type Placed, type RGB, type Script, type World } from '../../../kit';
import { cue, setCue } from '../../../panda/poses/play-cue';
import { CENTERED } from '../../../world/art';
import { approach, audience, big, hopOff, joy, leap, leave, sendTo, sfx, soft, tilt, wish } from '../ride';

type Bloom = [x: number, y: number, h: number, k: number, kind: 0 | 1 | 2];
const BACK: Bloom[] = [[-88, -8, 40, 0.95, 0], [-60, -14, 54, 1, 1], [-30, -17, 44, 0.9, 2], [2, -18, 56, 1, 0], [34, -17, 45, 0.95, 1], [64, -14, 55, 1, 2], [90, -8, 39, 0.9, 0]], FRONT: Bloom[] = [[-100, 10, 27, 0.9, 1], [-76, 17, 32, 1, 2], [-48, 20, 22, 0.85, 0], [50, 20, 23, 0.85, 1], [78, 17, 33, 1, 0], [101, 9, 27, 0.9, 2]];
const HUE: RGB[] = [[250, 176, 164], [250, 212, 126], [198, 184, 230]];
function flower(g: Ctx, [x, y, h, k, kind]: Bloom, t: number, push: number) {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.4 + x * 0.05) * 0.06 + push * Math.sign(x || 1)); g.scale(k, k); brush(g, 'dc-fl-stem', () => box(-2.2, -30, 4.4, 32, 2), C.green, { line: 0 }); g.save(); g.translate(0, -h + 30); brush(g, 'dc-fl-stem', () => box(-2.2, -30, 4.4, 32, 2), C.green, { line: 0 }); g.restore(); brush(g, 'dc-fl-lf', () => leaf(0, -6, -0.55, 21), C.leaf, { line: 0.2 }); brush(g, 'dc-fl-lf2', () => leaf(0, -4, -2.6, 19), C.leaf, { line: 0.2 });
  g.translate(0, -h); for (let i = 0; i < 5; i++) { g.save(); g.rotate((i / 5) * Math.PI * 2 + kind * 0.4); brush(g, 'dc-fl-pt' + kind, () => ellipse(0, -10, 8, 9.6), HUE[kind], { line: 0.3 }); g.restore(); } brush(g, 'dc-fl-c', () => ellipse(0, 0, 6.2, 6.2), kind === 1 ? C.orange : C.yellow, { line: 0.25 }); g.restore();
}
const push = (item: Placed) => (item.user && item.data.on ? 0.16 : 0);
function draw(g: Ctx, item: Placed) { puff(g, 0, 2, 128, 24, [112, 124, 92], 0.3); brush(g, 'dc-fl-bed', () => ellipse(0, 0, 116, 26), [176, 198, 124], { line: 0.2, vol: 0.4, strokes: 1.6 }); for (const f of BACK) flower(g, f, item.t, push(item)); }
const drawFront = (g: Ctx, item: Placed) => { for (const f of FRONT) flower(g, f, item.t, push(item)); };
/** 나비 */
CENTERED.add('butterfly');
defineProp('butterfly', (g, t) => { const f = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65; for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); brush(g, 'dc-bf-u', () => ellipse(9, -5, 9, 8, -0.5), [250, 206, 120], { line: 0.35 }); brush(g, 'dc-bf-d', () => ellipse(7, 6, 6, 5.6, 0.5), [246, 168, 130], { line: 0.35 }); g.restore(); } brush(g, 'dc-bf-b', () => box(-1.8, -8, 3.6, 17, 1.8), C.ink, { line: 0 }); });
class Butterfly implements Entity {
  x: number; y: number; sortY = 4000; gone = false; private t = 0; private sit = false;
  constructor(private item: Placed, private to: () => { x: number; y: number }, private sec: number) { this.x = item.slot.x - 190; this.y = item.slot.y - 210; }
  draw(g: Ctx) { prop(g, 'butterfly', this.x, this.y, 0.8, Math.sin(this.t * 2) * 0.2, 2, this.sit ? this.t * 0.35 : this.t); }
  update(dt: number) {
    this.t += dt; const here = this.t < this.sec, p = here ? this.to() : { x: this.item.slot.x + 260, y: this.item.slot.y - 420 }, k = 1 - Math.exp(-dt * (here ? 1.9 : 0.9)), d = Math.hypot(p.x - this.x, p.y - this.y), far = d > 14; this.sit = d < 10;
    this.x += (p.x - this.x) * k + (far ? Math.sin(this.t * 6) * 1.5 : 0); this.y += (p.y - this.y) * k + (far ? Math.cos(this.t * 8) * 1.7 : 0); if (this.t > this.sec + 3) this.gone = true;
  }
}
function* sneeze(a: Actor, w: World): Script { a.express('surprised', 0.5); a.panda.S.pitch.t = -0.5; yield* a.wait(0.45); a.express('yawn', 0.7); a.panda.lookAt(0, -0.8, 0.6); yield* a.wait(0.7); a.express('composed', 0.5); a.panda.lookAt(0, 1, 0.5); a.panda.S.jelly.d += 3; a.panda.S.earL.d -= 14; a.panda.S.earR.d += 14; sfx('pop', a); w.fx.burst('bloom', a.head.x, a.head.y + 10, { n: 7, k: 0.36, spread: 90, rise: 60, gravity: 90, life: 1.5, stagger: 0 }); yield* a.wait(0.5); a.express('surprised', 0.9); yield* a.wait(0.9); }
function* use(a: Actor, item: Placed, w: World): Script {
  const d = item.data; yield* approach(a, item, a.x < item.slot.x ? -30 : 30, 30); yield* a.pose('sit', { sec: 0.35 });
  try {
    yield* leap(a, item, 0, 6, { arc: big(a) ? 10 : 24, sound: 'step' }); d.on = 1; a.panda.grounded = true; const c = setCue(a.panda, { v: Math.random() < 0.5 ? -1 : 1 }); a.panda.to('play-sniff', { sec: 0.4 }); a.express('cheery', 2);
    for (let i = 0; i < 2; i++) { c.v *= -1; let t = 0; while (t < 2) { t += yield; c.u = soft(Math.min(1, t * 1.8)) * (1 - soft((t - 1.6) / 0.4)); if (t > 0.5) a.express('soothed', 0.4); } if (i === 0) joy(a, 'flowers'); }
    c.u = 0; audience(a, item, w, 0.3);
    if (a.id === 'gom') { w.entities.push(new Butterfly(item, () => ({ x: a.head.x, y: a.head.y + a.head.r * 0.34 }), 7)); let t = 0; while (t < 6.6) { t += yield; if (t < 2.6) { a.express('curious', 0.4); a.panda.lookAt(-0.7, -0.6, 0.3); } else { a.panda.lookAt(0, 0.45, 0.3); a.express(t < 4.4 ? 'surprised' : 'tender', 0.4); } } a.hearts(2, 0.5); yield* a.wait(0.8); }
    else if (a.id === 'mom') { const b = { draw: (g: Ctx) => prop(g, 'bloom', 0, 0, 2.3) }; c.toy = b; let t = 0; sfx('pop', a); while (t < 0.4) { t += yield; c.w = Math.min(1, t / 0.4); } a.express('tender', 5); a.panda.S.tilt.d += 30; a.hearts(2, 0.55); w.fx.burst('note', a.headTop.x + 40, a.headTop.y, { n: 2, k: 0.6 }); yield* a.wait(4.6); }
    else if (a.id === 'dad') { yield* sneeze(a, w); a.express('soothed', 2); a.panda.to('sleep', { sec: 0.9 }); yield* a.wait(1); a.say('zzz', 3); yield* a.wait(5); a.panda.to('sit', { sec: 0.7 }); a.express('surprised', 1); yield* a.wait(1.2); }
    else { yield* sneeze(a, w); yield* a.react('giggle'); a.panda.to('roll', { sec: 0.5 }); a.express('happy', 3.4); let t = 0; while (t < 3.2) { const dt = yield; t += dt; a.panda.B.rock = 0; if (Math.random() < dt * 3) w.fx.burst('bloom', a.x + (Math.random() - 0.5) * 120, a.y - 30, { n: 1, k: 0.34, spread: 40, rise: 90, gravity: 120, life: 1.2 }); } yield* a.pose('sit', { sec: 0.5 }); }
    item.data['at-' + a.id] = item.t; yield* hopOff(a, item, a.x < 600 ? 30 : -30, 40, { arc: big(a) ? 12 : 26 }); a.express('happy', 1.6); yield* a.wait(0.8);
  } finally { cue(a.panda).w = 0; leave(a, item); }
}
export const flowers: ItemDef = { id: 'flowers', label: '꽃밭', icon: 'flowers', price: PRICE.flowers, size: [112, 86], draw, drawFront, update: tilt, want: wish('flowers'), use, tap: (item, w) => !!sendTo(w, item) };
defineProp('flowers', (g) => { const p = { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: flowers, t: 0, user: null, data: {} } as Placed; g.save(); g.translate(50, 66); g.scale(0.42, 0.55); draw(g, p); drawFront(g, p); g.restore(); });
