// thanks.ts — 부탁을 들어준 뒤의 고마움. 평소 반응보다 크다: 폴짝 뛰고, 하트가 쏟아지고, 아이를 바라본다.
import { game, josa, PRIO, ui, type Actor, type Script, type World } from '../../kit';
import type { Wish } from './rules';
import { doneText } from './words';

const shower = (w: World, a: Actor) => { const h = a.headTop; w.fx.burst('heart', h.x, h.y + 6, { n: 10, k: 0.95, spread: 150, rise: 74, life: 2, stagger: 0.07 }); w.fx.burst('star', h.x, h.y + 20, { n: 7, k: 0.8, spread: 190, rise: 54, life: 1.5, stagger: 0.06 }); };
/** 고맙다고 한다. 아직 먹거나 타는 중이면 false(끝나면 다시 부른다). waited: 들어준 지 얼마나 됐는지(초) */
export function thank(w: World, wish: Wish, waited: number): boolean {
  if (wish.who.length > 1) { let i = 0; for (const id of wish.who) { const a = w.actor(id); if (a && !a.hidden && !a.asleep && a.brain.free(PRIO.asked)) { const late = i++ * 0.18; void a.brain.perform('thanks', cheer(a, late), PRIO.social); } } ui.say(doneText(wish, (id) => game.panda(id).name)); return true; }
  const a = wish.by ? w.actor(wish.by) : null; if (!a) return true; const b = a.carrier ?? a; if ((a.hidden && !a.carrier) || (!b.brain.free(PRIO.asked) && waited < 14)) return false;
  shower(w, b); b.say('heart', 3); if (a.newborn || b.asleep || !b.brain.free(PRIO.asked)) { if (a.newborn) a.panda.react('squeak'); return true; }
  if (!w.camera.sees(a.x, 30)) ui.say(`${josa(a.rec.name, '이/가')} 고맙대요`); void a.brain.perform('thanks', cheer(a, 0, true), PRIO.social); return true;
}
function* cheer(a: Actor, late: number, big = false): Script {
  yield* a.wait(late); if (a.panda.pose !== 'sit') yield* a.pose('sit', { sec: 0.4 }); a.panda.lookAt(0, 0.12, 4); a.express('happy', 4); yield* a.react(a.temper.bold < 0.2 ? 'giggle' : 'hop'); yield* a.pose('cheer', { sec: 0.28 }); a.hearts(big ? 4 : 2); if (big && a.temper.bold >= 0.2) { let t = 0; try { while (t < 1.2) { t += yield; a.panda.hop = Math.abs(Math.sin(t * 7.8)) * 13; } } finally { a.panda.hop = 0; } } else yield* a.wait(1);
  yield* a.pose('sit', { sec: 0.4 }); a.express('bliss', 1.6); yield* a.wait(1);
}
