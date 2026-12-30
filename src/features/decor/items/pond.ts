// pond.ts — 연못. 들어가면 물이 찰랑이고, 누룽지는 대포알처럼 뛰어든다.
import { brush, defineProp, ellipse, lerp, PRICE, prop, puff, spline, type Actor, type Ctx, type ItemDef, type Placed, type Pt, type Script, type World } from '../../../kit';
import { cue, setCue } from '../../../panda/poses/play-cue';
import { again, approach, audience, big, hopOff, joy, leap, leave, seat, sendTo, sfx, tilt, toward, wish } from '../ride';

const RX = 112, RY = 30, Y = -10, STONE: [number, number, number, number][] = [[-112, -8, 17, 11], [-88, 14, 21, 12], [-52, 24, 19, 10], [58, 23, 21, 11], [92, 13, 20, 12], [113, -9, 16, 11]], BACK: [number, number, number, number][] = [[-86, -30, 17, 9], [-46, -40, 20, 9], [4, -43, 19, 8], [50, -39, 21, 9], [90, -29, 17, 9]];
const stone = (g: Ctx, l: typeof STONE, id: string) => { for (const [i, [x, y, a, b]] of l.entries()) brush(g, `dc-pd-${id}${i}`, () => ellipse(x, y, a, b), i % 2 ? [214, 206, 192] : [198, 192, 184], { line: 0.35, vol: 0.9 }); };
/** 물결 고리 */
function rings(g: Ctx, item: Placed, front: boolean) { const wave = item.data.wave ?? 0; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (item.t * (0.2 + wave * 0.35) + i / 3) % 1, x = item.data.on ? (item.data.wx ?? 0) : -30, rx = 14 + u * (52 + wave * 26), ry = rx * 0.25; g.strokeStyle = `rgba(255,255,255,${(1 - u) * (0.34 + wave * 0.4)})`; g.lineWidth = 2.4; g.beginPath(); g.ellipse(x, front ? 2 : -8, rx, ry, 0, front ? 0.12 : 0, front ? Math.PI - 0.12 : Math.PI * 2); g.stroke(); } }
function draw(g: Ctx, item: Placed) {
  puff(g, 0, 6, 142, 28, [112, 124, 92], 0.4); stone(g, BACK, 'b'); brush(g, 'dc-pd-water', () => ellipse(0, Y, RX, RY), [160, 206, 224], { line: 0.35, vol: 0.5, wash: 1.3, paint: (q) => { puff(q, -30, Y - 14, 60, 9, [255, 255, 255], 0.55); puff(q, 40, Y + 12, 70, 12, [108, 170, 200], 0.6); } }); rings(g, item, false);
  if (!item.data.pad) { const b = Math.sin(item.t * 1.3) * 1.5; prop(g, 'lily', 62, -20 + b, 0.9); prop(g, 'bloom', 70, -28 + b, 0.72); } prop(g, 'lily', -70, -16 + Math.sin(item.t * 1.1 + 2) * 1.5, 0.72);
}
function drawFront(g: Ctx, item: Placed) {
  const w = item.data.wave ?? 0, dy = Math.sin(item.t * 5) * 3 * w; g.save(); g.translate(0, dy); g.globalAlpha = 0.9; brush(g, 'dc-pd-front', () => spline([...Array.from({ length: 13 }, (_, i): Pt => { const a = (i / 12) * Math.PI; return [Math.cos(a) * RX * 0.985, Y + Math.sin(a) * RY * 0.97]; }), [-80, Y + 5], [-40, Y + 9], [0, Y + 6], [40, Y + 9], [80, Y + 5]], 2), [150, 200, 222], { line: 0, vol: 0.3, wash: 1.2, paint: (q) => puff(q, 0, Y + 24, 90, 9, [118, 176, 204], 0.6) }); g.globalAlpha = 1; rings(g, item, true); g.restore(); stone(g, STONE, 'f');
}
const spray = (w: World, a: Actor, n: number, k = 1) => { w.fx.burst('splash', a.x, a.y - 26, { n, k: 0.5 * k, spread: 110 * k, rise: 130 * k, gravity: 380, life: 0.85, stagger: 0.01 }); sfx('splash', a); };
function update(item: Placed, dt: number) { const d = item.data, a = item.user; toward(item, 'wave', a && d.on && d.in ? (d.calm ? 0.25 : 1) : 0, dt, 2.5); if (a && d.in) { d.wx = (a.x - item.slot.x) / item.slot.k; seat(a, item, d.px ?? 0, 7 + Math.sin(item.t * 2.4) * 1.5, Math.sin(item.t * 1.7) * 0.03); if (d.push) { d.push = 0; spray(a.world, a, 9); a.panda.S.jelly.d += 1.4; } } tilt(item); }
function* use(a: Actor, item: Placed, w: World): Script {
  const d = item.data, hu = a.id === 'hu', gom = a.id === 'gom', side = a.x < item.slot.x ? -1 : 1; let hat = false;
  try {
    if (hu && a.canWalk) { yield* a.walkTo(item.slot.x + side * 235, item.slot.y + 26, { run: 1 }); a.express('happy', 3); yield* a.pose('sit', { sec: 0.25 }); a.panda.S.jelly.d -= 2; yield* a.wait(0.4); yield* a.walkTo(item.slot.x + side * 150, item.slot.y + 26, { run: 1 }); a.panda.to('ball', { sec: 0.18, dir: side > 0 ? -1 : 1 }); yield* leap(a, item, 0, 8, { sec: 0.72, arc: 118, sound: 'slide' }); spray(w, a, 18, 1.5); d.funny = 1; for (const o of w.others(a)) if (o.distance(item.slot) < 260 && !o.asleep) { o.express('surprised', 1.2); o.panda.pat(1); } }
    else { yield* approach(a, item, side * 104, 26); yield* a.pose('sit', { sec: 0.35 }); a.lookAt(item.slot.x, item.slot.y, 1.6);
      if (gom) { const c = setCue(a.panda, { u: 0 }); a.panda.to('play-splash', { sec: 0.4 }); a.express('curious', 2); yield* a.wait(1.5); c.u = 0.35; spray(w, a, 2, 0.6); a.express('surprised', 1.2); yield* a.wait(0.6); c.u = 0; yield* a.wait(1.2); a.express('shy', 1.6); yield* a.pose('sit', { sec: 0.4 }); }
      yield* leap(a, item, 0, 6, { arc: big(a) ? 18 : 36 }); spray(w, a, a.id === 'dad' ? 14 : 5, a.id === 'dad' ? 1.35 : 0.8); }
    d.in = 1; const c = setCue(a.panda, { u: 0 }); audience(a, item, w, 0.55, 1);
    for (let n = 1; ; n++) {
      a.panda.to('play-splash', { sec: 0.35 }); a.express('surprised', 0.9); yield* a.wait(0.9); let t = 0, told = false; d.calm = gom || a.id === 'mom' || a.id === 'dad' ? 1 : 0; const force = { mom: 0.3, dad: 0.12, first: 0.85, gom: 0.28, hu: 1 }[a.id], sec = big(a) ? 10 : 8; a.express(a.id === 'dad' || a.id === 'mom' ? 'soothed' : 'happy', 5);
      while (t < sec && !(d.hurry && t > 3.5)) {
        const dt = yield; t += dt; const burst = a.id === 'mom' || a.id === 'dad' ? 1 : t % 3.2 < 2.2 ? 1 : 0; c.u = lerp(c.u, force * burst, Math.min(1, dt * 5)); if (c.u > 0.2 && Math.random() < dt * (2 + c.u * 5)) { const s = Math.random() < 0.5 ? -1 : 1; w.fx.burst('splash', a.x + s * a.width * 0.42, a.y - 20, { n: 1 + Math.round(c.u * 2), k: 0.34 + c.u * 0.16, spread: 34, rise: 70 + c.u * 70, gravity: 340, life: 0.7, stagger: 0 }); if (Math.random() < 0.3) sfx('splash', a); }
        if (!told && t > 2) { told = true; joy(a, 'pond'); if (!big(a)) a.express('happy', 4); }
        if (a.id === 'dad' && t > 3 && !hat) { hat = true; d.pad = 1; d.funny = 1; c.w = 1; c.toy = { draw: (g) => prop(g, 'lily', 0, 0, 2.3) }; sfx('pop', a); } if (a.id === 'dad' && t > 3) a.express('bliss', 0.5);
        if (a.id === 'first' && t > 4 && Math.random() < dt * 0.6) a.panda.lookAt(0, 0.1, 1); if (burst && a.temper.active > 0.6) a.express('happy', 0.4);
      }
      if (n > 1 || !again(a, item, n)) break;
    }
    d.in = 0; a.panda.to('sit', { sec: 0.3 }); yield* hopOff(a, item, (a.x < 600 ? 1 : -1) * 158, 30, { arc: big(a) ? 24 : 46, sec: 0.6 }); spray(w, a, 4, 0.7); d.pad = 0; yield* a.wait(0.3);
    a.express('composed', 0.8); a.panda.react('wiggle'); for (let i = 0; i < 4; i++) { w.fx.burst('splash', a.head.x, a.head.y, { n: 4, k: 0.34, spread: 90, rise: 60, gravity: 260, life: 0.6, stagger: 0 }); yield* a.wait(0.22); } yield* a.until(() => !a.panda.reacting, 3); a.express('happy', 1.6); yield* a.wait(1); // 부르르 물을 턴다
  } finally { d.in = d.pad = d.funny = d.calm = 0; cue(a.panda).w = 0; leave(a, item); }
}
export const pond: ItemDef = { id: 'pond', label: '연못', icon: 'pond', price: PRICE.pond, size: [120, 60], draw, drawFront, update, want: wish('pond'), use, tap: (item, w) => { if (sendTo(w, item)) return true; w.fx.burst('splash', item.slot.x, item.slot.y - 10, { n: 5, k: 0.4, spread: 50, rise: 90, gravity: 320, life: 0.7, stagger: 0 }); return true; } };
defineProp('pond', (g) => { const p = { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: pond, t: 0, user: null, data: {} } as Placed; g.save(); g.translate(50, 54); g.scale(0.38, 0.55); draw(g, p); drawFront(g, p); g.restore(); });
