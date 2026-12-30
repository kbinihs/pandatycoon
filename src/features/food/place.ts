// place.ts — 쟁반을 열어 둔 동안의 자리 셈: 가리지 않는 줄, 화면 안, 손끝 가까운 판다, 비켜서기
import { clamp, GROUND, PRIO, type Actor, type World } from '../../kit';

/** 쟁반에 가리지 않는 가장 앞줄(마을 y) */
export function frontLine(w: World) { const top = document.querySelector('.bottom-bar')?.getBoundingClientRect().top ?? w.camera.h * 0.8; return clamp(w.camera.toWorld(0, top).y - 12, GROUND.y0 + 30, GROUND.y1); }
/** 화면 안으로. l, r은 몸이 왼쪽·오른쪽으로 뻗은 길이 */
export function inView(w: World, x: number, l: number, r = l) { const c = w.camera, lo = c.x - c.viewW / 2 + l + 6, hi = c.x + c.viewW / 2 - r - 6; return clamp(lo > hi ? (lo + hi) / 2 : clamp(x, lo, hi), GROUND.x0, GROUND.x1); }
/** 누울 때 머리를 둘 쪽: 화면 안에서 자리가 넓은 쪽 */
export function roomy(w: World, a: Actor): -1 | 1 { const c = w.camera, lo = Math.max(0, c.x - c.viewW / 2), hi = Math.min(1200, c.x + c.viewW / 2); return a.x - lo > hi - a.x ? -1 : 1; }
/** 손끝 가까이에 있는 판다. 조금 빗나가도 알아준다 */
export function near(w: World, x: number, y: number): Actor | null { const hit = w.actorAt(x, y)?.actor; if (hit) return hit; const d = (a: Actor) => Math.hypot(a.head.x - x, a.head.y - y); return w.actors.filter((a) => !a.hidden && !a.carrier && d(a) < a.head.r * 1.5).sort((a, b) => d(a) - d(b))[0] ?? null; }
/** a가 넓게 자리를 쓰도록 x0~x1 앞에 있던 판다는 뒤로 물러나 구경한다 */
export function stepAside(w: World, a: Actor, x0: number, x1: number, y = a.y) {
  for (const o of w.others(a)) if (o.y > y - 60 && o.x > x0 - o.width * 0.4 && o.x < x1 + o.width * 0.4 && o.brain.free(PRIO.asked)) void o.brain.perform('watch', function* (q) {
    if (q.asleep) return; const m = (x0 + x1) / 2, s = q.x < m ? -1 : 1; yield* q.walkTo(m + s * Math.max(60, Math.abs(q.x - m) * 0.8), y - 84, { run: 0.3 }); yield* q.pose('sit', { sec: 0.4 }); q.express('curious', 2); for (let i = 0; i < 5; i++) { q.lookAt(a.head.x, a.head.y, 1.5); yield* q.wait(1.2); }
  }, PRIO.social);
}
/** 쟁반이 열렸다: 다들 쟁반 쪽을 보고, 쟁반에 가린 판다는 보이는 데로 물러앉는다 */
export function makeWay(w: World) {
  requestAnimationFrame(() => { const line = frontLine(w); for (const a of w.actors) { if (!a.around || a.asleep) continue; a.panda.perk(); a.panda.lookAt((w.camera.x - a.x) / 400, 0.8, 1.6); if (a.y > line + 4 && a.brain.free(PRIO.asked)) void a.brain.perform('makeway', function* (q) { yield* q.wait(0.3); yield* q.walkTo(q.x, line - 4); yield* q.pose('sit', { sec: 0.4 }); q.panda.lookAt(0, 0.3, 3); yield* q.wait(3); }, PRIO.social); } });
}
