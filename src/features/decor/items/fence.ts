// fence.ts — 울타리. 아이들은 뒤에 숨었다가 까꿍, 어른은 두 팔을 척 걸치고 쉰다.
import { box, brush, COLOR as C, defineProp, heart, PRICE, puff, spline, type Actor, type Ctx, type ItemDef, type Placed, type Script, type World } from '../../../kit';
import { setCue } from '../../../panda/poses/play-cue';
import { audience, big, joy, leave, sendTo, sfx, tilt, wish } from '../ride';

const H = 50;
const draw = (g: Ctx) => puff(g, 0, 2, 116, 11, [112, 124, 92], 0.36);
function drawFront(g: Ctx, item: Placed) {
  const j = item.data.push ? Math.sin(item.t * 40) * 1.2 : 0; g.save(); g.translate(j, 0); for (const y of [-40, -20]) brush(g, 'dc-fc-rail' + y, () => box(-104, y, 208, 9, 4), C.wood, { line: 0.4, flow: () => 0 });
  for (let i = 0; i < 7; i++) { const x = -90 + i * 30; g.save(); g.translate(x, 0); brush(g, 'dc-fc-post' + (i % 3), () => spline([[-9.5, 3], [-10, -H + 4], [-5, -H - 5], [0, -H - 8 - (i % 3)], [5, -H - 5], [10, -H + 4], [9.5, 3], [0, 5]], 1.6), i % 2 ? C.white : C.cream, { line: 0.5, vol: 0.7, flow: () => Math.PI / 2 }); if (i === 3) brush(g, 'dc-fc-hrt', () => heart(0, -30, 0.42), C.red, { line: 0 }); g.restore(); } g.restore();
}
function* use(a: Actor, item: Placed, w: World): Script {
  const d = item.data, s = item.slot, side = a.x < s.x ? -1 : 1; yield* a.walkTo(s.x + side * 128 * s.k, s.y - 4, { run: a.temper.active * 0.6 }); yield* a.walkTo(s.x + side * 118 * s.k, s.y - 4);
  try {
    d.on = 1; a.panda.to('walk', { dir: side > 0 ? -1 : 1, sec: 0.3 }); const x0 = a.x, y0 = a.y; let t = 0; const sec = big(a) ? 1.5 : 1.1; while (t < sec) { const dt = yield; t += dt; const u = Math.min(1, t / sec), nx = x0 + (s.x - x0) * u; a.panda.walked(Math.abs(nx - a.x) / a.k); a.x = nx; a.y = y0 + (s.y - 3 - y0) * u; a.sortY = s.y - 0.5; } // 울타리 뒤로 돌아 들어간다
    const local = (H * s.k) / (a.k * a.panda.scale), c = setCue(a.panda, { w: local }); a.panda.to('play-peek', { sec: 0.4 }); a.express('cheery', 2);
    if (big(a)) { yield* a.wait(1); a.express(a.id === 'dad' ? 'soothed' : 'tender', 8); joy(a, 'fence'); let q = 0; while (q < 7 && !(d.hurry && q > 3)) { const dt = yield; q += dt; c.v = Math.sin(q * 0.9) * 0.6; if (a.id === 'dad' && q > 3.4) a.express('sleepy', 0.4); } a.express('happy', 1.4); }
    else {
      yield* a.wait(0.5); audience(a, item, w, 0.6, 1); const rounds = a.id === 'gom' ? 2 : 3;
      for (let i = 0; i < rounds; i++) { // 숨었다가… 까꿍!
        const hide = a.id === 'gom' ? 2 : 0.8 + Math.random() * 1; let q = 0; a.express('composed', 0.6); while (q < hide) { q += yield; c.u = Math.min(1, q * 4); a.panda.S.earL.d += Math.sin(q * 22) * 0.35; } if (a.id === 'hu') c.v = Math.random() < 0.5 ? -1 : 1; else c.v = Math.sin(i * 2.2) * 0.7;
        a.express(i % 2 ? 'surprised' : 'happy', 1.4); sfx('pop', a); q = 0; a.panda.S.jelly.d -= 2; while (q < 1.3) { q += yield; c.u = Math.max(0, 1 - q * 7) - Math.sin(Math.min(1, q * 2.4) * Math.PI) * 0.22; a.panda.lookAt(0, 0.1, 0.3); } if (i === 0) { joy(a, 'fence'); d.funny = 1; }
      }
      c.u = 0; a.express('happy', 1.6); yield* a.wait(0.6);
    }
    d['at-' + a.id] = item.t; t = 0; a.panda.to('walk', { dir: -side as -1 | 1, sec: 0.3 }); const x1 = a.x; while (t < sec) { t += yield; const u = Math.min(1, t / sec), nx = x1 - side * 122 * s.k * u; a.panda.walked(Math.abs(nx - a.x) / a.k); a.x = Math.min(1130, Math.max(70, nx)); }
  } finally { d.funny = 0; leave(a, item); }
}
export const fence: ItemDef = { id: 'fence', label: '울타리', icon: 'fence', price: PRICE.fence, size: [106, 62], draw, drawFront, update: tilt, want: wish('fence'), use, tap: (item, w) => { item.data.push = 1; setTimeout(() => { item.data.push = 0; }, 260); return !!sendTo(w, item) || true; } };
defineProp('fence', (g) => { g.save(); g.translate(50, 72); g.scale(0.44, 0.72); drawFront(g, { slot: { id: '', x: 0, y: 0, k: 1, row: 'back' }, def: fence, t: 0, user: null, data: {} }); g.restore(); });
