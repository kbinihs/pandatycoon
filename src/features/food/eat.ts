// eat.ts — 판다마다 다른 먹는 모습. 파니는 껍질을 벗겨서, 판돌은 누워 배 위에, 판디는 떨어뜨렸다 주워서, 누누는 맡아 보고, 누룽지는 덥석.
import { bus, EATING, rand, smooth, type Actor, type Script, type Taste, type World } from '../../kit';
import { CHEW, jawTurn } from '../../panda/poses/eat-morsel';
import { foodIcon, type Held } from './art';
import { Dropped } from './drop';

export const sfx = (name: string, a: Actor) => bus.emit('sfx', { name, panda: a.id });
type Key = 'bite' | 'chew' | 'v';
/** 값 하나를 부드럽게 옮긴다 */
export function* glide(m: Held, key: Key, to: number, sec: number): Script { const from = m[key]; let t = 0; while (t < sec) { t += yield; m[key] = from + (to - from) * smooth(0, sec, t); } m[key] = to; }
const mouth = (a: Actor) => { const h = a.head; return { x: h.x, y: h.y + h.r * 0.48 }; };
export const crumbs = (a: Actor, m: Held, n = 3) => { const q = mouth(a); a.world.fx.burst('crumb-' + m.food, q.x, q.y, { n, k: 0.42, spread: 36, rise: 46, gravity: 240, life: 0.7, stagger: 0.03 }); };
/** 손에 쥔 먹이를 마을에 그릴 때의 크기 */
export const heldSize = (a: Actor) => (0.72 + 0.34 * a.panda.parts.m.armS) * a.panda.scale * a.k;

export interface Meal { a: Actor; w: World; m: Held; taste: Taste; /** 한 입이라도 먹었는지 */ bitten: boolean; /** 첫 입을 먹었을 때(맛에 놀란다) */ savor(): void }
/** 매 순간 부른다. 판다의 입이 막 닫히려 할 때 한 번 true. 씹는 소리와 부스러기를 여기에 맞춘다 */
export function mouthShuts(a: Actor) {
  const turn = () => Math.floor(jawTurn(a.panda.t + EATING.lead, CHEW[a.panda.showing] ?? CHEW['eat-one']) + 0.25); let was = turn(), since = 0;
  return (dt: number) => { const n = turn(), shut = n > was && (since += dt) >= EATING.gap; if (n <= was) since += dt; was = n; if (shut) since = 0; return shut; };
}
/** 젖병 빨기: 쪽 쪽 꿀꺽. 소리가 날 때마다 몸이 같이 움찔한다 */
function suckles(a: Actor) { let left = 0.42, n = 0; return (dt: number) => { if ((left -= dt) > 0) return; left = rand(0.4, 0.5); const down = ++n % 3 === 0; sfx(down ? 'swallow-milk' : 'chew-milk', a); a.panda.S.jelly.d += down ? 0.35 : 0.14; }; }
/** 입으로 가져가 한 입, 그리고 우물우물. last면 꿀꺽 삼킨다 */
function* mouthful(q: Meal, { up = 0.4, chew = 1.2, stay = 0.35, last = false }: { up?: number; chew?: number; /** 씹는 동안 손을 내리는 높이 */ stay?: number; last?: boolean } = {}): Script {
  const { a, m } = q, milk = m.food === 'milk'; yield* glide(m, 'bite', 1, up); yield* a.wait(milk ? 0.5 : 0.12); m.level++; sfx('bite-' + m.food, a); if (!milk) crumbs(a, m); a.panda.S.jelly.d += 0.35;
  const first = !q.bitten; q.bitten = true; if (first) q.savor(); m.chew = milk ? 0 : 1; let t = 0; const b0 = m.bite, shuts = mouthShuts(a), suck = suckles(a);
  while (t < chew) { const dt = yield; t += dt; m.bite = b0 + (stay - b0) * smooth(0.1, 0.5, t); if (milk) suck(dt); else if (shuts(dt)) sfx('chew-' + m.food, a); } m.chew = 0;
  if (last) { yield* a.wait(0.18); sfx('swallow-' + m.food, a); a.panda.S.jelly.d += 0.4; }
}
const feet = (a: Actor, k = 1) => { a.panda.S.leg.d += rand(-9, 9) * k; a.panda.S.wig.d += rand(-12, 12) * k; };

/** 파니: 앉아서 껍질을 한 가닥씩 벗기고, 한 손으로 얌전히 */
function* neat(q: Meal): Script {
  const { a, m, w } = q; if (m.food !== 'milk') {
    const skin = m.food === 'bamboo' || m.food === 'shoot', n = skin ? 3 : 2; m.v = 0; yield* a.pose('eat-peel', { sec: 0.45 }); a.express('composed', 6);
    for (let i = 0; i < n; i++) { sfx('brush', a); yield* glide(m, 'v', 1, 0.42); if (skin) { const h = a.head; w.fx.burst('husk', h.x + a.k * 30, h.y + h.r * 1.5, { n: 2, k: 0.62, spread: 50, rise: 60, gravity: 190, life: 1.1, stagger: 0.05 }); } a.panda.S.tilt.t = i % 2 ? 5 : -5; yield* glide(m, 'v', 0, 0.3); }
    a.express('happy', 0.9); yield* a.wait(0.35); }
  m.bite = 0.1; yield* a.pose('eat-one', { sec: 0.45 }); a.express('calm', 8); for (let i = 0; i < 3; i++) { yield* mouthful(q, { up: 0.5, chew: 1.35, stay: 0.25, last: i === 2 }); if (i === 1) a.express('tender', 1.2); }
  m.level = 4; yield* a.pose('giggle', { sec: 0.35 }); a.express('happy', 1.6); yield* a.wait(0.8);
}
/** 판돌: 벌러덩 누워 배 위에 통. 한 입 먹고 다시 배 위에 올려 둔다 */
function* lazy(q: Meal): Script {
  const { a, m } = q; if (!a.panda.can('eat-belly')) return yield* neat(q); a.express('happy', 1.6); m.bite = 0; m.v = 1; yield* a.pose('eat-belly', { dir: a.dir, sec: 0.75 }); sfx('bounce', a);
  for (const h of [0.55, 0.25]) { m.v = 0; a.panda.S.jelly.d += 0.9; let t = 0; while (t < 0.42) { t += yield; m.v = Math.sin(Math.min(1, t / 0.42) * Math.PI) * h; } sfx('bounce', a); } m.v = 0; a.express('cheery', 1.4); yield* a.wait(0.5);
  for (let i = 0; i < 3; i++) { yield* mouthful(q, { up: 0.6, chew: 1.5, stay: i < 2 ? 0 : 0.8, last: i === 2 }); feet(a, 0.5); if (i === 0) yield* a.wait(0.3); }
  m.level = 4; a.express('bliss', 2.4); a.panda.react('flop'); yield* a.wait(2.2); yield* a.pose('sit', { sec: 0.7 }); yield* a.pose('pat', { sec: 0.35 }); a.express('happy', 1.4); yield* a.wait(1.2);
}
/** 판디: 신나서 받다가 앗, 떨어뜨리고 주워서 두 손으로 */
export function* fumble(q: Meal, d: -1 | 1): Script {
  const { a, m, w } = q, s = heldSize(a), h = a.head, lost = new Dropped(m.food, a.x + d * a.width * 0.2, a.y + 6, m.level, s, { z: a.y - h.y - h.r * 0.6, vx: d * 78, vy: 140 }); lost.taken = true; const gone = m.level; m.level = 4; m.v = d;
  try {
    w.entities.push(lost); a.express('surprised', 0.9); a.panda.perk(); sfx('bounce', a); yield* a.pose('eat-oops', { sec: 0.32 }); a.lookAt(lost.x, lost.y, 1.4); a.say('surprise', 0.9); yield* a.wait(0.75);
    if (Math.abs(lost.x - a.x) > a.width * 0.75) yield* a.walkTo(lost.x - d * a.width * 0.6, a.y); yield* a.pose('eat-oops', { sec: 0.3 }); a.express('curious', 1); yield* a.wait(0.45);
  } finally { lost.gone = true; }
  m.level = gone; m.v = 0; sfx('pop', a); yield* a.pose('eat-found', { sec: 0.3 }); a.express('happy', 1.4); yield* a.wait(0.85);
}
function* clumsy(q: Meal): Script {
  const { a, m } = q, milk = m.food === 'milk'; m.bite = 0.2; yield* a.pose('eat-two', { sec: 0.35 }); a.express('cheery', 1.2); feet(a); yield* a.wait(0.35);
  if (Math.random() < (milk ? 0.35 : a.age < 2 ? 0.85 : 0.45)) yield* fumble(q, a.x > a.world.camera.x ? -1 : 1);
  m.bite = 0.2; yield* a.pose('eat-two', { sec: 0.35 }); if (milk) m.v = 1; a.express(milk ? 'soothed' : 'cheery', 6);
  for (let i = 0; i < 3; i++) { yield* mouthful(q, { up: 0.3, chew: milk ? 1.1 : 0.95, stay: milk ? 1 : 0.5, last: i === 2 }); feet(a, 0.8); } m.v = 0; m.level = 4; yield* a.pose('cheer', { sec: 0.3 }); a.express('happy', 1.4); yield* a.wait(0.9);
}
/** 누누: 앞에 놓고 킁킁. 고개를 갸웃. 괜찮으면 조금씩 갉아 먹는다 */
export function* sniff(q: Meal, long = 1): Script {
  const { a, m } = q; m.v = 0; yield* a.pose('eat-sniff', { sec: 0.4 }); a.express('curious', 5); yield* a.wait(0.35); yield* glide(m, 'v', 1, 0.5); yield* a.wait(0.8 * long); yield* glide(m, 'v', 0, 0.35); a.express('surprised', 0.8); a.say('question', 1.3); a.panda.lookAt(0, 0.1, 1.2); yield* a.wait(0.9 * long);
}
function* careful(q: Meal): Script {
  const { a, m } = q; yield* sniff(q); m.v = 0; yield* glide(m, 'v', 0.9, 0.35); a.express('composed', 1.4); yield* a.wait(0.5); m.v = 0; m.bite = 0.3; yield* a.pose('eat-two', { sec: 0.5 }); a.express('composed', 9);
  const milk = m.food === 'milk', shuts = mouthShuts(a), suck = suckles(a), nibble = (dt: number) => { if (milk) suck(dt); else if (shuts(dt)) { sfx('nibble-' + m.food, a); crumbs(a, m, 1); } };
  for (let i = 0; i < 3; i++) { yield* glide(m, 'bite', 0.95, 0.35); let t = 0; while (t < 1.2) { const dt = yield; t += dt; m.bite = 0.9 + Math.sin(t * 16) * 0.1; m.chew = 0.45; nibble(dt); } m.level++; if (!q.bitten) { q.bitten = true; q.savor(); } m.chew = 0.7; yield* glide(m, 'bite', 0.45, 0.25);
    if (i === 1) { a.express('surprised', 0.8); a.panda.perk(); a.panda.lookAt(-0.9, 0, 0.55); yield* a.wait(0.5); a.panda.lookAt(0.9, 0, 0.55); yield* a.wait(0.5); a.express('composed', 5); } else yield* a.wait(0.45); m.chew = 0; }
  sfx('swallow-' + m.food, a); m.level = 4; yield* a.pose('sit', { sec: 0.4 }); a.express('shy', 2); yield* a.wait(0.8);
}
/** 누룽지: 덥석! 볼이 빵빵해져서 우걱우걱, 꿀꺽 */
function* gobble(q: Meal): Script {
  const { a, m } = q, milk = m.food === 'milk'; if (milk || m.long) { m.bite = 1; if (milk) m.v = 1; yield* a.pose('eat-two', { sec: 0.22 }); a.express(milk ? 'soothed' : 'calm', 4); m.chew = milk ? 0 : 1; for (let i = 0; i < 3; i++) { yield* a.wait(0.45); m.level++; sfx(milk && i ? 'swallow-milk' : 'bite-' + m.food, a); a.panda.S.jelly.d += 0.6; if (!milk) crumbs(a, m, 3); feet(a); if (!q.bitten) { q.bitten = true; q.savor(); } } m.v = 0; }
  else { sfx('bite-' + m.food, a); crumbs(a, m, 6); q.bitten = true; }
  m.level = 4; m.chew = 1; m.v = 1; yield* a.pose('eat-cheeks', { sec: 0.2 }); a.express('calm', 5); if (!m.long) q.savor(); let t = 0, n = 0; const shuts = mouthShuts(a); while (t < 2.3) { const dt = yield; t += dt; if (shuts(dt)) { n++; if (!milk) sfx('chew-' + m.food, a); else if (n % 3 === 0) sfx('swallow-milk', a); feet(a, 0.6); if (Math.random() < 0.35) crumbs(a, m, 1); } }
  m.chew = 0; yield* a.wait(0.16); a.express('surprised', 0.5); sfx('swallow-' + m.food, a); a.panda.S.jelly.d += 1.6; yield* glide(m, 'v', 0, 0.22); yield* a.wait(0.3); yield* a.pose('reach', { sec: 0.25 }); a.express('happy', 2); a.say(foodIcon(m.food), 1.5); yield* a.wait(1.1);
}
export const STYLE: Record<Actor['id'], (q: Meal) => Script> = { mom: neat, dad: lazy, first: clumsy, gom: careful, hu: gobble };
