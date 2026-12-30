// swing.ts — 그네. 진자처럼 흔들리고, 줄은 판다가 잡은 손을 지나간다.
import { at, box, brush, COLOR as C, css, defineProp, ellipse, PRICE, puff, type Actor, type Ctx, type ItemDef, type Placed, type Script, type World } from '../../../kit';
import { cue, setCue } from '../../../panda/poses/play-cue';
import { again, approach, audience, big, cute, hopOff, joy, leap, leave, oops, seat, sfx, sendTo, tilt, tooYoung, toward, wish } from '../ride';

const TOP = -222, LEN = 186;
const bob = (item: Placed) => { const th = item.data.th ?? 0, L = LEN + (item.data.sag ?? 0); return { x: Math.sin(th) * L, y: TOP + Math.cos(th) * L, th, L }; };
/** 판다가 줄을 잡은 손(물건 좌표). 아무도 없으면 null */
function hands(item: Placed): [number, number][] | null {
  const a = item.user; if (!a || !item.data.on || a.panda.showing !== 'play-swing') return null; const p = a.panda, f = p.compose(), k = (a.k * p.scale) / item.slot.k, F = p.parts.armF, b = bob(item), c = Math.cos(p.B.lean), s = Math.sin(p.B.lean), out: [number, number][] = [];
  for (const n of ['handL', 'handR']) { const q = f.places.find((o) => o.slot === n); if (!q) return null; const x = q.x - Math.sin(q.rot) * F * q.sy, y = q.y + Math.cos(q.rot) * F * q.sy; out.push([b.x + (x * c - y * s) * k, b.y + (x * s + y * c) * k]); } return out;
}
function draw(g: Ctx, item: Placed) {
  puff(g, 0, 2, 118, 13, [112, 124, 92], 0.34); for (const s of [-1, 1]) { brush(g, 'dc-sw-back' + s, () => at(box(-4.5, 0, 9, 214, 4), s * 78, -216, s * 0.16), C.woodD, { line: 0.35, flow: () => Math.PI / 2 }); brush(g, 'dc-sw-leg' + s, () => at(box(-6, 0, 12, 232, 5), s * 76, -226, -s * 0.17), C.wood, { line: 0.4, flow: () => Math.PI / 2 }); }
  brush(g, 'dc-sw-beam', () => box(-96, -232, 192, 14, 6), C.wood, { line: 0.4, flow: () => 0 }); for (const [x, c] of [[-84, C.red], [84, C.yellow]] as const) brush(g, 'dc-sw-cap' + x, () => ellipse(x, -226, 10, 10), c, { line: 0.3 });
  const b = bob(item), h = hands(item), cs = Math.cos(b.th), sn = Math.sin(b.th); g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [i, s] of [-1, 1].entries()) { const x0 = s * 48, x1 = b.x + s * 46 * cs, y1 = b.y - s * 46 * sn + 3; for (const [w, col] of [[5.4, 'rgba(120,86,62,.55)'], [3.4, css([226, 190, 142])]] as const) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, TOP + 4); if (h) g.lineTo(h[i][0], h[i][1]); g.lineTo(x1, y1); g.stroke(); } }
  g.save(); g.translate(b.x, b.y); g.rotate(-b.th); brush(g, 'dc-sw-seat', () => box(-54, -2, 108, 12, 5), C.red, { line: 0.4, flow: () => 0 }); g.restore();
}
function update(item: Placed, dt: number) {
  const d = item.data, a = item.user, on = !!a && !!d.on, w2 = 6.4; d.th ??= 0; d.om ??= 0; toward(item, 'sag', on && a ? (big(a) ? (a.id === 'dad' ? 28 : 14) : 0) : 0, dt, 6);
  const amp = Math.sqrt(d.th ** 2 + d.om ** 2 / w2), want = on ? d.amp ?? 0 : 0.015; if (d.push && on) { d.push = 0; d.boost = 1; } d.boost = (d.boost ?? 0) * Math.exp(-dt * 0.45); const goal = want * (1 + d.boost * 0.7);
  d.om += (-w2 * Math.sin(d.th) + Math.sign(d.om || 1) * Math.max(-1.1, Math.min(1.4, (goal - amp) * 3.4))) * dt; const old = d.th; d.th += d.om * dt; if (on && old * d.th < 0 && amp > 0.2) sfx('swing', a!);
  if (on && a && d.ride) { const b = bob(item); seat(a, item, b.x, b.y, -b.th); const c = cue(a.panda); c.u = Math.max(-1, Math.min(1, (d.om / (Math.max(0.2, amp) * 2.53)) * Math.min(1, amp / 0.3))); if (amp > 0.35) { a.panda.S.earL.d -= d.om * dt * 26; a.panda.S.earR.d -= d.om * dt * 26; } } tilt(item);
}
const STYLE: Record<string, { amp: number; sec: number }> = { mom: { amp: 0.26, sec: 9 }, dad: { amp: 0.09, sec: 8 }, first: { amp: 0.44, sec: 9 }, gom: { amp: 0.07, sec: 11 }, hu: { amp: 0.62, sec: 8 } };
function* use(a: Actor, item: Placed, w: World): Script {
  if (tooYoung(a)) { yield* oops(a, item, 'swing'); return; } const d = item.data, st = STYLE[a.id]; yield* approach(a, item, a.x < item.slot.x ? -20 : 20); yield* a.pose('sit', { sec: 0.35 });
  try {
    for (let n = 1; ; n++) {
      setCue(a.panda, { v: a.id === 'gom' ? 1 : 0 }); a.panda.to('play-swing', { sec: 0.4 }); d.amp = 0; const b = bob(item); yield* leap(a, item, b.x, b.y, { arc: big(a) ? 22 : 40 }); d.ride = 1; d.om = (d.om || 0) + 0.25; audience(a, item, w, n === 1 ? 0.55 : 0, 1);
      if (a.id === 'dad') { sfx('swing', a); a.express('surprised', 1.4); a.panda.S.jelly.d += 2; yield* a.wait(1.2); d.funny = 1; a.panda.lookAt(0, 0.8, 1.4); yield* a.wait(1.2); a.express('happy', 8); } else a.express(a.id === 'gom' ? 'surprised' : 'cheery', 2.4);
      d.amp = st.amp; let t = 0, brave = false, told = false;
      while (t < st.sec && !(d.hurry && t > 3.5)) {
        const dt = yield; t += dt; if (!told && t > 2.6) { told = true; joy(a, 'swing'); }
        if (a.id === 'gom' && !brave) { if (t < 5) a.express(t % 2.4 < 1.5 ? 'shy' : 'surprised', 0.5); else { brave = true; d.amp = 0.3; a.express('happy', 7); a.hearts(1, 0.5); } } if (a.id === 'gom') cue(a.panda).v += ((brave ? 0.15 : 1) - cue(a.panda).v) * Math.min(1, dt * 2);
        if (a.id === 'mom' && Math.random() < dt * 0.7) w.fx.burst('note', a.head.x + 30, a.headTop.y, { n: 1, k: 0.62, spread: 40 }); if (a.id === 'hu' && t > 2 && Math.random() < dt) a.express('happy', 1.4); if (a.id === 'first' && t > 3) a.express('happy', 0.5);
        if (a.id === 'dad' && Math.random() < dt * 0.3) { a.panda.S.jelly.d += 1; sfx('swing', a); }
      }
      if (a.id === 'hu' || (a.id === 'first' && Math.random() < 0.5)) { // 제일 높은 데서 휙! 뛰어내린다
        const side = cute(item); let g = 0; while (g < 3 && !(d.th * side > 0.3 && d.om * side < 1.1 && d.om * side > -0.4)) g += yield; d.ride = 0; a.panda.to('cheer', { sec: 0.2 }); a.express('happy', 1.2); sfx('slide', a); const hard = a.id === 'hu'; d.amp = 0; yield* hopOff(a, item, side * 168, 40, { sec: 0.72, arc: 66 });
        if (hard) { a.panda.react('tumble', { dir: side }); yield* a.until(() => !a.panda.reacting, 5); yield* a.pose('sit', { sec: 0.3 }); a.say('dizzy', 1.4); a.express('surprised', 0.8); yield* a.wait(0.9); } yield* a.react(hard ? 'giggle' : 'cheer');
      } else { d.amp = 0.02; yield* a.wait(big(a) ? 1.2 : 0.8); d.ride = 0; a.panda.to('sit', { sec: 0.4 }); yield* hopOff(a, item, (a.x < w.camera.x ? 1 : -1) * 24, 36, { arc: big(a) ? 18 : 34 }); }
      a.express('happy', 1.6); if (!again(a, item, n)) break; yield* a.wait(1.3); yield* a.walkTo(item.slot.x + (a.x < item.slot.x ? -20 : 20), item.slot.y + 30, { run: a.temper.active }); yield* a.pose('sit', { sec: 0.3 });
    }
    yield* a.wait(0.8);
  } finally { d.ride = d.amp = d.funny = 0; leave(a, item); }
}
export const swing: ItemDef = { id: 'swing', label: '그네', icon: 'swing', price: PRICE.swing, size: [92, 236], draw, update, want: wish('swing'), use, tap: (item, w) => !!sendTo(w, item) };
defineProp('swing', (g) => { g.save(); g.translate(50, 97); g.scale(0.41, 0.41); draw(g, { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: swing, t: 0, user: null, data: { th: 0.22 } }); g.restore(); });
