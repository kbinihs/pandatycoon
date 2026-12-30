// share.ts — 놀이와 놀이기구가 함께 쓰는 것: 즐거움 알리기, 판다 보내기, 판다가 쥔 장난감의 자리
import { bus, clamp, game, josa, PLAY, PRIO, smooth, TOY_NAME, traitsOf, ui, type Actor, type PandaId, type Placed, type Script, type ToyId, type World } from '../../kit';
import { errand, isFavorite, toyWish, wantsAgain, type Player } from './rules';

export const sfx = (name: string, a?: Actor) => bus.emit('sfx', { name, panda: a?.id });
export const playerOf = (a: Actor): Player => ({ id: a.id, temper: a.temper, likes: traitsOf(a.rec).toys, ride: game.can(a.id, 'ride'), walk: a.canWalk });
export const canPlay = (a: Actor) => a.around && game.can(a.id, 'play');

/** 놀이의 제일 신나는 순간에 부른다. 아이가 시킨 놀이면 "놀아 주었다"고 치고, 좋아하는 놀이였으면 알아낸다. 화폐는 주지 않는다 */
export function joy(a: Actor, toy: ToyId, asked = a.brain.prio >= PRIO.asked) {
  const ride = [...a.world.placed.values()].find((p) => p.user === a && p.def.id === toy); if (ride) { asked ||= !!ride.data.cheered; ride.data.joyed = 1; }
  const fav = isFavorite(a.id, toy, playerOf(a).likes); if (!asked) { if (fav) a.hearts(2, 0.5); return; }
  bus.emit('played', { panda: a.id, toy }); if (!fav) { a.hearts(1, 0.5); return; }
  a.hearts(3); if (game.discover(a.id, 'toy:' + toy)) { a.hearts(6); ui.say(`${josa(a.rec.name, '은/는')} ${josa(TOY_NAME[toy], '을/를')} 제일 좋아해요!`, 3.6); sfx('found', a); }
}

// ---------- 판다 고르기 ----------
/** 방금 누른 판다. 이어서 기구를 누르면 이 판다가 간다 */
let last: { id: PandaId; t: number } | null = null;
export const choose = (w: World, id: PandaId | null) => { last = id ? { id, t: w.t } : null; };
export const chosen = (w: World): Actor | null => { if (!last || w.t - last.t > PLAY.chosenFor) return null; const a = w.actor(last.id); return a && canPlay(a) ? a : null; };

/** 오늘 이 기구를 타고 싶다고 부탁한 판다(지금 갈 수 있으면) */
let asking: { panda: PandaId; toy: string }[] = []; bus.on('wantedRide', (l) => { asking = l; });
const asker = (w: World, toy: ToyId): Actor | null => { for (const q of asking) { const a = q.toy === toy ? w.actor(q.panda) : null; if (a && canPlay(a) && a.brain.free(PRIO.asked)) return a; } return null; };
/** 기구를 눌렀다. 고른 판다가 있으면 그 판다가, 없으면 부탁한 판다가, 그다음은 가까운 판다가 간다. 다른 판다가 타고 있으면 옆에서 기다린다 */
export function sendTo(w: World, item: Placed, who: Actor | null = chosen(w)): Actor | null {
  if (!item.def.use) return null; const toy = item.def.id as ToyId;
  const a = who ?? asker(w, toy) ?? w.actors.filter((o) => canPlay(o) && o !== item.user && o.brain.free(PRIO.asked)).map((o) => ({ o, s: errand(playerOf(o), toy, o.distance(item.slot)) })).sort((p, q) => p.s - q.s)[0]?.o ?? null;
  if (!a) { cheerOn(item); return null; } choose(w, null); if (a === item.user) { cheerOn(item); return a; }
  a.panda.perk(); a.say(item.def.icon, 1.8); sfx('pop', a); w.touched(a); void a.brain.perform('ride:' + toy, waitTurn(a, item, w), PRIO.asked); return a;
}
/** 타고 있는 판다를 눌렀다: 더 세게! 스스로 타던 판다도 응원받으면 같이 논 것이다(한 번 탈 때 한 번, 신나는 순간이 지났으면 바로) */
export function cheerOn(item: Placed) {
  const a = item.user; if (!a) return; const d = item.data; d.push = 1; const late = !d.cheered && d.joyed && a.brain.prio < PRIO.asked; d.cheered = 1; if (late) joy(a, item.def.id as ToyId, true);
  a.panda.perk(); if (!d.nap) a.express('happy', 1.6); a.hearts(1, 0.55); sfx('pop', a);
}
function* waitTurn(a: Actor, item: Placed, w: World): Script {
  if (item.user && item.user !== a) {
    item.data.hurry = 1; const side = a.x < item.slot.x ? -1 : 1; yield* a.walkTo(item.slot.x + side * 170, item.slot.y + 44, { run: 0.4 }); yield* a.pose('sit', { sec: 0.4 }); let t = 0;
    while (item.user && t < 24) { const dt = yield; t += dt; a.lookAt(item.user?.head.x ?? item.slot.x, item.user?.head.y ?? item.slot.y - 100, 0.5); if (Math.random() < dt * 0.35) a.express('cheery', 1.4); }
  }
  yield* w.using(a, item);
}
/** 스스로 쓰고 싶은 마음. 물건의 want 에 그대로 쓴다 */
export const wish = (toy: ToyId) => (a: Actor, item: Placed) => (canPlay(a) && (a.canWalk || a.distance(item.slot) < 330) ? toyWish(playerOf(a), toy, { hour: a.world.time, age: item.t, since: item.data['at-' + a.id] === undefined ? 1e4 : item.t - item.data['at-' + a.id] }) : 0);
/** 한 번 놀고 난 뒤: 또! 할지. 기다리는 판다가 있으면 양보한다 */
export function again(a: Actor, item: Placed, done: number): boolean {
  item.data['at-' + a.id] = item.t; if (item.data.hurry || a.world.time === 'night' || !wantsAgain(playerOf(a), item.def.id as ToyId, done, Math.random())) return false;
  a.say('again', 1.7); a.express('happy', 1.8); return true;
}

// ---------- 몸에 닿은 장난감 ----------
/** 포즈가 그리는 부위의 마을 좌표(공을 놓는 순간 자리를 맞춘다) */
export function spotOf(a: Actor, slot: string): { x: number; y: number } | null { const p = a.panda.compose().places.find((q) => q.slot === slot), k = a.panda.scale * a.k; return p ? { x: a.x + p.x * k, y: a.y - a.lift + p.y * k } : null; }
export const ease = (u: number) => smooth(0, 1, u);
/** 아래 도구 줄과 쟁반에 가리지 않는 제일 앞쪽 높이(마을 좌표) */
export function floor(w: World): number { const top = document.querySelector('.bottom-bar')?.getBoundingClientRect().top; return clamp(top ? w.camera.toWorld(0, top - 14).y : 798, 640, 798); }
/** 쟁반 뒤에 가려진 판다가 보이는 데로 나온다 */
export function* comeUp(a: Actor): Script { const y = floor(a.world) - 6; if (a.y > y) { yield* a.walkTo(a.x, y - 14, { run: 0.3 }); yield* a.pose('sit', { sec: 0.35 }); } }
