// baby.ts — 갓난아기와 엄마. 엄마는 거의 내내 아기들을 품에 안고 지낸다.
import { defineBehavior, type Script } from '../brain';
import { rand, type Actor } from '../../world/actor';
import { SPOTS } from '../../world/layout';
import type { World } from '../../world/world';

const babies = (w: World) => w.actors.filter((o) => o.newborn);
/** 아기들을 안고 sec초 동안 지내기. 끝나면 포대기에 내려놓는다 */
export function* cradle(a: Actor, w: World, sec: number): Script {
  const list = babies(w).filter((b) => !b.carrier); if (!list.length) return;
  try {
    for (const b of list) { b.carrier = a; b.bubble = null; } a.panda.babies = list.map((b) => b.panda); yield* a.pose('cradle', { sec: 0.7 }); let t = 0, next = rand(3, 6);
    while (t < sec) { t += yield; if (t > next) { next = t + rand(4, 8); if (Math.random() < 0.5) a.hearts(1, 0.5); else { let u = 0; while (u < 1.6) { u += yield; a.panda.stroke(0.1, 0.9 + Math.sin(u * 8) * 0.4); } t += 1.6; } } }
    yield* a.pose('sit', { sec: 0.7 });
  } finally { for (const b of list) { b.carrier = null; } a.panda.babies = []; }
}
defineBehavior({ id: 'nurse', cool: 0.12, weight: (a, w) => (a.role === 'mom' && a.around && babies(w).length ? 12 : 0), *run(a, w) { yield* a.walkTo(SPOTS.nest.x + 4, SPOTS.nest.y - 12); yield* a.pose('sit', { sec: 0.5 }); a.lookAt(SPOTS.nest.x, SPOTS.nest.y, 2); a.express('tender', 1.5); yield* a.wait(0.8); yield* cradle(a, w, rand(24, 45)); a.express('happy', 2); yield* a.wait(rand(1, 3)); } });
/** 포대기 위의 아기들은 꼬물꼬물 */
defineBehavior({ id: 'squirm', cool: 0.1, weight: (a) => (a.newborn && !a.carrier ? 1 : 0), *run(a) { yield* a.wait(rand(2, 6)); a.panda.react('squeak'); yield* a.wait(1.5); } });
/** 가족들이 아기를 보러 온다 */
defineBehavior({ id: 'visitbaby', cool: 1.2, weight: (a, w) => (a.around && a.role !== 'mom' && babies(w).length ? 0.55 : 0), *run(a, w) {
  const side = a.x < SPOTS.nest.x ? -1 : 1; yield* a.walkTo(SPOTS.nest.x + side * (130 + a.width * 0.35), SPOTS.nest.y + (a.role === 'kid' ? 34 : 10)); yield* a.pose('sit'); a.lookAt(SPOTS.nest.x, SPOTS.nest.y - 60, 4); a.express('curious', 2.2); yield* a.wait(2.2); a.express('tender', 2.4); a.hearts(2, 0.5); const b = babies(w)[0]; if (b && !b.carrier) b.panda.react('squeak'); yield* a.wait(rand(2, 5));
} });
