// greet.ts — 앱을 열면 저마다 지내던 판다들이 알아보고 다가와 반긴다.
import { bus } from '../game/events';
import { rand, type Actor } from '../world/actor';
import { SPOTS } from '../world/layout';
import { arrange } from '../world/spacing';
import { rng } from '../panda/paint';
import { game } from '../game/game';
import type { World } from '../world/world';
import { PRIO, type Script } from './brain';
import { cradle } from './library/baby';

/** 열었을 때 저마다 하고 있던 일 */
function scatter(w: World) {
  const home: Partial<Record<string, [number, number, string]>> = { mom: [430, 640, 'eat'], dad: [905, 650, 'lounge'], first: [560, 668, 'sit'], gom: [700, 606, 'sit'], hu: [1040, 738, 'roll'] }, nursing = w.actors.some((a) => a.newborn), tight = w.camera.pannable;
  if (nursing) Object.assign(home, { mom: [SPOTS.nest.x + 4, SPOTS.nest.y - 12, 'sit'], dad: [470, 650, 'lounge'], first: [620, 742, 'sit'] });
  for (const a of w.actors) { if (a.newborn) continue; const [x, y, pose] = home[a.id] ?? [640, 700, 'sit']; a.x = tight && !nursing ? SPOTS.gather.x + (x - SPOTS.gather.x) * 0.8 : x; a.y = y; a.dir = a.x < SPOTS.gather.x ? 1 : -1; a.panda.to(pose, { dir: a.dir, sec: 0.12 }); }
}
/** 모여 앉을 자리: 큰 판다는 뒷줄, 작은 판다는 도구 줄 바로 위 앞줄. 얼굴이 서로 가리지 않게 */
function lineup(w: World, nursing: boolean, cx: number) {
  const order = ['mom', 'gom', 'first', 'hu', 'dad'], up = w.actors.filter((a) => !a.newborn && !(nursing && a.role === 'mom')).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)), mom = nursing ? w.actor('mom') : null, r = rng(game.day * 7 + 3);
  const body = new Map(up.map((a) => [a, { m: a.panda.parts.m, age: a.age, id: a.id, stay: a.canWalk ? undefined : { x: a.x, y: a.y } }])), spots = arrange([...body.values()], { cx, half: Math.min(w.camera.viewW / 2 - 4, 300), fixed: mom ? [mom.figure({ x: SPOTS.nest.x + 4, y: SPOTS.nest.y - 12 })] : [], rand: r });
  return new Map([...spots].map(([b, s]) => [b.id, s]));
}
export function greet(w: World): Promise<void> {
  const day = game.day, nursing = w.actors.some((a) => a.newborn), at = nursing ? SPOTS.nest.x - 105 : SPOTS.gather.x; w.camera.panTo(at, true); scatter(w);
  const place = lineup(w, nursing, at);
  const arrive = (a: Actor, i: number) => function* (): Script {
    const { x: tx, y } = place.get(a.id) ?? { x: at, y: 740 }, shy = a.temper.bold < 0.2;
    yield* a.wait(0.5 + i * 0.28 + rand(0, 0.25)); a.panda.perk(); a.panda.lookAt(0, 0.1, 3); a.express('surprised', 0.9); a.say('surprise', 1); yield* a.wait(0.75); a.express('happy', 1.2);
    if (nursing && a.role === 'mom') { a.hush(); a.say('heart', 2.5); yield* cradle(a, w, 30); return; }
    if (a.panda.pose !== 'sit') { yield* a.pose('sit', { sec: 0.5 }); a.express('cheery', 2); }
    if (shy) { a.lookAt(at, 760, 2); yield* a.wait(1.6); } // 신중이는 멀리서 먼저 살핀다
    yield* a.goSit(tx, y, { run: shy ? 0.1 : 0.35 + a.temper.active * 0.6 }); a.panda.lookAt(0, 0.12, 4); a.express(shy ? 'shy' : 'happy', 2.4); a.hearts(a.temper.social > 0.7 ? 3 : 2);
    if (a.id === 'first') { yield* a.react('hop'); yield* a.pose('cheer', { sec: 0.3 }); a.say('heart', 2.4); yield* a.wait(1.4); } else if (a.temper.bold > 0.9) yield* a.react('wiggle'); else if (!shy) { yield* a.pose('wave', { sec: 0.4 }); yield* a.wait(1.6); }
    yield* a.pose('sit', { sec: 0.4 }); a.express('cheery', 2); yield* a.wait(rand(1.5, 5));
  };
  const order = w.actors.filter((a) => !a.newborn).sort((p, q) => q.temper.social + q.temper.bold - p.temper.social - p.temper.bold);
  return Promise.all(order.map((a, i) => a.brain.perform('greet', arrive(a, i), PRIO.social))).then(() => { bus.emit('greeted', { day }); });
}
