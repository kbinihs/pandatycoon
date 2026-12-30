// idle.ts — 혼자 지내는 모습들
import { defineBehavior } from '../brain';
import { pick, rand } from '../../world/actor';
import { SPOTS } from '../../world/layout';
import { game } from '../../game/game';
import { SPACE } from '../../game/tuning';

/** 앉아 쉬기: 두리번거리고, 가끔 몸짓 하나 */
defineBehavior({ id: 'rest', cool: 0.25, weight: (a) => (a.around ? 0.5 + (1 - a.temper.active) * 0.4 : 0), *run(a) {
  yield* a.pose('sit'); yield* a.wait(rand(2, 5));
  if (Math.random() < 0.7) { const g = pick(a.role === 'dad' ? ['pat', 'scratch', 'stretch', 'pat'] : a.id === 'gom' ? ['scratch', 'giggle'] : ['scratch', 'stretch', 'giggle', 'wave']); if (g === 'pat' || g === 'giggle') a.express('happy', 2); yield* a.pose(g, { sec: 0.4 }); yield* a.wait(rand(1.2, 2)); yield* a.pose('sit', { sec: 0.4 }); }
  yield* a.wait(rand(2, 5));
} });
/** 궁금한 것 구경: 나비, 하늘, 다른 판다 */
defineBehavior({ id: 'look', cool: 0.5, weight: (a) => (a.around ? 0.35 + (1 - a.temper.bold) * 0.3 : 0), *run(a, w) {
  yield* a.pose('sit'); const o = pick(w.others(a)); for (let i = 0; i < 3; i++) { if (o && Math.random() < 0.5) a.lookAt(o.head.x, o.head.y, 2.2); else a.lookAt(a.x + rand(-300, 300), rand(200, 560), 2.2); if (i === 1) { a.express('curious', 2.4); if (Math.random() < 0.3) a.say('question', 2); } yield* a.wait(rand(1.4, 2.4)); }
} });
/** 어슬렁어슬렁 자리 옮기기 */
defineBehavior({ id: 'stroll', cool: 0.35, weight: (a) => (a.around ? (a.canWalk ? 0.45 + a.temper.active * 0.45 : 0.3) : 0), *run(a, w) {
  const s = w.freeSpot(a); yield* a.goSit(s.x, s.y); yield* a.wait(rand(1, 3));
} });
/** 서로 얼굴을 가리고 있으면 슬쩍 비켜 앉는다 */
defineBehavior({ id: 'makeway', cool: 0.12, weight: (a, w) => { if (!a.around || a.asleep || a.goal) return 0; const c = w.crowded(a); return c > SPACE.shy ? 5 * c : 0; }, *run(a, w) {
  const s = w.freeSpot(a, { near: a, radius: 240 }); if (a.panda.pose !== 'sit') yield* a.pose('sit', { sec: 0.5 }); yield* a.goSit(s.x, s.y); yield* a.wait(rand(0.6, 1.6));
} });
/** 낮잠. 밤에는 모두 잘 잔다 */
defineBehavior({ id: 'nap', cool: 2, weight: (a, w) => (a.around ? (w.t < 75 && w.time === 'day' ? 0 : w.time === 'night' ? 1.6 : w.time === 'dusk' ? 0.6 : 0.14 + (1 - a.temper.active) * 0.22) : 0), *run(a, w) {
  yield* a.makeRoom(170); yield* a.pose('sit'); a.express('yawn', 1.5); yield* a.pose('stretch', { sec: 0.5 }); yield* a.wait(1.1); a.express('sleepy', 2.4); yield* a.pose('sit', { sec: 0.5 }); yield* a.wait(1.6);
  yield* a.pose('sleep', { sec: 1.1 }); a.say('zzz', 3); yield* a.wait(w.time === 'night' ? rand(40, 80) : rand(11, 22));
  a.express('sleepy', 1.6); yield* a.pose('sit', { sec: 1 }); yield* a.wait(1); yield* a.pose('stretch', { sec: 0.5 }); yield* a.wait(1.2); yield* a.pose('sit', { sec: 0.5 }); a.express('cheery', 1.6); yield* a.wait(1);
} });
/** 발라당 누워 뒹굴뒹굴. 신이 나면 데굴데굴 */
defineBehavior({ id: 'roll', cool: 0.8, weight: (a) => (a.around && game.can(a.id, 'roll') ? 0.2 + a.temper.active * 0.4 : 0), *run(a) {
  yield* a.makeRoom(); yield* a.pose('sit'); a.express('happy', 3); yield* a.pose('roll', { sec: 0.8 }); yield* a.wait(rand(3, 6)); a.express('happy', 2.5); if (Math.random() < 0.5) a.say('note', 2); yield* a.wait(rand(1.5, 3)); yield* a.pose('sit', { sec: 0.8 }); a.panda.pat(1); yield* a.wait(rand(0.8, 2));
} });
/** 데굴데굴 굴러가기: 한 바퀴 구르며 옆으로 옮겨 간다 */
defineBehavior({ id: 'tumble', weight: (a, w) => (a.around && a.canWalk && game.can(a.id, 'roll') && a.age < 2.6 && w.time !== 'night' ? 0.1 + a.temper.active * 0.45 : 0), *run(a) {
  const d = a.x < 260 ? 1 : a.x > 940 ? -1 : a.dir; yield* a.pose('walk', { dir: d, sec: 0.4 }); a.express('cheery', 1); yield* a.wait(0.4);
  for (let i = 0, n = 1 + (Math.random() < a.temper.bold * 0.6 ? 1 : 0); i < n; i++) { a.panda.react('tumble'); let t = 0; while (a.panda.reacting) { const dt = yield; t += dt; if (t > 0.6 && t < 1.6) a.x += d * 118 * dt * (a.age < 1.5 ? 0.8 : 1.1); } }
  yield* a.pose('sit', { sec: 0.4 }); if (Math.random() < 0.5) { a.express('surprised', 0.7); yield* a.wait(0.6); } a.express('happy', 2); yield* a.pose('cheer', { sec: 0.35 }); yield* a.wait(1.1); yield* a.pose('sit', { sec: 0.4 }); yield* a.wait(1);
} });
/** 대나무 우물우물. 판돌은 누워서 배 위에 올려놓고 먹는다 */
defineBehavior({ id: 'munch', cool: 0.9, weight: (a) => (a.around && game.can(a.id, 'bamboo') ? 0.15 + a.temper.hungry * 0.5 : 0), *run(a, w) {
  if (a.canWalk && Math.random() < 0.6) { const s = w.freeSpot(a, { near: SPOTS.dining, radius: 170 }); yield* a.walkTo(s.x, Math.max(s.y, SPOTS.dining.y + 22)); }
  if (a.role === 'dad') yield* a.makeRoom(); a.panda.held = null; yield* a.pose(a.role === 'dad' ? 'lounge' : 'eat', { sec: 0.7 }); yield* a.wait(rand(9, 17)); yield* a.pose('sit', { sec: 0.6 }); a.express('happy', 1.8); if (a.role === 'dad' || Math.random() < 0.3) { yield* a.pose('pat', { sec: 0.4 }); yield* a.wait(1.6); yield* a.pose('sit', { sec: 0.4 }); }
} });
/** 멍하니 등 돌리고 앉아 숲 보기(V·U 등무늬가 보인다) */
defineBehavior({ id: 'gazeaway', cool: 2, weight: (a) => (a.around ? 0.1 + (1 - a.temper.social) * 0.2 : 0), *run(a) { yield* a.pose('sit'); yield* a.pose('back', { sec: 0.7 }); yield* a.wait(rand(5, 9)); yield* a.pose('sit', { sec: 0.7 }); a.express('curious', 1.4); yield* a.wait(1.5); } });
/** 아이에게 다가와 관심 끌기: 앞으로 와서 손 흔들기 */
defineBehavior({ id: 'attention', cool: 0.9, weight: (a, w) => (a.around && a.canWalk && w.time !== 'night' ? a.temper.social ** 2 * 0.75 : 0), *run(a, w) {
  const s = w.freeSpot(a, { near: w.frontSpot(), radius: 90 }); yield* a.goSit(s.x, Math.max(700, s.y), { run: a.temper.active * 0.6 }); a.express('cheery', 3); a.panda.lookAt(0, 0.1, 3);
  yield* a.pose(a.temper.active > 0.6 && Math.random() < 0.5 ? 'cheer' : 'wave', { sec: 0.35 }); a.say(pick(['heart', 'ball', 'heart']), 2.4); yield* a.wait(1.7); yield* a.pose('sit', { sec: 0.4 }); yield* a.wait(rand(2.5, 5));
} });
