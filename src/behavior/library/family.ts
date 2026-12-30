// family.ts — 가족끼리 어울리기. 부르는 쪽이 상대에게 짝이 되는 대본을 건네준다.
import { defineBehavior, PRIO, type Script } from '../brain';
import { rand, type Actor } from '../../world/actor';
import type { World } from '../../world/world';
import { GROUND, type Spot } from '../../world/layout';
import { clash, seated } from '../../world/spacing';
import { game } from '../../game/game';

const kids = (w: World, a: Actor) => w.others(a).filter((o) => o.role === 'kid' && o.age < 2.5 && o.brain.free(PRIO.social) && !o.attending);
const grownups = (w: World, a: Actor) => w.others(a).filter((o) => o.role !== 'kid');
const nearest = (a: Actor, l: Actor[]) => l.sort((p, q) => a.distance(p) - a.distance(q))[0];
/** 상대 옆 자리. 큰 쪽이 살짝 뒤에 앉아야 둘 다 보인다 */
export const beside = (a: Actor, o: Actor): Spot => {
  const near = a.x < o.x ? -1 : 1, wide = seated({ m: a.panda.parts.m, age: a.age }, o).bw + o.figure().bw, rest = a.world.others(a).filter((q) => q !== o); let best = { x: o.x + near * wide * 0.8, y: o.y }, top = 1e9;
  for (const side of [near, -near]) for (const gap of [0.72, 0.84, 0.96]) for (const dy of a.age > o.age ? [-14, -26, 4] : [10, 22, -4]) {
    const s = { x: o.x + side * wide * gap, y: o.y + dy }; if (s.x < GROUND.x0 || s.x > GROUND.x1 || s.y < GROUND.y0 || s.y > GROUND.y1) continue; const f = a.figure(s); let c = gap * 60 + Math.abs(dy) * 0.4 + (side === near ? 0 : 35) + clash(f, o.figure()) * 400; for (const q of rest) c += clash(f, q.figure()) * 200; if (c < top) { top = c; best = s; }
  }
  return best;
};
/** 자는 아이는 깨우지 않고, 깨어 있으면 앉아서 상대를 본다 */
function* stay(o: Actor, a: Actor, done: () => boolean, mood: 'happy' | 'soothed' | 'cheery'): Script {
  if (!o.asleep) { yield* o.pose('sit', { sec: 0.5 }); while (!done()) { o.lookAt(a.head.x, a.head.y, 0.6); if (Math.random() < 0.012) o.express(mood, 1.6); yield; } } else while (!done()) yield;
}
/** 엄마(아빠)가 아이 곁으로 가서 챙긴다: 쓰담쓰담, 하트 */
defineBehavior({ id: 'care', cool: 0.7, weight: (a, w) => (a.around && a.role !== 'kid' && kids(w, a).length ? (a.role === 'mom' ? 0.95 : 0.25) : 0), *run(a, w) {
  const o = nearest(a, kids(w, a)); if (!o) return; let end = false; const nap = o.asleep; void o.brain.perform('cared', stay(o, a, () => end, 'soothed'), PRIO.social);
  try {
    const s = beside(a, o); yield* a.goSit(s.x, s.y); a.lookAt(o.head.x, o.head.y, 3); a.express(nap ? 'tender' : 'happy', 2.4); yield* a.wait(0.8);
    for (let i = 0; i < 3; i++) { const d = o.x > a.x ? 1 : -1; a.express('tender', 2); let t = 0; while (t < 1.7) { t += yield; const lick = Math.sin(t * 7); a.panda.stroke(d * 0.9, 0.5 + lick * 0.4); if (!nap) o.panda.stroke(-d * 0.35, -lick * 0.35); } if (!nap) o.express('soothed', 1.8); if (i === 1) { o.hearts(2, 0.5); if (Math.random() < 0.5) a.say('heart', 2); } yield* a.wait(rand(0.4, 0.9)); }
    a.express('happy', 2); if (!nap) { o.express('happy', 2.5); yield* a.wait(1.4); }
  } finally { end = true; }
} });
/** 아빠와 아이의 장난: 아빠가 벌러덩 눕고 아이가 폴짝폴짝, 같이 뒹군다 */
defineBehavior({ id: 'roughhouse', weight: (a, w) => (a.around && a.role === 'dad' && w.time !== 'night' && kids(w, a).some((o) => o.canWalk && !o.asleep) ? 0.7 : 0), *run(a, w) {
  const o = nearest(a, kids(w, a).filter((q) => q.canWalk && !q.asleep)); if (!o) return; let step = 0, end = false; const side = a.x < 330 ? 1 : a.x > 860 ? -1 : o.x < a.x ? -1 : 1;
  const kid = function* (): Script { yield* o.walkTo(a.x + side * (a.width * 0.72 + o.width * 0.55), a.y + 18, { run: 0.8 }); o.dir = side > 0 ? -1 : 1; yield* o.pose('sit', { sec: 0.4 }); step = 1; while (step < 2 && !end) yield; yield* o.react('hop'); step = 3; if (game.can(o.id, 'roll')) { o.express('happy', 4); yield* o.pose('roll', { sec: 0.6 }); yield* o.wait(3.2); yield* o.pose('sit', { sec: 0.6 }); } else { yield* o.pose('cheer', { sec: 0.3 }); yield* o.wait(1.8); yield* o.pose('sit'); } o.hearts(2, 0.5); while (!end) yield; };
  if (a.y > 750) yield* a.walkTo(a.x, 735); yield* a.pose('sit'); a.lookAt(o.head.x, o.head.y, 3); a.express('cheery', 3); a.say('ball', 2); yield* a.pose('wave', { sec: 0.4 }); yield* a.wait(0.8); const ok = o.brain.perform('playdad', kid(), PRIO.social); let gone = false; void ok.then(() => { gone = true; });
  try { yield* a.pose('sit', { sec: 0.4 }); yield* a.until(() => step >= 1 || gone, 14); if (gone) return; a.express('happy', 5); yield* a.pose('roll', { dir: side > 0 ? -1 : 1, sec: 0.8 }); step = 2; yield* a.until(() => step >= 3 || gone, 6); a.express('happy', 4); a.panda.react('flop'); yield* a.wait(3.6); yield* a.pose('sit', { sec: 0.8 }); a.lookAt(o.head.x, o.head.y, 2); yield* a.react('giggle'); } finally { end = true; }
} });
/** 아이가 부모를 졸졸 따라다닌다 */
defineBehavior({ id: 'follow', cool: 0.6, weight: (a, w) => (a.around && a.role === 'kid' && a.age < 2 && a.canWalk && grownups(w, a).length ? 0.35 + a.temper.social * 0.35 : 0), *run(a, w) {
  const o = nearest(a, grownups(w, a)); if (!o) return; a.express('cheery', 2);
  for (let i = 0; i < 3; i++) { yield* a.walkTo(o.x, o.y, { run: 0.35, follow: () => { const s = o.panda.pose === 'walk' ? -o.dir : a.x < o.x ? -1 : 1; return { x: o.x + s * (o.width * 0.5 + a.width * 0.42), y: o.y + 14 }; } }); yield* a.pose('sit', { sec: 0.45 }); a.lookAt(o.head.x, o.head.y, 3); if (i === 0 && Math.random() < 0.6) a.hearts(1, 0.5); let t = 0; while (t < 5 && o.panda.pose !== 'walk') t += yield; if (o.panda.pose !== 'walk') break; }
  yield* a.wait(rand(1, 2.5));
} });
/** 부모 옆에 붙어서 자기 */
defineBehavior({ id: 'snuggle', cool: 1.6, weight: (a, w) => (a.around && a.role === 'kid' && w.others(a).some((o) => o.asleep) ? 0.9 : 0), *run(a, w) {
  const o = nearest(a, w.others(a).filter((q) => q.asleep)); if (!o) return; const s = beside(a, o); yield* a.goSit(s.x + (s.x > o.x ? 26 : -26), s.y + 6); a.express('sleepy', 2); yield* a.wait(1.4); yield* a.pose('sleep', { dir: s.x > o.x ? -1 : 1, sec: 1 }); a.say('zzz', 3); yield* a.wait(rand(10, 18)); a.express('sleepy', 1.2); yield* a.pose('sit', { sec: 0.9 }); yield* a.wait(1.2);
} });
/** 아이들끼리 콩콩 장난 */
defineBehavior({ id: 'kidplay', weight: (a, w) => (a.around && a.role === 'kid' && w.time !== 'night' && kids(w, a).some((o) => !o.asleep) ? 0.3 + a.temper.active * 0.4 : 0), *run(a, w) {
  const o = nearest(a, kids(w, a).filter((q) => !q.asleep)); if (!o) return; let end = false; void o.brain.perform('kidplayed', (function* (): Script { yield* o.pose('sit'); while (!end) { o.lookAt(a.head.x, a.head.y, 0.6); yield; } })(), PRIO.social);
  try { const s = beside(a, o); yield* a.goSit(s.x, s.y, { run: 0.5 }); a.lookAt(o.head.x, o.head.y, 3); yield* a.wait(0.4); for (let i = 0; i < 2; i++) { yield* a.react(i ? 'giggle' : 'hop'); o.lookAt(a.head.x, a.head.y, 2); yield* o.react(o.temper.bold < 0.3 && i === 0 ? 'wonder' : 'cheer'); } o.hearts(1, 0.5); a.hearts(1, 0.5); yield* a.wait(0.8); } finally { end = true; }
} });
