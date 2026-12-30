// ride.ts — 놓은 물건을 쓰는 대본들이 함께 쓰는 동작: 물건 위의 자리, 폴짝 올라타기, 내려오기, 아기의 엉덩방아, 구경꾼
import { clamp, game, GROUND, lerp, pick, PRIO, rand, smooth, type Actor, type Placed, type Script, type World } from '../../kit';
import { joy, sfx } from '../play/share';
import type { ToyId } from '../../kit';

export { again, cheerOn, joy, sendTo, sfx, wish } from '../play/share';
export const big = (a: Actor) => a.age >= 2.6;
export const cute = (item: Placed) => (item.slot.x < 600 ? 1 : -1) as -1 | 1;
/** 물건 안의 한 점(물건 좌표)에 앉힌다. y는 위로 갈수록 작다 */
export function seat(a: Actor, item: Placed, x: number, y: number, lean = 0, spin = 0) { const s = item.slot; a.x = s.x + x * s.k; a.y = s.y; a.lift = -y * s.k; a.sortY = s.y + 0.5; a.panda.grounded = false; item.data.lean = lean; item.data.spin = spin; }
/** 물건의 update 끝에 부른다. 타고 있는 판다의 몸을 기울인다 */
export function tilt(item: Placed) { const a = item.user, d = item.data; if (!a || !d.on) return; a.panda.B.lean += d.lean ?? 0; if (d.spin) a.panda.B.spin = d.spin; }
/** 폴짝: 지금 자리에서 물건 안의 한 점으로 */
export function* leap(a: Actor, item: Placed, x: number, y: number, { sec = 0.55, arc = 46, sound = 'pop' }: { sec?: number; arc?: number; sound?: string } = {}): Script {
  const s = item.slot, x0 = a.x, y0 = a.y, l0 = a.lift, x1 = s.x + x * s.k, l1 = -y * s.k; let t = 0; a.panda.S.jelly.d += 0.9; a.panda.grounded = l0 <= 0 && l1 > 0 ? false : a.panda.grounded; if (sound) sfx(sound, a); item.data.on = 1; item.data.lean = item.data.spin = 0;
  while (t < sec) { t += yield; const u = Math.min(1, t / sec); a.x = lerp(x0, x1, u); a.y = lerp(y0, s.y, u); a.lift = lerp(l0, l1, u) + arc * 4 * u * (1 - u); a.sortY = u > 0.4 ? s.y + 0.5 : Math.max(y0, s.y) + 0.5; } seat(a, item, x, y); a.panda.pat(0.8);
}
/** 물건에서 땅으로 폴짝 내려온다. (dx, dy)는 물건 자리에서 떨어진 곳 */
export function* hopOff(a: Actor, item: Placed, dx: number, dy = 34, { sec = 0.5, arc = 40, spin = 0 }: { sec?: number; arc?: number; spin?: number } = {}): Script {
  const s = item.slot, x0 = a.x, y0 = a.y, l0 = a.lift, x1 = clamp(s.x + dx * s.k, GROUND.x0, GROUND.x1), y1 = clamp(s.y + dy, GROUND.y0, GROUND.y1); let t = 0; item.data.lean = 0;
  while (t < sec) { t += yield; const u = Math.min(1, t / sec); a.x = lerp(x0, x1, u); a.y = lerp(y0, y1, u); a.lift = lerp(l0, 0, u) + arc * 4 * u * (1 - u); a.sortY = u > 0.3 ? Math.max(y1, s.y) + 1.5 : s.y + 0.5; item.data.spin = spin * u; }
  a.lift = 0; a.sortY = null; item.data.on = item.data.spin = 0; a.panda.grounded = true; a.panda.pat(1.3); a.panda.S.jelly.d += 1.2; sfx('step', a);
}
/** 대본이 끝나거나 끊겼을 때: 땅으로 돌려놓는다. 떠 있던 만큼은 스르르 내려앉는다 */
export function leave(a: Actor, item: Placed) {
  const h = a.lift, s = item.slot; item.data.on = item.data.lean = item.data.spin = item.data.nap = item.data.hurry = item.data.cheered = item.data.joyed = 0; if (a.y < GROUND.y0 || a.y > GROUND.y1 || h > 0) { const y = a.y; a.y = clamp(s.y + 30, GROUND.y0, GROUND.y1); let left = h + (a.y - y); a.x = clamp(a.x, GROUND.x0, GROUND.x1);
    if (left > 2) { const off = a.world.onTick((dt) => { left -= dt * 420; a.panda.hop = Math.max(0, left / a.k); if (left <= 0) { off(); a.panda.hop = 0; a.panda.pat(1); } }); } }
}
/** 물건 앞으로 걸어간다. 신난 아이는 뛰어간다 */
export function* approach(a: Actor, item: Placed, x = 0, dy = 30): Script { a.lookAt(item.slot.x, item.slot.y - 80, 1.2); yield* a.walkTo(item.slot.x + x * item.slot.k, item.slot.y + dy, { run: a.temper.active * (item.t < 60 ? 1 : 0.5) }); }

/** 아직 못 타는 아기: 올려다보고, 폴짝폴짝 매달리려다 쿵! 엉덩방아를 찧고 까르르 */
export function* oops(a: Actor, item: Placed, toy: ToyId, x = 0): Script {
  yield* approach(a, item, x, 26); yield* a.pose('sit', { sec: 0.35 }); a.express('curious', 1.6); a.lookAt(item.slot.x, item.slot.y - 190, 1.4); yield* a.wait(1.1); a.express('cheery', 3); a.panda.to('reach', { sec: 0.25 });
  try {
    for (const h of [22, 34, 58]) { let t = 0; const sec = 0.3 + h / 190; sfx('pop', a); while (t < sec) { t += yield; const u = Math.min(1, t / sec); a.panda.hop = 4 * u * (1 - u) * h / a.k * 0.62; if (h > 50) a.panda.S.leg.d += Math.sin(t * 50) * 0.6; } a.panda.hop = 0; a.panda.pat(h > 50 ? 2.2 : 0.8); yield* a.wait(h > 50 ? 0 : 0.14); }
  } finally { a.panda.hop = 0; }
  a.panda.to('play-slide', { sec: 0.14 }); a.panda.S.jelly.d += 2.6; a.express('surprised', 1); sfx('bounce', a); a.world.fx.burst('star', a.x, a.y - 14, { n: 4, k: 0.42, spread: 80, rise: 46, life: 0.8, stagger: 0 }); yield* a.wait(1); // 쿵!
  a.panda.lookAt(0, 0.1, 2); yield* a.pose('sit', { sec: 0.35 }); a.express('happy', 2.6); yield* a.react('giggle'); joy(a, toy); item.data['at-' + a.id] = item.t; yield* a.wait(0.6);
}
export const tooYoung = (a: Actor) => !game.can(a.id, 'ride');

/** 가까이 있던 판다 하나가 와서 구경한다 */
export function audience(a: Actor, item: Placed, w: World, chance = 0.5, laugh = 0) {
  if (Math.random() > chance) return; const o = pick(w.others(a).filter((b) => b.brain.free(PRIO.social) && !b.attending && !b.asleep && b.canWalk && b.distance(item.slot) < 420)); if (!o) return;
  void o.brain.perform('watch', function* (): Script {
    const side = o.x < item.slot.x ? -1 : 1, x = item.slot.x + side * rand(170, 215); if (o.distance({ x, y: item.slot.y + 16 }) > 60) yield* o.walkTo(clamp(x, GROUND.x0, GROUND.x1), item.slot.y + 16, { run: 0.3 }); yield* o.pose('sit', { sec: 0.4 }); let t = 0, told = false;
    while (item.user && t < 16) { const dt = yield; t += dt; if (!item.user) break; o.lookAt(item.user.head.x, item.user.head.y, 0.4); if (Math.random() < dt * 0.25) o.express(o.temper.bold < 0.2 ? 'curious' : 'cheery', 1.6); if (!told && laugh && item.data.funny) { told = true; yield* o.react('giggle'); } }
    if (o.temper.active > 0.6) yield* o.react('cheer');
  }, PRIO.social);
}
/** 0~1 사이를 부드럽게 */
export const soft = (u: number) => smooth(0, 1, u);
/** 값을 목표로 서서히 */
export const toward = (item: Placed, key: string, to: number, dt: number, rate = 5) => (item.data[key] = (item.data[key] ?? 0) + (to - (item.data[key] ?? 0)) * (1 - Math.exp(-dt * rate)));
