// hammock.ts — 해먹. 누우면 푹 꺼지고 흔들흔들. 판돌은 코를 골고, 누룽지는 못 자고, 누누는 폭 파묻힌다.
import { at, box, brush, COLOR as C, css, defineProp, lerp, PRICE, puff, spline, type Actor, type Ctx, type ItemDef, type Placed, type Pt, type Script, type World } from '../../../kit';
import { setCue } from '../../../panda/poses/play-cue';
import { again, approach, audience, big, hopOff, joy, leap, leave, oops, seat, sendTo, sfx, soft, tilt, tooYoung, toward, wish } from '../ride';

const TOP = -112, W = 92;
/** 늘어진 정도 1일 때 천 바닥은 y = 0 */
const sagY = (item: Placed) => TOP * (1 - lerp(0.6, 0.99, item.data.load ?? 0));
const sheet = (top: number, bottom: number): Pt[] => { const c = (x: number, dip: number) => dip * (1 - Math.abs(x / W) ** 2.2), n = 12, xs = Array.from({ length: n + 1 }, (_, i) => -W + (2 * W * i) / n); return spline([...xs.map((x): Pt => [x, c(x, top)]), ...xs.reverse().map((x): Pt => [x, 7 + c(x, bottom)])], 2); };
/** 앞자락: 양 끝이 얼굴을 가리지 않게 가운데만 주머니처럼 감싼다 */
const pocket = (w = 78): Pt[] => { const c = (x: number, dip: number) => dip * (1 - Math.abs(x / W) ** 2.2), n = 12, xs = Array.from({ length: n + 1 }, (_, i) => -w + (2 * w * i) / n), end = (x: number) => Math.abs(x / w) ** 6 * 30; return spline([...xs.map((x): Pt => [x, c(x, 66) + end(x)]), ...xs.reverse().map((x): Pt => [x, 7 + c(x, 107)])], 2); };
const stripes = (g: Ctx) => { for (let i = -4; i <= 4; i++) { g.strokeStyle = i % 2 ? 'rgba(255,250,238,.85)' : 'rgba(244,206,116,.55)'; g.lineWidth = 9; g.beginPath(); g.moveTo(i * 21, -10); g.quadraticCurveTo(i * 20, 60, i * 17, 130); g.stroke(); } };
function cloth(g: Ctx, item: Placed, front: boolean) { const sy = lerp(0.6, 0.99, item.data.load ?? 0), sw = item.data.th ?? 0; g.save(); g.translate(sw * 34 * (front ? 1 : 0.9), TOP); g.rotate(-sw * 0.12); g.scale(1, sy); if (front) brush(g, 'dc-hm-front', () => pocket(), C.red, { line: 0.4, vol: 0.9, paint: stripes }); else brush(g, 'dc-hm-back', () => sheet(34, 100), [214, 112, 98], { line: 0.35, vol: 0.7 }); g.restore(); }
function draw(g: Ctx, item: Placed) {
  puff(g, 0, 2, 122, 13, [112, 124, 92], 0.36); for (const s of [-1, 1]) { brush(g, 'dc-hm-post' + s, () => at(box(-7, 0, 14, 146, 5), s * 106, -142, s * -0.03), C.wood, { line: 0.4, flow: () => Math.PI / 2 }); brush(g, 'dc-hm-foot' + s, () => box(s * 102 - 19, -6, 38, 11, 5), C.woodD, { line: 0.35 }); }
  const sw = (item.data.th ?? 0) * 34; g.strokeStyle = css(C.cream); g.lineWidth = 5; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 104, -122); g.lineTo(s * 90 + sw * 0.9, TOP + 3); g.stroke(); } cloth(g, item, false);
}
const drawFront = (g: Ctx, item: Placed) => cloth(g, item, true);
function update(item: Placed, dt: number) {
  const d = item.data, a = item.user, on = !!a && !!d.on; d.th ??= 0; d.om ??= 0; toward(item, 'load', on && a && d.lie ? (a.id === 'dad' ? 1 : big(a) ? 0.88 : 0.42) : 0, dt, 7); if (d.push && on) { d.push = 0; d.om += 2.2; }
  const amp = Math.hypot(d.th, d.om / 2.4), goal = on ? d.amp ?? 0 : 0.02; d.om += (-5.8 * d.th + Math.sign(d.om || 1) * Math.max(-0.9, Math.min(1.6, (goal - amp) * 3))) * dt; d.th += d.om * dt; if (on && a && d.lie) seat(a, item, d.th * 34, sagY(item) - 3, -d.th * 0.16); tilt(item);
}
const STYLE: Record<string, { amp: number; sec: number }> = { mom: { amp: 0.32, sec: 15 }, dad: { amp: 0.22, sec: 17 }, first: { amp: 0.6, sec: 12 }, gom: { amp: 0.2, sec: 17 }, hu: { amp: 1.15, sec: 9 } };
function* use(a: Actor, item: Placed, w: World): Script {
  if (tooYoung(a)) { yield* oops(a, item, 'hammock'); return; } const d = item.data, st = STYLE[a.id], hu = a.id === 'hu'; yield* approach(a, item, a.x < item.slot.x ? -14 : 14); yield* a.pose('sit', { sec: 0.35 });
  try {
    for (let n = 1; ; n++) {
      const c = setCue(a.panda, { u: a.id === 'gom' ? 1 : 0, v: a.temper.active }); a.panda.to('play-nap', { sec: 0.5, dir: a.dir }); yield* leap(a, item, 0, -52, { arc: big(a) ? 26 : 44 }); d.lie = 1; d.amp = 0.7; d.om = (d.om || 0) + 1.1; sfx('swing', a); a.express('surprised', 0.8); yield* a.wait(1.1);
      a.express(hu ? 'happy' : 'cheery', 3); d.amp = st.amp; audience(a, item, w, n === 1 ? 0.35 : 0, 1); let t = 0, told = false; const nap = !hu; if (a.id === 'mom') c.w = 0;
      while (t < (w.time === 'night' && nap ? st.sec * 2 : st.sec) && !(d.hurry && t > 4)) {
        const dt = yield; t += dt; if (!told && t > 2.8) { told = true; joy(a, 'hammock'); }
        if (nap && t > 4.2) { if (!d.nap) { d.nap = 1; d.amp = st.amp * 0.5; } a.express('asleep', 0.6); c.v *= 1 - dt * 2; if (!a.bubble && Math.random() < dt * 0.35) a.say('zzz', 2.6); if (a.id === 'dad') { c.w = soft((t - 4.6) / 1.2); a.panda.S.jelly.d += Math.sin(t * 2.3) * dt * 3.4; if (Math.random() < dt * 0.3) sfx('sleep', a); } }
        if (hu) { a.express(t % 3 < 2 ? 'happy' : 'surprised', 0.4); c.v = 1; if (Math.random() < dt * 0.9) a.panda.lookAt(Math.random() * 2 - 1, -0.4, 0.8); }
        if (a.id === 'first' && t > 4.2 && t % 4.4 > 3.6) a.express('curious', 0.3); // 자는 척하다 한쪽 눈을 뜬다
      }
      d.nap = 0; if (a.id === 'dad' || (hu && Math.random() < 0.7)) { // 뒤척이다 데구루루 쿵
        a.express('surprised', 1.2); d.amp = 1.2; yield* a.wait(0.8); d.lie = d.amp = 0; d.funny = 1; a.panda.to('ball', { sec: 0.25 }); const s = a.x < 600 ? 1 : -1; yield* hopOff(a, item, s * 30, 40, { sec: 0.5, arc: 24, spin: s * Math.PI * 2 }); sfx('bounce', a); a.panda.S.jelly.d += 2.4; w.fx.burst('star', a.x, a.y - 30, { n: 4, k: 0.5, spread: 90 }); yield* a.pose('sit', { sec: 0.5 }); a.express('surprised', 1); yield* a.wait(1.1); yield* a.react(hu ? 'giggle' : 'scratch');
      } else { a.express('yawn', 1.6); yield* a.wait(1.3); d.lie = 0; a.panda.to('stretch', { sec: 0.4 }); yield* hopOff(a, item, 0, 40, { arc: big(a) ? 16 : 30 }); sfx('yawn', a); yield* a.wait(1.2); yield* a.pose('sit', { sec: 0.4 }); a.express('happy', 1.6); }
      if (!again(a, item, n + 1)) break; yield* a.wait(1); yield* a.pose('sit', { sec: 0.3 });
    }
    yield* a.wait(0.8);
  } finally { d.lie = d.amp = d.nap = d.funny = 0; leave(a, item); }
}
export const hammock: ItemDef = { id: 'hammock', label: '해먹', icon: 'hammock', price: PRICE.hammock, size: [112, 150], draw, drawFront, update, want: wish('hammock'), use, tap: (item, w) => !!sendTo(w, item) };
defineProp('hammock', (g) => { const p = { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: hammock, t: 0, user: null, data: { load: 0.25 } } as Placed; g.save(); g.translate(50, 84); g.scale(0.44, 0.44); draw(g, p); drawFront(g, p); g.restore(); });
