// tricks.ts — 보고 있고 싶은 재롱들. 판다마다 하는 재롱과 자주 하는 정도가 다르다(TRICK.love).
import { defineBehavior, PRIO, type Script } from '../brain';
import { pick, rand, type Actor } from '../../world/actor';
import { Butterfly } from '../../world/butterfly';
import { GROUND } from '../../world/layout';
import type { World } from '../../world/world';
import { game } from '../../game/game';
import { TRICK } from '../../game/tuning';
import { smooth } from '../../panda/paint';
import { FALL_AT, SNEEZE_AT, TIP_AT } from '../../panda/tricks';
import { beside } from './family';

/** 마을에서 그 재롱을 마지막으로 본 시각. 여럿이 같은 재롱을 연달아 하지 않는다 */
const seen = new WeakMap<World, Map<string, number>>();
const fresh = (w: World, id: string) => { const t = seen.get(w)?.get(id); return t === undefined ? 1 : smooth(TRICK.fresh * 0.4, TRICK.fresh, w.t - t); };
const mark = (w: World, id: string) => { let m = seen.get(w); if (!m) seen.set(w, (m = new Map())); m.set(id, w.t); };
interface Trick { /** 밤에도 하는지 */ night?: boolean; ok?(a: Actor, w: World): boolean; run(a: Actor, w: World): Script }
const trick = (id: string, d: Trick) => defineBehavior({
  id: 'trick-' + id, cool: TRICK.cool,
  weight: (a, w) => { const love = TRICK.love[id]?.[a.id] ?? 0; return !love || !a.around || a.asleep || (w.time === 'night' && !d.night) || (d.ok && !d.ok(a, w)) ? 0 : love * TRICK.often * fresh(w, id); },
  *run(a, w) { mark(w, id); try { yield* d.run(a, w); } finally { mark(w, id); } },
});
const others = (w: World, a: Actor, ok: (o: Actor) => boolean = () => true) => w.others(a).filter((o) => o.around && !o.asleep && !o.attending && o.brain.free(PRIO.social) && ok(o)).sort((p, q) => a.distance(p) - a.distance(q));
const sitUp = function* (a: Actor, sec = 0.45): Script { yield* a.pose('sit', { sec }); };

/** 크으으게 하품. 옆에 있던 판다에게 옮는다 */
trick('yawn', { night: true, *run(a, w) {
  yield* sitUp(a); yield* a.react('bigyawn'); const o = others(w, a, (q) => q.brain.free(PRIO.social) && a.distance(q) < 420 && q.panda.pose === 'sit')[0];
  if (o && Math.random() < TRICK.catching) { yield* a.wait(0.3); void o.brain.perform('yawned', (function* (): Script { o.lookAt(a.head.x, a.head.y, 0.8); yield* o.wait(0.6); yield* o.react('bigyawn'); })(), PRIO.social); a.lookAt(o.head.x, o.head.y, 3.4); yield* a.wait(3.4); a.express('happy', 1.4); yield* a.wait(1.2); }
} });
/** 귀 뒤 벅벅, 옆구리 긁적긁적 */
trick('itch', { night: true, *run(a) {
  yield* sitUp(a); a.express('curious', 0.8); yield* a.wait(0.5); const ear = a.temper.active > 0.5 || Math.random() < 0.4; a.express(ear ? 'bliss' : 'soothed', 3.4); yield* a.pose(ear ? 'idle-itch' : 'idle-belly', { sec: 0.4 }); yield* a.wait(rand(1.8, 2.8)); yield* sitUp(a); a.panda.perk(); a.express('cheery', 1.6); yield* a.wait(1);
} });
const startleNear = (w: World, a: Actor) => { for (const o of others(w, a, (q) => a.distance(q) < 380)) { o.lookAt(a.head.x, a.head.y, 2.4); if (o.panda.pose !== 'sit') continue; if (o.id === 'mom') o.panda.react('startle'); else if (o.id === 'gom') o.panda.react('wonder'); else { o.panda.perk(); o.express('surprised', 0.9); } } };
const achoo = function* (a: Actor, w: World): Script { a.panda.react('sneeze'); yield* a.wait(0.42 + SNEEZE_AT); const h = a.head; w.fx.burst('spark', h.x, h.y + h.r * 0.5, { n: 5, k: 0.5, spread: h.r * 1.4, rise: 24, life: 0.8, stagger: 0.01 }); yield* a.wait(0.35); startleNear(w, a); yield* a.until(() => !a.panda.reacting, 5); };
/** 재채기하고 제가 놀라기 */
trick('sneeze', { night: true, *run(a, w) { yield* sitUp(a); yield* achoo(a, w); yield* a.wait(0.6); } });
/** 나비가 코끝에 앉는다. 숨을 참고 보다가… 에취 */
trick('butterfly', { ok: (a, w) => w.time === 'day' && w.camera.sees(a.x, 60), *run(a, w) {
  yield* sitUp(a); const c = w.camera, side = Math.random() < 0.5 ? -1 : 1, b = new Butterfly(a.x + side * (c.viewW / 2 + 60), a.head.y - 160, 0.45 + a.age * 0.17), nose = () => { const h = a.head; return { x: h.x, y: h.y + h.r * 0.3 }; };
  w.entities.push(b);
  try {
    let t = 0; a.express('curious', 4); while (t < 6 && !b.fly(nose().x, nose().y - 6)) { t += yield; a.lookAt(b.x, b.y, 0.4); } a.panda.steady = true; a.express('surprised', 0.8); t = 0; while (t < 2.8) { t += yield; const n = nose(); b.sit(n.x, n.y - 5); a.panda.lookAt(0, 0.9, 0.3); if (t > 0.8) a.express('sniff', 0.4); }
    a.panda.steady = false; if (Math.random() < 0.6) { let gone = false; a.panda.react('sneeze'); t = 0; while (t < 0.42 + SNEEZE_AT) { t += yield; const n = nose(); if (!gone && t > SNEEZE_AT * 0.8) { gone = true; b.leave(); } else if (!gone) b.sit(n.x, n.y - 5); } startleNear(w, a); yield* a.until(() => !a.panda.reacting, 5); }
    else { b.leave(); a.express('happy', 2.6); t = 0; while (t < 1.8) { t += yield; a.lookAt(b.x, b.y, 0.4); } yield* a.pose('wave', { sec: 0.35 }); yield* a.wait(1.3); yield* sitUp(a); }
  } finally { a.panda.steady = false; if (!b.gone) b.leave(); }
} });
/** 뒤돌아서 엉덩이 씰룩씰룩. 하다 말고 돌아보며 씨익 */
trick('shimmy', { *run(a) {
  yield* sitUp(a); yield* a.pose('back', { sec: 0.5 }); yield* a.wait(0.3); yield* a.react('shimmy'); if (Math.random() < 0.5) yield* a.react('shimmy'); yield* sitUp(a, 0.4); a.panda.lookAt(0, 0.1, 2); a.express('happy', 2.4); if (Math.random() < 0.6) a.say('note', 2); yield* a.react('giggle');
} });
/** 앉은 채 꾸벅꾸벅 졸다가 옆으로 스르르 */
trick('doze', { night: true, ok: (_a, w) => w.t > 25, *run(a, w) {
  yield* a.makeRoom(170); yield* sitUp(a); a.express('sleepy', 2); yield* a.wait(1.4); yield* a.pose('idle-doze', { sec: 0.7 }); yield* a.wait(rand(6, 9.5)); if (a.x < 260) a.dir = 1; else if (a.x > GROUND.x1 - 200) a.dir = -1;
  yield* a.pose('sit', { sec: 0.3 }); a.panda.react('tip'); yield* a.wait(0.44 + TIP_AT); a.say('zzz', 3); yield* a.pose('sleep', { sec: 0.8 }); yield* a.wait(w.time === 'night' ? rand(30, 60) : rand(6, 11));
  a.panda.perk(); a.express('surprised', 1); yield* a.pose('sit', { sec: 0.6 }); for (const x of [-1, 1]) { a.panda.lookAt(x * 0.7, 0, 0.7); yield* a.wait(0.6); } a.express('shy', 2); yield* a.react('scratch');
} });
/** 뒤로 벌러덩 넘어가서 하늘만 멍하니 */
trick('flop', { *run(a) {
  yield* a.makeRoom(150); yield* sitUp(a); a.lookAt(a.x, a.y - 700, 1.6); a.express('curious', 1.3); yield* a.wait(1); a.panda.react('fallback'); yield* a.wait(0.44 + FALL_AT); a.panda.to('idle-flop', { sec: 0.3 }); yield* a.wait(1.2); a.express('blank', 4.5); yield* a.wait(rand(2.6, 4.2)); if (Math.random() < 0.5) a.say(pick(['question', 'bamboo', 'note']), 2.4); yield* a.wait(rand(1, 2.4)); a.express('happy', 2.4); a.panda.S.wig.d += 8; yield* a.wait(1.3); yield* a.pose('sit', { sec: 0.55 }); a.panda.pat(1); yield* a.wait(0.8);
} });
/** 데굴 구르다가 누운 채 멈춰서 멍… 내가 왜 여기 있지 */
trick('daze', { ok: (a) => a.canWalk && game.can(a.id, 'roll'), *run(a) {
  yield* a.makeRoom(); const d = a.x < 300 ? 1 : a.x > 900 ? -1 : a.dir; yield* a.pose('walk', { dir: d, sec: 0.4 }); a.panda.react('tumble'); let t = 0; while (t < 1.45) { const dt = yield; t += dt; if (t > 0.6) a.x += d * 105 * dt; }
  a.panda.stopReaction(); yield* a.pose('roll', { dir: d, sec: 0.4 }); a.express('blank', 4.6); yield* a.wait(2.6); a.say('question', 2.2); yield* a.wait(2.1); a.express('happy', 3); yield* a.wait(1.6); yield* sitUp(a, 0.7); yield* a.react('dizzy');
} });
/** 제 꼬리 쫓아 빙글빙글 → 어질어질 */
trick('spin', { ok: (a) => a.canWalk, *run(a) {
  yield* sitUp(a); yield* a.pose('back', { sec: 0.4 }); a.panda.S.wig.d += 14; yield* a.wait(0.6); yield* sitUp(a, 0.35); a.express('surprised', 0.8); yield* a.wait(0.5); a.express('happy', 5); let d = a.dir;
  for (let i = 0, n = 5 + ((Math.random() * 3) | 0); i < n; i++) { d = d < 0 ? 1 : -1; a.dir = d; a.panda.to('walk', { dir: d, sec: 0.2 }); let t = 0; while (t < 0.34) { const dt = yield; t += dt; a.panda.walked(210 * dt); a.x += d * 60 * dt; } }
  yield* sitUp(a, 0.3); yield* a.react('dizzy'); a.express('happy', 1.6); yield* a.wait(0.8);
} });
/** 세수. 엄마가 하면 꼼꼼하게 두 번 */
trick('wash', { *run(a) { yield* sitUp(a); a.express('soothed', 5); for (let i = 0, n = a.id === 'mom' ? 2 : 1; i < n; i++) { yield* a.pose('idle-rub', { sec: 0.35 }); yield* a.wait(rand(1.5, 2.2)); yield* a.pose('sit', { sec: 0.35 }); yield* a.wait(0.4); } a.express('cheery', 2); a.panda.perk(); yield* a.wait(1.2); } });
/** 까꿍: 눈을 가렸다가 짠 */
trick('peek', { *run(a) {
  yield* sitUp(a); a.panda.lookAt(0, 0.1, 1); yield* a.wait(0.5); const n = 1 + ((Math.random() * 2) | 0);
  for (let i = 0; i < n; i++) { yield* a.pose('idle-peek', { sec: 0.35 }); yield* a.wait(rand(0.9, 1.6)); a.panda.lookAt(0, 0.05, 2); a.express(i === n - 1 ? 'happy' : 'surprised', 1.8); a.panda.perk(); yield* a.pose(a.temper.bold > 0.5 ? 'cheer' : 'reach', { sec: 0.22 }); yield* a.wait(0.9); } yield* sitUp(a); if (Math.random() < 0.5) a.hearts(1, 0.5); yield* a.wait(0.6);
} });
/** 두 발 번쩍 들고 까딱까딱 */
trick('toes', { *run(a) { yield* sitUp(a); a.lookAt(a.x, a.y + 200, 3); a.express('curious', 1); yield* a.wait(0.8); a.express('happy', 5); yield* a.pose('idle-toes', { sec: 0.4 }); yield* a.wait(rand(2.6, 4)); if (Math.random() < 0.35) { a.panda.react('fallback'); yield* a.wait(0.44 + FALL_AT); a.panda.to('idle-flop', { sec: 0.3 }); yield* a.wait(2.6); } yield* sitUp(a, 0.5); a.panda.pat(1); yield* a.wait(0.6); } });
/** 딸꾹질 */
trick('hiccup', { *run(a, w) { yield* sitUp(a); yield* a.react('hiccup'); const o = others(w, a, (q) => q.role !== 'kid' && a.distance(q) < 300)[0]; if (o) { o.lookAt(a.head.x, a.head.y, 2); o.express('tender', 2); } yield* a.wait(0.5); } });
/** 살금살금 노리다가 와락 덮치기 */
trick('pounce', { ok: (a, w) => a.canWalk && others(w, a, (o) => a.distance(o) > 130).length > 0, *run(a, w) {
  const o = others(w, a, (q) => a.distance(q) > 130)[0]; if (!o) return; yield* sitUp(a); a.lookAt(o.head.x, o.head.y, 4); a.express('sniff', 0.6); yield* a.pose('idle-ready', { sec: 0.4 }); a.express('cheery', 3); yield* a.wait(1.7);
  let end = false; void o.brain.perform('pounced', (function* (): Script { yield* o.pose('sit', { sec: 0.4 }); while (!end) yield; o.panda.react(o.id === 'gom' ? 'wonder' : o.id === 'mom' ? 'startle' : 'giggle'); o.lookAt(a.head.x, a.head.y, 3); yield* o.wait(2.4); o.hearts(1, 0.5); })(), PRIO.social);
  try { const s = beside(a, o); yield* a.goSit(s.x, s.y, { run: 1 }); end = true; yield* a.react(Math.random() < 0.5 ? 'cheer' : 'hop'); a.lookAt(o.head.x, o.head.y, 2); yield* a.wait(0.8); } finally { end = true; }
} });
/** 둘이 꼭 붙어 기대앉기 */
trick('lean', { night: true, ok: (a, w) => others(w, a, (o) => Math.abs(o.age - a.age) < 1.2).length > 0, *run(a, w) {
  const o = others(w, a, (q) => Math.abs(q.age - a.age) < 1.2)[0]; if (!o) return; let near = false, end = false;
  void o.brain.perform('leaned', (function* (): Script { yield* o.pose('sit', { sec: 0.4 }); while (!near && !end) { o.lookAt(a.head.x, a.head.y, 0.5); yield; } if (end) return; yield* o.wait(0.5); yield* o.pose('idle-lean', { dir: a.x < o.x ? -1 : 1, sec: 0.7 }); o.express('soothed', 4); while (!end) yield; yield* o.pose('sit', { sec: 0.5 }); })(), PRIO.social);
  try {
    const side = a.x < o.x ? -1 : 1, gap = (a.figure().bw + o.figure().bw) * 0.86; let x = o.x + side * gap; if (x < GROUND.x0 + 40 || x > GROUND.x1 - 40) x = o.x - side * gap; yield* a.goSit(x, o.y - 2); if (o.brain.doing !== 'leaned') return; near = true; yield* a.pose('idle-lean', { dir: a.x < o.x ? 1 : -1, sec: 0.7 }); a.express('soothed', 5); yield* a.wait(1.6); w.fx.burst('heart', (a.x + o.x) / 2, Math.min(a.headTop.y, o.headTop.y) - 6, { n: 2, k: 0.62, spread: 24 }); yield* a.wait(rand(3.5, 6)); a.express('happy', 2); o.express('happy', 2); yield* a.wait(1.2); end = true; yield* sitUp(a);
  } finally { end = true; }
} });
/** 아기가 아빠 배 위에 올라탄다. 아빠가 숨 쉴 때마다 둥실둥실 */
trick('bellyride', { ok: (a, w) => a.role === 'dad' && others(w, a, (o) => o.role === 'kid' && o.age < 2.2).length > 0, *run(a, w) {
  const o = others(w, a, (q) => q.role === 'kid' && q.age < 2.2)[0]; if (!o) return; const side = o.x < a.x ? -1 : 1; let ready = false, up = false, end = false, gone = false;
  if (w.camera.sees(a.x, 120)) yield* a.makeRoom(230); else { const s = w.freeSpot(a, { near: { x: w.camera.x, y: 650 }, radius: 120 }); yield* a.goSit(s.x, s.y); } yield* sitUp(a); a.lookAt(o.head.x, o.head.y, 2); a.express('cheery', 2); yield* a.pose('pat', { sec: 0.4 }); yield* a.wait(1.1); a.express('happy', 60);
  const kid = function* (): Script {
    o.lookAt(a.head.x, a.head.y, 2); yield* o.wait(0.5); yield* o.goSit(a.x + side * a.panda.belly().r * 1.5, a.y + 12, { run: 0.7 }); while (!ready && !end) yield; if (end) return;
    const x0 = o.x, y0 = o.y; o.panda.react('hop'); yield* o.wait(0.42); let t = 0; const belly = () => { const b = a.panda.belly(); return { x: a.x + b.x * a.k, y: a.y + 2, lift: -b.y * a.k - 6 }; };
    while (t < 0.6) { t += yield; const u = smooth(0, 0.6, t), b = belly(); o.x = x0 + (b.x - x0) * u; o.y = y0 + (b.y - y0) * u; o.lift = b.lift * u + Math.sin(u * Math.PI) * 60; o.sortY = a.y + 3; o.panda.grounded = false; }
    o.perch = () => (a.panda.showing === 'roll' && a.around ? belly() : null); o.panda.pat(1); a.panda.pat(1); a.panda.S.leg.d += 8; up = true; o.express('happy', 3); yield* o.wait(1); yield* o.pose('cheer', { sec: 0.3 }); o.hearts(2, 0.55); yield* o.wait(1.6); yield* o.pose('sit', { sec: 0.4 }); if (Math.random() < 0.5) { yield* o.wait(1.5); yield* o.pose('idle-toes', { sec: 0.4 }); yield* o.wait(2.5); } else { o.express('sleepy', 4); yield* o.pose('idle-doze', { sec: 0.6 }); yield* o.wait(4); } yield* o.pose('sit', { sec: 0.4 });
    o.perch = null; const px = o.x, l0 = o.lift; t = 0; while (t < 0.5) { t += yield; const u = t / 0.5; o.x = px + side * 60 * Math.min(1, u); o.y = a.y + 2 + 12 * Math.min(1, u); o.lift = Math.max(0, l0 * (1 - u * u) + Math.sin(u * Math.PI) * 26); } o.lift = 0; o.panda.pat(1.4); end = true; yield* o.react('giggle');
  };
  const job = o.brain.perform('ride', (function* (): Script { try { yield* kid(); } finally { o.climbDown(); end = true; } })(), PRIO.social); void job.then(() => { gone = true; });
  try { yield* a.pose('roll', { dir: side > 0 ? 1 : -1, sec: 0.8 }); ready = true; yield* a.until(() => up || gone || end, 9); if (up) { let t = 0; while (!end && !gone && t < 16) { t += yield; a.lookAt(o.head.x, o.head.y, 0.5); } } yield* a.wait(0.4); } finally { end = true; a.panda.clearExpress(); }
  yield* sitUp(a, 0.8); a.lookAt(o.head.x, o.head.y, 2); a.express('happy', 2); yield* a.wait(1.2);
} });
