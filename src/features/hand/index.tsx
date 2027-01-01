// 손 — 첫 번째 기능. 톡 누르기, 쓰다듬기, 안아 주기. 새 기능을 만들 때 이 폴더를 본보기로 삼는다.
import { useEffect, useReducer } from 'preact/hooks';
import { Button, Follow, Icon, registerFeature, ui, type Actor, type World } from '../../kit';
import { Hug } from './hug';
import { Chase } from './chase';
import { Finder } from './finder';
import { pairSpot, type Box } from './spot';
import { HandTouch } from './touch';

let hand: HandTouch | null = null, hug: Hug | null = null; const subs = new Set<() => void>(), changed = () => { for (const f of [...subs]) f(); };
const useHand = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); return () => { subs.delete(g); }; }, []); };

/** 버튼 자리. 고를 때 한 번 정하고 그 판다를 따라다닌다(누르려는 손가락 밑에서 달아나지 않게). 발밑에서 떨어진 만큼(마을 단위) */
let held: { a: Actor; dx: number; dy: number } | null = null;
function spotFor(a: Actor) {
  const w = ui.world, c = w.camera, foot = { x: a.x, y: a.y - a.lift }; if (held?.a !== a) {
    const el = document.querySelector<HTMLElement>('.pair'); if (!el?.offsetWidth) return null; const p = c.toScreen(foot.x, foot.y), h = a.head, top = c.toScreen(0, a.headTop.y).y, taken: Box[] = [...document.querySelectorAll('.btn:not(.hug), .toast, .tools, .tray, .day-card-hint')].filter((e) => !e.closest('.finder')).map((e) => e.getBoundingClientRect()).filter((b) => b.width > 0).map((b) => ({ x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }));
    const faces = w.actors.filter((o) => !o.hidden && !o.carrier && c.sees(o.head.x, -60)).map((o) => { const f = o.head; return { ...c.toScreen(f.x, f.y), r: f.r * c.zoom, mine: o === a }; }), edge = Math.min(156, c.w / 2) - el.offsetWidth / 2;
    const s = pairSpot({ x0: edge, x1: c.w - edge, y0: 156 - el.offsetHeight, y1: c.h - Math.max(60, c.bar + 10) }, { w: el.offsetWidth, h: el.offsetHeight }, { x: a.panda.lying ? c.toScreen((a.x + h.x) / 2, 0).x : p.x, half: (a.width / 2) * c.zoom, top, foot: p.y }, faces, taken), q = c.toWorld(s.x, s.y); held = { a, dx: q.x - foot.x, dy: q.y - foot.y };
  } return { x: foot.x + held.dx, y: Math.min(foot.y + held.dy, c.toWorld(0, c.h - c.bar - 10).y) };
}
function HugLayer() {
  useHand(); if (!hand || !hug) return null; const h = hug, a = hand.chosen;
  if (h.actor) return h.phase === 'hold' ? <><p class="hint">{h.asleep ? '쉿, 품에서 잠들었어요' : '톡톡 토닥여 보세요'}</p><Button class="wide bottom" onTap={() => h.stop()}>{h.asleep ? '살살 눕혀 주기' : '내려 주기'}</Button></> : null;
  if (!a || a.carrier) { held = null; return null; } const c = ui.world.camera, at = () => (a.hidden ? null : spotFor(a));
  return <Follow key={a.id} at={at} margin={Math.min(156, c.w / 2)} floor={60}><div class="pair"><Button class="hug" onTap={() => hand!.pet(a)}><Icon id="hand" size={42} />쓰다듬기</Button><Button class="hug" onTap={() => start(a)}><Icon id="hug" size={42} />안아 주기</Button></div></Follow>;
}
/** 쓰다듬기·안아 주기 버튼이 떠 있거나 안고 있는 동안에는 찾기 버튼이 비켜 있다 */
function FindLayer() { useHand(); return <Finder away={!!hand?.chosen || !!hug?.actor} />; }
function start(a: Actor) { hand?.choose(null); hug?.start(a); }

registerFeature({
  id: 'hand',
  setup(w: World) { hug = new Hug(w, changed); hand = new HandTouch(w, start, (a) => hug!.prepare(a), changed); new Chase(w); },
  overlays: [{ id: 'hug', view: HugLayer }, { id: 'finder', view: FindLayer }],
});
