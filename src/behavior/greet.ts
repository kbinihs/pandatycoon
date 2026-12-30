// greet.ts — 앱을 열면 저마다 지내던 판다들이 알아보고 다가와 반긴다.
import { bus } from '../game/events';
import { rand, type Actor } from '../world/actor';
import { SPOTS } from '../world/layout';
import type { World } from '../world/world';
import { PRIO, type Script } from './brain';
import { cradle } from './library/baby';

/** 열었을 때 저마다 하고 있던 일 */
function scatter(w: World) {
  const home: Partial<Record<string, [number, number, string]>> = { mom: [430, 640, 'eat'], dad: [905, 650, 'lounge'], first: [560, 668, 'sit'], gom: [780, 640, 'sit'], hu: [1000, 720, 'roll'] }, tight = w.camera.pannable;
  for (const a of w.actors) { if (a.newborn) continue; const [x, y, pose] = home[a.id] ?? [640, 700, 'sit']; a.x = tight ? SPOTS.gather.x + (x - SPOTS.gather.x) * 0.62 : x; a.y = y; a.dir = a.x < SPOTS.gather.x ? 1 : -1; a.panda.to(pose, { dir: a.dir, sec: 0.12 }); }
}
export function greet(w: World): Promise<void> {
  const nursing = w.actors.some((a) => a.newborn), at = nursing ? SPOTS.nest.x - 60 : SPOTS.gather.x; w.camera.panTo(at, true); scatter(w); const s = Math.min(1.25, Math.max(0.74, w.camera.viewW / 2 / 250));
  const place: Record<string, [number, number]> = { mom: [-112, 648], dad: [118, 644], first: [4, 752], gom: [-150, 742], hu: [140, 756] };
  const arrive = (a: Actor, i: number) => function* (): Script {
    const [dx, y] = place[a.id] ?? [0, 740], shy = a.temper.bold < 0.2, tx = SPOTS.gather.x + dx * s;
    yield* a.wait(0.5 + i * 0.28 + rand(0, 0.25)); a.panda.perk(); a.panda.lookAt(0, 0.1, 3); a.express('surprised', 0.9); a.say('surprise', 1); yield* a.wait(0.75); a.express('happy', 1.2);
    if (nursing && a.role === 'mom') { a.x = SPOTS.nest.x + 4; a.y = SPOTS.nest.y - 12; a.hush(); a.say('heart', 2.5); yield* cradle(a, w, 30); return; }
    if (a.panda.pose !== 'sit') { yield* a.pose('sit', { sec: 0.5 }); a.express('cheery', 2); }
    if (shy) { a.lookAt(at, 760, 2); yield* a.wait(1.6); } // 신중이는 멀리서 먼저 살핀다
    yield* a.walkTo(tx, y, { run: shy ? 0.1 : 0.35 + a.temper.active * 0.6 }); yield* a.pose('sit', { sec: 0.42 }); a.panda.lookAt(0, 0.12, 4); a.express(shy ? 'shy' : 'happy', 2.4); a.hearts(a.temper.social > 0.7 ? 3 : 2);
    if (a.id === 'first') { yield* a.react('hop'); yield* a.pose('cheer', { sec: 0.3 }); a.say('heart', 2.4); yield* a.wait(1.4); } else if (a.temper.bold > 0.9) yield* a.react('wiggle'); else if (!shy) { yield* a.pose('wave', { sec: 0.4 }); yield* a.wait(1.6); }
    yield* a.pose('sit', { sec: 0.4 }); a.express('cheery', 2); yield* a.wait(rand(1.5, 5));
  };
  const order = w.actors.filter((a) => !a.newborn).sort((p, q) => q.temper.social + q.temper.bold - p.temper.social - p.temper.bold);
  return Promise.all(order.map((a, i) => a.brain.perform('greet', arrive(a, i), PRIO.social))).then(() => { bus.emit('greeted', {}); });
}
