// bed.ts — 잠자리에 들기. 저마다 다르게 졸다가 정해진 자리에서 옹기종기 잔다.
import { bus, defineBehavior, SPOTS, type Actor, type PandaId, type Script, type World } from '../../kit';
import { cradle } from '../../behavior/library/baby';

interface Bed { x: number; y: number; dir: -1 | 1 }
/** 엄마 아빠가 머리를 맞대고, 아이들은 그 앞에 */
const BEDS: Record<PandaId, Bed> = { mom: { x: 656, y: 662, dir: 1 }, dad: { x: 902, y: 622, dir: -1 }, first: { x: 738, y: 774, dir: 1 }, gom: { x: 604, y: 744, dir: 1 }, hu: { x: 926, y: 738, dir: -1 } };
/** 엄마가 갓난아기를 안고 자는 동안은 그 옆에 */
const NEST: Partial<Record<PandaId, Bed>> = { dad: { x: 596, y: 640, dir: 1 }, first: { x: 676, y: 744, dir: 1 } };
export const BED_CENTER = 766;
const nursing = (w: World) => w.actors.some((a) => a.newborn);
const nurse = (a: Actor, w: World) => a.role === 'mom' && nursing(w);
const bedOf = (a: Actor, w: World): Bed => (nursing(w) && NEST[a.id]) || BEDS[a.id];
/** 자는 것으로 칠 수 있는지(안긴 아기와 안고 자는 엄마 포함) */
export const settled = (a: Actor) => a.newborn || !!a.carrier || a.asleep || a.panda.pose === 'cradle';
/** 하품과 잠자리 순서: 신중이가 먼저, 더 놀고 싶은 첫째가 마지막 */
export const BED_ORDER: PandaId[] = ['gom', 'mom', 'dad', 'hu', 'first'];

function* slumber(a: Actor, w: World): Script { while (w.time !== 'day') { if (a.panda.expr !== 'asleep' && !a.asleep && a.panda.pose !== 'cradle') return; yield; } }
function* yawn(a: Actor): Script { a.express('yawn', 1.6); bus.emit('sfx', { name: 'yawn', panda: a.id }); yield* a.pose('stretch', { sec: 0.5 }); yield* a.wait(1.1); yield* a.pose('sit', { sec: 0.5 }); a.express('sleepy', 60); }
export function* toBed(a: Actor, w: World): Script {
  a.panda.held = null; yield* a.pose('sit', { sec: 0.6 });
  if (nurse(a, w)) { yield* a.walkTo(SPOTS.nest.x + 4, SPOTS.nest.y - 12); yield* a.pose('sit'); yield* yawn(a); while (w.time !== 'day') yield* cradle(a, w, 600); return; }
  if (a.id === 'first' && w.time === 'dusk') { // 더 놀고 싶어서 버틴다: 꾸벅꾸벅… 화들짝… 결국 하품
    a.express('sleepy', 3.4); yield* a.wait(3.2); a.panda.perk(); a.express('surprised', 0.9); yield* a.wait(0.8); a.say('ball', 2); a.express('cheery', 1.6); yield* a.pose('cheer', { sec: 0.35 }); yield* a.wait(1.2); yield* a.pose('sit', { sec: 0.5 });
  }
  yield* yawn(a); const b = bedOf(a, w), far = Math.hypot(b.x - a.x, b.y - a.y); if (a.canWalk || far < 170) yield* a.walkTo(b.x, b.y);
  yield* a.pose('sit', { sec: 0.6 }); a.express('sleepy', 4); yield* a.wait(a.id === 'dad' ? 0.6 : 1.3); yield* a.pose('sleep', { dir: b.dir, sec: 1.2 }); a.say('zzz', 3.4); bus.emit('sfx', { name: 'sleep', panda: a.id }); yield* slumber(a, w);
}
/** 밤에 다시 열었을 때: 이미 자고 있던 모습 그대로 */
export function* tucked(a: Actor, w: World): Script {
  if (nurse(a, w)) { a.x = SPOTS.nest.x + 4; a.y = SPOTS.nest.y - 12; while (w.time !== 'day') yield* cradle(a, w, 600); return; }
  const b = bedOf(a, w); a.x = b.x; a.y = b.y; a.dir = b.dir; a.express('asleep', 8); a.panda.to('sleep', { dir: b.dir, sec: 0.12 }); yield* a.until(() => a.asleep, 8); a.say('zzz', 3.4); yield* slumber(a, w);
}
/** 깨워서 놀다가도 조금 지나면 다시 자러 간다 */
defineBehavior({ id: 'bedtime', cool: 0.4, weight: (a, w) => ((a.around && w.time === 'night') || (nurse(a, w) && w.time !== 'day' && !a.hidden) ? 30 : 0), run: (a, w) => toBed(a, w) });
