// 놀이 — 장난감 상자. 공, 비눗방울, 그리고 마을에 놓인 놀이기구.
import { useEffect, useReducer } from 'preact/hooks';
import { bus, Button, Icon, PRIO, registerFeature, TOY_NAME, Tray, ui, useGame, type Placed, type ToyId, type Touch, type World } from '../../kit';
import { TAP_SLOP } from '../../world/pointer';
import './art';
import { BallGame } from './ball';
import { Bubbles } from './bubbles';
import './play.css';
import { canPlay, cheerOn, choose, chosen, comeUp, floor, sendTo } from './share';

let world: World, ball: BallGame, bubbles: Bubbles, toy: ToyId = 'ball'; const subs = new Set<() => void>(), changed = () => { for (const f of [...subs]) f(); };
const useToy = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); return () => { subs.delete(g); }; }, []); return toy; };
const rides = () => [...world.placed.values()].filter((p) => p.def.use);
const itemAt = (t: Touch): Placed | null => rides().filter((p) => { const [w, h] = p.def.size ?? [80, 120], k = p.slot.k; return Math.abs(t.x - p.slot.x) < w * k && t.y < p.slot.y + 14 && t.y > p.slot.y - h * k; }).sort((p, q) => Math.abs(p.slot.x - t.x) - Math.abs(q.slot.x - t.x))[0] ?? null;

function pickToy(id: ToyId) {
  toy = id; changed(); if (id === 'ball') { ball.offer(); ui.say('판다를 누르면 공이 굴러가요'); return; } if (id === 'bubble') { ui.say('아무 데나 눌러 보세요'); return; }
  const item = rides().find((p) => p.def.id === id); if (!item) return; world.camera.panTo(item.slot.x); if (chosen(world)) sendTo(world, item); else ui.say('누가 탈까요? 판다를 눌러 주세요');
}
function ToyBox() {
  useGame(); const now = useToy(), list: ToyId[] = ['ball', 'bubble', ...rides().map((p) => p.def.id as ToyId)];
  return <Tray><div class="toys">{list.map((id) => <Button key={id} class={`toy ${now === id ? 'on' : ''}`} aria-label={TOY_NAME[id]} aria-pressed={now === id} onTap={() => pickToy(id)}><Icon id={id} size={46} /></Button>)}</div></Tray>;
}
/** 장난감 상자를 연 동안의 누르기 */
function tapped(t: Touch, w: World) {
  const item = itemAt(t), a = t.actor;
  if (item && (!a || a === item.user)) { if (a) cheerOn(item); else if (!sendTo(w, item)) ui.say('지금은 모두 바빠요'); return; }
  if (a) {
    if (!canPlay(a)) { if (a.newborn) { a.panda.react('squeak'); ui.say('조금 더 크면 같이 놀 수 있어요'); } return; } choose(w, a.id);
    if (toy === 'ball') { if (!ball.throwTo(a)) a.panda.perk(); } else if (toy === 'bubble') { if (a.asleep) a.panda.react('mumble'); } else { const g = rides().find((p) => p.def.id === toy); if (g) sendTo(w, g, a); }
    return;
  }
  if (toy === 'ball' && ball.ball && Math.hypot(ball.ball.x - t.x, ball.ball.y - 20 - t.y) < 52) { ball.tapBall(); return; }
  if (toy === 'ball') ball.rollTo(t.x, Math.max(600, t.y)); else if (toy !== 'bubble') { const g = rides().find((p) => p.def.id === toy); if (g) sendTo(w, g); }
}
/** 장난감 상자가 열리면 다들 귀를 쫑긋. 쟁반 뒤에 가린 판다는 앞이 보이는 데로 나온다 */
function gather(w: World) { requestAnimationFrame(() => { const y = floor(w); for (const a of w.actors) if (canPlay(a) && !a.asleep) { a.panda.perk(); if (a.y > y - 6 && a.brain.free(PRIO.asked)) void a.brain.perform('comeup', comeUp, PRIO.social); else if (a.brain.prio < 0) a.express('cheery', 1.6); } }); }
let lx = 0;
registerFeature({
  id: 'play',
  tools: [{ id: 'play', label: '놀이', icon: 'ball', order: 20, tray: ToyBox,
    onOpen: () => { if (toy !== 'ball' && toy !== 'bubble' && !rides().some((p) => p.def.id === toy)) toy = 'ball'; requestAnimationFrame(() => pickToy(toy)); gather(world); },
    pointer: {
      down(t, w) { if (w.busy) return false; lx = t.sx; w.camera.stop(); if (toy === 'bubble' && !(itemAt(t) && !t.actor)) bubbles.blow(t.x, t.y); return true; },
      move(t, w) { if (t.moved > TAP_SLOP) w.camera.drag(t.sx - lx); lx = t.sx; }, // 빈 곳을 밀면 마을이 넘어간다
      up(t, w, tap) { if (tap) tapped(t, w); },
    } }],
  behaviors: [{ id: 'ballplay', cool: 0.7, weight: (a) => ball?.wish(a) ?? 0, *run(a) { yield* ball.ownPlay(a); } }],
  setup(w) {
    world = w; ball = new BallGame(w); bubbles = new Bubbles(w); bus.on('tapped', ({ panda }) => choose(w, panda)); bus.on('placed', changed);
    // 타고 있는 판다를 누르면 손보다 먼저 받아 "더 세게!"
    w.pointer.add({ id: 'cheer', priority: 20, down: (t) => !w.busy && !!t.actor && [...w.placed.values()].some((p) => p.user === t.actor && p.data.on), up: (t, _w, tap) => { const p = tap && t.actor ? [...w.placed.values()].find((q) => q.user === t.actor) : null; if (p) cheerOn(p); } });
    // 고른 판다의 발밑에 동그라미
    w.onDraw('under', (g) => { const a = ui.tool === 'play' ? chosen(w) : null; if (!a || a.brain.prio > 1) return; const r = a.width * 0.62, k = 1 + Math.sin(w.t * 5) * 0.04; g.strokeStyle = 'rgba(255,250,232,.95)'; g.lineWidth = 6; g.setLineDash([14, 9]); g.lineDashOffset = -w.t * 24; g.beginPath(); g.ellipse(a.x, a.y - 2, r * k, r * 0.3 * k, 0, 0, 7); g.stroke(); });
  },
});
