// lantern.ts — 등불. 해가 지면 켜지고, 판다들이 불빛 아래 모여 반딧불이를 본다.
import { at, box, brush, COLOR as C, css, defineProp, ellipse, PRICE, PRIO, puff, spline, type Actor, type Ctx, type ItemDef, type Placed, type Script, type World } from '../../../kit';
import { setCue } from '../../../panda/poses/play-cue';
import { approach, big, joy, leave, sendTo, sfx, tilt, toward, wish } from '../ride';

const LX = 34, LY = -138;
function draw(g: Ctx, item: Placed) {
  const lit = item.data.lit ?? 0; puff(g, 0, 2, 46, 10, [112, 124, 92], 0.4); brush(g, 'dc-ln-foot', () => spline([[-24, 4], [-20, -8], [0, -12], [20, -8], [24, 4], [0, 8]], 2), [206, 198, 186], { line: 0.35, vol: 0.9 }); brush(g, 'dc-ln-pole', () => box(-6, -196, 12, 194, 5), C.woodD, { line: 0.4, flow: () => Math.PI / 2 }); brush(g, 'dc-ln-arm', () => at(box(0, -5, 52, 10, 4), -10, -186, -0.05), C.woodD, { line: 0.4 });
  g.save(); g.translate(LX, -186); g.rotate(Math.sin(item.t * 1.1) * 0.05 + (item.data.push ?? 0) * Math.sin(item.t * 7) * 0.2); g.strokeStyle = css(C.woodD); g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 16); g.stroke(); g.translate(0, LY + 186);
  brush(g, 'dc-ln-body', () => ellipse(0, 0, 27, 30), [252, 226, 170], { line: 0.4, vol: 0.8, tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.18)'; q.lineWidth = 1.8; for (const y of [-16, -5, 6, 17]) { q.beginPath(); q.moveTo(-30, y); q.quadraticCurveTo(0, y + 5, 30, y); q.stroke(); } } }); if (lit > 0.02) { g.globalAlpha = lit; puff(g, 0, 0, 28, 30, [255, 216, 120], 0.95); puff(g, 0, 2, 15, 17, [255, 250, 214], 1); g.globalAlpha = 1; }
  brush(g, 'dc-ln-cap', () => box(-15, -35, 30, 9, 4), C.red, { line: 0.4 }); brush(g, 'dc-ln-base', () => box(-12, 26, 24, 8, 4), C.red, { line: 0.4 }); g.restore();
}
/** 등불이 켜졌을 때의 빛과 반딧불이. 어둠을 덮은 뒤에 그려야 환하다 */
export function glow(g: Ctx, w: World) {
  if (w.covered) return; const item = [...w.placed.values()].find((p) => p.def.id === 'lantern'), lit = (item?.data.lit ?? 0) * (0.5 + 0.5 * w.light.night); if (!item || lit < 0.02) return; const s = item.slot, x = s.x + LX * s.k, y = s.y + LY * s.k, fl = 1 + Math.sin(w.t * 5.3) * 0.02 + Math.sin(w.t * 8.7) * 0.015; w.camera.apply(g); g.globalCompositeOperation = 'lighter';
  const pool = (cx: number, cy: number, rx: number, ry: number, col: string, a: number) => { g.save(); g.translate(cx, cy); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.45, `rgba(${col},${a * 0.42})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  pool(x, y, 250 * fl, 230 * fl, '255,186,96', 0.34 * lit); pool(x, y, 60, 62, '255,226,150', 0.42 * lit); pool(s.x + 10, s.y, 230, 66, '255,190,100', 0.24 * lit);
  for (let i = 0; i < 7; i++) { const a = w.t * (0.22 + i * 0.03) + i * 2.1, fx = s.x + Math.cos(a) * (70 + i * 19) + Math.sin(a * 2.3) * 16, fy = s.y - 74 - i * 13 + Math.sin(a * 1.7 + i) * 34, b = Math.max(0, Math.sin(w.t * 1.8 + i * 1.7)) * lit; if (b > 0.05) { pool(fx, fy, 15, 15, '214,240,120', 0.7 * b); g.fillStyle = `rgba(250,255,200,${b})`; g.beginPath(); g.arc(fx, fy, 2.2, 0, 7); g.fill(); } }
}
function update(item: Placed, dt: number, w: World) { const d = item.data; toward(item, 'lit', w.time === 'day' && !d.demo ? 0 : 1, dt, 1.4); if (d.demo) d.demo = Math.max(0, d.demo - dt); if (d.push) d.push = d.push > 0.02 ? d.push * Math.exp(-dt * 1.6) : 0; tilt(item); }
/** 등불이 오른쪽에 달려 있어, 오른쪽에 앉을 때는 가리지 않게 더 떨어진다 */
const gap = (a: Actor, side: number) => (big(a) ? (side > 0 ? 160 : 104) : side > 0 ? 96 : 72);
function* use(a: Actor, item: Placed, w: World): Script {
  const d = item.data, s = item.slot, side = big(a) ? (s.x > 190 ? -1 : 1) : a.x < s.x ? -1 : 1, gaze = () => a.lookAt(s.x + LX * s.k, s.y + LY * s.k, 0.4); yield* approach(a, item, side * gap(a, side), 32); yield* a.pose('sit', { sec: 0.4 });
  try {
    if (w.time === 'day') { d.demo = 9; sfx('pop', a); } a.express('surprised', 1); yield* a.wait(0.8); a.express(a.temper.bold < 0.2 ? 'tender' : 'cheery', 5); let t = 0, told = false; const kid = !big(a);
    const mate = w.others(a).filter((o) => o.brain.free(PRIO.social) && !o.attending && !o.asleep && o.canWalk && o.distance(s) < 560).sort((p, q) => p.distance(s) - q.distance(s))[0]; // 곁에 한 마리가 더 와서 나란히 본다
    if (mate) void mate.brain.perform('watch', function* (): Script { yield* mate.walkTo(s.x - side * gap(mate, -side), s.y + 34); yield* mate.pose('sit', { sec: 0.4 }); let q = 0; while (q < 8 && item.user) { q += yield; mate.lookAt(s.x + LX * s.k, s.y + LY * s.k, 0.4); mate.express('tender', 0.5); } mate.hearts(1, 0.5); }, PRIO.social);
    while (t < 9 && !(d.hurry && t > 4)) {
      const dt = yield; t += dt; gaze(); if (!told && t > 2.2) { told = true; joy(a, 'lantern'); }
      if (kid && t > 3.4 && t - dt <= 3.4) { a.express('happy', 3); setCue(a.panda); a.panda.to('play-catch', { sec: 0.3 }); } // 반딧불이를 잡아 보려고 휘적휘적
      if (kid && t > 3.4 && t < 6.6) a.panda.hop = a.temper.active > 0.6 ? Math.max(0, Math.sin(t * 7)) * 14 : 0; if (kid && t >= 6.6 && t - dt < 6.6) { a.panda.hop = 0; a.panda.to('sit', { sec: 0.4 }); } if (!kid && t > 4) a.express('soothed', 0.5);
      if (a.id === 'dad' && t > 6) { a.express('sleepy', 0.5); }
    }
    d['at-' + a.id] = item.t; a.hearts(1, 0.5); yield* a.wait(1);
  } finally { a.panda.hop = 0; leave(a, item); }
}
export const lantern: ItemDef = { id: 'lantern', label: '등불', icon: 'lantern', price: PRICE.lantern, size: [54, 200], draw, update, want: wish('lantern'), use, tap: (item, w) => { item.data.push = 1; item.data.demo = Math.max(item.data.demo ?? 0, 6); sendTo(w, item); return true; } };
defineProp('lantern', (g) => { const p = { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: lantern, t: 0, user: null, data: { lit: 1 } } as Placed; g.save(); g.translate(43, 96); g.scale(0.46, 0.46); draw(g, p); g.restore(); });
