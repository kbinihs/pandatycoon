// slide.ts — 미끄럼틀. 사다리를 엉금엉금 올라가 슝! 내려온다. 판돌은 꼭 중간에 낀다.
import { at, box, brush, COLOR as C, defineProp, lerp, PRICE, puff, spline, type Actor, type Ctx, type ItemDef, type Placed, type Pt, type Script, type World } from '../../../kit';
import { cue, setCue } from '../../../panda/poses/play-cue';
import { again, approach, audience, big, cute, joy, leave, oops, seat, sendTo, sfx, tilt, tooYoung, wish } from '../ride';

const HIGH = 128, LAD = -66;
/** 미끄럼틀 바닥 선. s 0(꼭대기)~1(끝) */
const P: Pt[] = [[-40, -HIGH], [14, -HIGH + 2], [22, -16], [106, -10]];
const curve = (s: number): Pt => { const q = 1 - s, w = [q * q * q, 3 * q * q * s, 3 * q * s * s, s * s * s]; return [0, 1].map((i) => P.reduce((a, p, j) => a + p[i] * w[j], 0)) as Pt; };
const slope = (s: number) => { const a = curve(Math.max(0, s - 0.03)), b = curve(Math.min(1, s + 0.03)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
/** 바닥 선에서 (a~b)만큼 떨어진 띠 */
const strip = (a: number, b: number): Pt[] => { const side = (h: number) => Array.from({ length: 15 }, (_, i): Pt => { const s = i / 14, [x, y] = curve(s), r = slope(s); return [x - Math.sin(r) * h, y + Math.cos(r) * h]; }); return spline([...side(a), ...side(b).reverse()], 2); };
function flip(g: Ctx, item: Placed, fn: () => void) { g.save(); g.scale(cute(item), 1); fn(); g.restore(); }
const draw = (g: Ctx, item: Placed) => flip(g, item, () => {
  puff(g, 6, 2, 124, 13, [112, 124, 92], 0.34); brush(g, 'dc-sl-post', () => box(-46, -HIGH + 6, 11, HIGH - 4, 4), C.woodD, { line: 0.35, flow: () => Math.PI / 2 }); brush(g, 'dc-sl-post2', () => box(28, -56, 10, 58, 4), C.woodD, { line: 0.35, flow: () => Math.PI / 2 });
  for (const i of [0, 1, 2, 3, 4]) brush(g, 'dc-sl-rung' + i, () => box(LAD - 24 + i * 1.5, -24 - i * 24, 48, 9, 4), C.cream, { line: 0.4, flow: () => 0 });
  for (const s of [-1, 1]) brush(g, 'dc-sl-lad' + s, () => at(box(-5, 0, 10, HIGH + 50, 4), LAD + s * 24 + 8, -HIGH - 46, 0.05), C.red, { line: 0.4, flow: () => Math.PI / 2 });
  brush(g, 'dc-sl-top', () => box(-84, -HIGH - 1, 62, 11, 4), C.wood, { line: 0.4, flow: () => 0 }); brush(g, 'dc-sl-far', () => strip(-26, 4), [236, 190, 92], { line: 0.4, vol: 0.5 }); brush(g, 'dc-sl-bed', () => strip(-6, 12), [250, 222, 150], { line: 0.35, vol: 0.4 });
});
const drawFront = (g: Ctx, item: Placed) => flip(g, item, () => brush(g, 'dc-sl-near', () => strip(-8, 15), C.yellow, { line: 0.45, vol: 0.9, wash: 0.8 }));

function* slideTo(a: Actor, item: Placed, from: number, to: number, sec: number, { acc = 2, spin = 0, jitter = 0 }: { acc?: number; spin?: number; jitter?: number } = {}): Script {
  const d = cute(item); let t = 0; while (t < sec) { t += yield; const u = Math.min(1, t / sec), s = lerp(from, to, u ** acc), [x, y] = curve(s); seat(a, item, x * d + Math.sin(t * 34) * jitter, y - 1, spin ? 0 : slope(s) * 0.6 * d, spin * u * d); }
}
function* climb(a: Actor, item: Placed, sec: number, top = 1): Script {
  const d = cute(item), c = setCue(a.panda); a.panda.to('play-climb', { sec: 0.3 }); let t = 0; item.data.on = 1; const rung = 5 * top;
  while (t < sec) { t += yield; const u = Math.min(1, t / sec), k = u * rung, step = Math.floor(k) + Math.min(1, (k % 1) * 1.7); c.u = k; seat(a, item, (LAD + 6 + (step / 5) * 6) * d, -HIGH * Math.min(1, step / 5) + 4, 0); if (step % 1 === 0 && Math.random() < 0.08) sfx('step', a); }
}
function* use(a: Actor, item: Placed, w: World): Script {
  const d = cute(item), D = item.data; if (tooYoung(a)) { yield* oops(a, item, 'slide', LAD * d); return; } yield* approach(a, item, LAD * d, 24);
  try {
    for (let n = 1; ; n++) {
      if (a.id === 'hu' && Math.random() < 0.4) yield* backwards(a, item, d);
      audience(a, item, w, n === 1 ? 0.55 : 0, 1); yield* climb(a, item, big(a) ? 2.5 : 1.7 - a.temper.active * 0.4); const gom = a.id === 'gom', c = setCue(a.panda, { v: gom ? 1 : 0 }); a.panda.to('play-slide', { sec: 0.45 });
      { let t = 0; const [x0] = [LAD + 12]; while (t < 0.6) { t += yield; const [x, y] = curve(0); seat(a, item, lerp(x0, x, Math.min(1, t / 0.6)) * d, y, 0); } } a.express(gom ? 'surprised' : 'cheery', 2); a.panda.lookAt(d * 0.7, 0.7, 1); let t = 0;
      if (gom) { while (t < 2.2) { t += yield; seat(a, item, -40 * d, -HIGH, Math.sin(t * 5) * 0.03); a.express(t > 1.2 ? 'shy' : 'surprised', 0.4); } } else if (a.id === 'first') { a.panda.lookAt(0, 0.4, 1.4); while (t < 0.8) { t += yield; c.u = Math.min(1, t * 3); } } else yield* a.wait(a.id === 'mom' ? 0.9 : 0.4);
      let roll = false;
      if (a.id === 'dad') { // 꽉! 엉덩이가 낀다. 들썩들썩하다가 뽕
        sfx('slide', a); yield* slideTo(a, item, 0, 0.42, 0.8, { acc: 1.6 }); a.panda.pat(1.6); sfx('nope', a); a.express('surprised', 1.2); D.funny = 1; yield* a.wait(1); a.express('sulky', 2); for (let i = 0; i < 3; i++) { a.panda.S.jelly.d += 1.6; sfx('step', a); yield* slideTo(a, item, 0.42, 0.42, 0.45, { jitter: 4 }); yield* a.wait(0.2); }
        c.u = 1; a.express('surprised', 1); sfx('pop', a); w.fx.burst('star', a.x, a.y - 40, { n: 4, k: 0.5, spread: 90 }); yield* slideTo(a, item, 0.42, 1, 0.5, { acc: 1.4 });
      } else if (a.id === 'mom') { sfx('slide', a); a.express('soothed', 1.6); yield* slideTo(a, item, 0, 1, 1.5, { acc: 1.5 }); }
      else if (a.id === 'hu' && Math.random() < 0.55) { roll = true; a.panda.to('ball', { dir: d, sec: 0.2 }); yield* a.wait(0.2); sfx('slide', a); yield* slideTo(a, item, 0, 1, 1, { acc: 1.8, spin: Math.PI * 4 }); }
      else { c.u = gom ? 0 : 1; a.express(gom ? 'shy' : 'happy', 1.6); sfx('slide', a); yield* slideTo(a, item, 0, 1, gom ? 1.35 : 0.95); }
      yield* land(a, item, d, a.id === 'dad' ? 34 : a.id === 'mom' ? 6 : gom ? 14 : 46); joy(a, 'slide');
      if (roll) { yield* a.pose('sit', { sec: 0.35 }); a.say('dizzy', 1.4); a.express('surprised', 0.9); yield* a.wait(1.1); }
      if (gom) { a.panda.blink = 1; a.express('surprised', 1); yield* a.wait(1.1); a.express('happy', 2.4); yield* a.pose('sit', { sec: 0.3 }); } else if (a.id === 'dad') { yield* a.pose('sit', { sec: 0.4 }); yield* a.react('giggle'); } else if (a.id === 'mom') { yield* a.pose('sit', { sec: 0.4 }); a.express('tender', 1.8); } else { yield* a.pose('sit', { sec: 0.3 }); yield* a.react(Math.random() < 0.5 ? 'hop' : 'cheer'); }
      if (!again(a, item, n)) break; yield* a.wait(0.8); yield* approach(a, item, LAD * d, 24);
    }
    yield* a.wait(0.7);
  } finally { D.funny = 0; leave(a, item); }
}
/** 미끄럼판 끝에서 땅으로 통 */
function* land(a: Actor, item: Placed, d: number, far: number): Script { const s = item.slot, x0 = a.x, l0 = a.lift, y1 = Math.min(785, Math.max(575, s.y + 16)); let t = 0; const sec = 0.24 + far / 300; while (t < sec) { t += yield; const u = Math.min(1, t / sec); a.x = Math.min(1130, Math.max(70, x0 + d * far * s.k * u)); a.y = lerp(s.y, y1, u); a.lift = Math.max(0, l0 * (1 - u) + far * 0.9 * u * (1 - u)); item.data.lean = (item.data.lean ?? 0) * (1 - u); } a.lift = 0; a.sortY = s.y + 2; item.data.on = item.data.spin = item.data.lean = 0; a.panda.grounded = true; a.panda.S.jelly.d += 2; sfx('bounce', a); a.world.fx.burst('petal', a.x, a.y - 4, { n: 5, k: 0.5, spread: 60, rise: 70, gravity: 160, life: 0.8, stagger: 0 }); yield* a.wait(0.35); a.sortY = null; }
/** 누룽지: 미끄럼판을 거꾸로 뛰어 올라가다가 주르륵 */
function* backwards(a: Actor, item: Placed, d: 1 | -1): Script {
  yield* a.walkTo(item.slot.x + d * 128, item.slot.y + 20, { run: 1 }); a.express('happy', 2); a.dir = d > 0 ? -1 : 1; a.panda.to('walk', { dir: a.dir, sec: 0.3 }); a.panda.S.run.t = 1; let t = 0;
  try { while (t < 1.5) { const dt = yield; t += dt; const s = 1 - Math.sin(Math.min(1, t / 1.5) * Math.PI / 2) * 0.62, [x, y] = curve(s); item.data.on = 1; seat(a, item, x * d, y, slope(s) * 0.8 * d); a.panda.walked(dt * 260 / a.k); } a.express('surprised', 1.4); sfx('slide', a); while (t < 2) { const dt = yield; t += dt; a.panda.walked(dt * 420 / a.k); } } finally { a.panda.S.run.t = 0; }
  item.data.funny = 1; yield* slideTo(a, item, 0.38, 1, 0.7); yield* land(a, item, d, 20); a.panda.to('sit', { sec: 0.25 }); yield* a.wait(0.8); cue(a.panda).u = 0; yield* a.react('giggle'); yield* approach(a, item, LAD * d, 24);
}
export const slide: ItemDef = { id: 'slide', label: '미끄럼틀', icon: 'slide', price: PRICE.slide, size: [112, 186], draw, drawFront, update: tilt, want: wish('slide'), use, tap: (item, w) => !!sendTo(w, item) };
defineProp('slide', (g) => { const p = { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: slide, t: 0, user: null, data: {} } as Placed; g.save(); g.translate(46, 94); g.scale(0.46, 0.46); draw(g, p); drawFront(g, p); g.restore(); });
