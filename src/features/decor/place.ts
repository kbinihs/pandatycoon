// place.ts — 마을에 물건 놓기: 자리 고르기, 놓는 순간의 연출, 지붕 칠하기
import { defineSlice, game, pick, PRICE, PRIO, SLOTS, ui, type Ctx, type ItemDef, type Placed, type Slot, type World } from '../../kit';
import { canPlay, choose, playerOf, sendTo, sfx } from '../play/share';
import { errand } from '../play/rules';
import type { ToyId } from '../../kit';
import { roofColor } from './art';
import { isRoof, putDown, ROOF, shelf, slotOf, type GoodId } from './rules';

export const store = defineSlice('decor', { initial: () => ({ owned: [] as string[] }) });
/** 지금 자리를 고르는 물건. null이면 가게를 보는 중 */
export const placing = { id: null as GoodId | null, subs: new Set<() => void>(), set(id: GoodId | null) { this.id = id; for (const f of [...this.subs]) f(); } };
export const stateOf = (id: GoodId) => shelf(id, { leaves: game.state.leaves, owned: store.get().owned, placed: game.state.placed });

/** 산다. 모자라면 false */
export function buy(id: GoodId): boolean {
  if (stateOf(id) !== 'buy' || !game.spend(PRICE[id])) return false; store.change((d) => { d.owned.push(id); }); sfx('coin'); return true;
}
export function choosePlace(w: World, id: GoodId) { placing.set(id); const at = slotOf(game.state.placed, id), free = SLOTS.filter((s) => !game.state.placed[s.id]).sort((a, b) => Math.abs(a.x - w.camera.x) - Math.abs(b.x - w.camera.x))[0], to = SLOTS.find((s) => s.id === at) ?? free; if (to && !w.camera.sees(to.x, 40)) w.camera.panTo(to.x); ui.say(free ? '어디에 놓을까요?' : '바꿀 자리를 골라 주세요'); }
export function put(w: World, slot: Slot) {
  const id = placing.id; if (!id) return; const steps = putDown(game.state.placed, slot.id, id); for (const s of steps) game.place(s.slot, s.item); const p = w.placed.get(slot.id); placing.set(null); ui.pick(null); w.camera.panTo(slot.x); if (!p || !steps.length) return;
  p.data.born = 1; sfx('place'); w.fx.burst('spark', slot.x, slot.y - 50, { n: 9, k: 0.7, spread: 190, rise: 60, life: 1, stagger: 0.02 }); setTimeout(() => { if (w.placed.get(slot.id) === p) welcome(w, p); }, 700);
}
export function putAway(id: GoodId) { const s = slotOf(game.state.placed, id); if (s) { game.place(s, null); sfx('pop'); } }

/** 새 물건이 생겼다! 다들 쳐다보고, 제일 씩씩한 판다가 달려가 먼저 써 본다. 누누는 멀찍이서 본다 */
function welcome(w: World, p: Placed) {
  const toy = p.def.id as ToyId, all = w.actors.filter((a) => canPlay(a) && !a.asleep); for (const a of all) { a.lookAt(p.slot.x, p.slot.y - 80, 3); if (a.brain.free(PRIO.asked)) { a.panda.perk(); a.express('surprised', 1.1); } if (a.id === 'gom' && Math.random() < 0.7) a.say('question', 2.4); }
  const first = all.filter((a) => a.brain.free(PRIO.asked) && !a.attending).sort((a, b) => errand(playerOf(a), toy, a.distance(p.slot)) - a.temper.bold * 330 - errand(playerOf(b), toy, b.distance(p.slot)) + b.temper.bold * 330)[0]; if (first) { choose(w, null); setTimeout(() => { sendTo(w, p, first); w.camera.panTo(p.slot.x); }, 500); }
}

// ---------- 지붕 ----------
let painted = '';
export function paintRoof(w: World) { const c = roofColor(game.state.placed[ROOF]); if (painted === c.join()) return; painted = c.join(); w.scene.setRoof(c); }
export function changeRoof(w: World, id: GoodId | null) {
  game.place(ROOF, id); ui.pick(null); w.camera.panTo(900); sfx('brush'); w.fx.burst('spark', 900, 360, { n: 14, k: 0.8, spread: 300, rise: 40, life: 1.2, stagger: 0.03 }); setTimeout(() => sfx('place'), 350);
  for (const a of w.actors) if (canPlay(a) && !a.asleep && a.brain.free(PRIO.asked)) { a.lookAt(900, 380, 3); a.express('surprised', 1); a.panda.perk(); if (Math.random() < 0.3 + a.temper.active * 0.6) void a.brain.perform('roof', function* () { yield* a.pose('sit', { sec: 0.4 }); a.lookAt(900, 380, 1.6); yield* a.wait(0.8); yield* a.react(pick(['cheer', 'hop', 'wave'])); }, PRIO.social); }
}

// ---------- 그리기 ----------
/** 놓는 순간 뿅 하고 커진다 */
export function springy(d: ItemDef): ItemDef {
  const grow = (fn: (g: Ctx, i: Placed) => void) => (g: Ctx, i: Placed) => { if (!i.data.born || i.t > 0.9) { fn(g, i); return; } const t = i.t, k = 1 - Math.exp(-t * 7) * Math.cos(t * 15), v = 2 - k; g.save(); g.scale(Math.max(0.02, k * 0.6 + v * 0.4 * Math.min(1, t * 6)), Math.max(0.02, k)); fn(g, i); g.restore(); };
  return { ...d, draw: grow(d.draw), ...(d.drawFront ? { drawFront: grow(d.drawFront) } : {}) };
}
/** 고를 수 있는 자리에 빛나는 동그라미와 통통 튀는 화살표 */
export function markers(g: Ctx, w: World) {
  if (!placing.id || isRoof(placing.id)) return; const here = slotOf(game.state.placed, placing.id);
  for (const [i, s] of SLOTS.entries()) { if (s.id === here) continue; const full = !!game.state.placed[s.id], b = Math.abs(Math.sin(w.t * 3.4 + i * 0.7)), rx = 92 * s.k * (1 + b * 0.03), ry = 27 * s.k; g.save(); g.translate(s.x, s.y);
    g.fillStyle = full ? 'rgba(255,236,200,.42)' : 'rgba(255,252,232,.6)'; g.strokeStyle = full ? 'rgba(240,176,120,.95)' : 'rgba(255,255,250,1)'; g.lineWidth = 5; g.setLineDash([16, 10]); g.lineDashOffset = -w.t * 22; g.beginPath(); g.ellipse(0, -4, rx, ry, 0, 0, 7); g.fill(); g.stroke(); g.setLineDash([]);
    g.translate(0, -30 - b * 16); g.lineJoin = 'round'; g.fillStyle = full ? '#f2b27c' : '#8fb573'; g.strokeStyle = '#fffdf6'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 16); g.lineTo(-23, -9); g.lineTo(-9, -9); g.lineTo(-9, -36); g.lineTo(9, -36); g.lineTo(9, -9); g.lineTo(23, -9); g.closePath(); g.stroke(); g.fill(); g.restore(); }
}
/** 누른 곳에서 제일 가까운 자리 */
export const slotAt = (w: World, x: number, y: number): Slot | null => { const far = Math.max(74, 40 / w.camera.zoom), l = SLOTS.map((s) => ({ s, d: Math.hypot(Math.max(0, Math.abs(x - s.x) - 60), Math.max(0, y > s.y ? y - s.y - 14 : s.y - 60 - y) * 1.1) })).sort((a, b) => a.d - b.d)[0]; return l.d < far ? l.s : null; };
