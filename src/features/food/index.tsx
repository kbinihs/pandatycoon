// 밥 — 먹이를 고르고 판다를 누르거나, 바구니에서 끌어다 준다.
import { useRef, useState } from 'preact/hooks';
import { Button, FOODS, Icon, PandaFace, registerFeature, tapSound, Tray, ui, useGame, type Actor, type FoodId, type NotePage, type PandaId, type World } from '../../kit';
import { foodIcon } from './art';
import { Feeder, tasteOf, tried } from './feed';
import './food.css';

let feeder: Feeder | null = null, picked: FoodId = 'bamboo', hinted = false;
/** 손끝 가까이에 있는 판다. 조금 빗나가도 알아준다 */
function near(w: World, x: number, y: number): Actor | null { const hit = w.actorAt(x, y)?.actor; if (hit) return hit; const d = (a: Actor) => Math.hypot(a.head.x - x, a.head.y - y); return w.actors.filter((a) => !a.hidden && !a.carrier && d(a) < a.head.r * 1.5).sort((a, b) => d(a) - d(b))[0] ?? null; }

function Basket() {
  const [now, setNow] = useState(picked), [drag, setDrag] = useState<FoodId | null>(null), ghost = useRef<HTMLDivElement>(null), at = useRef({ x0: 0, y0: 0, on: false, id: -1 });
  const choose = (f: FoodId) => { picked = f; setNow(f); }, put = (x: number, y: number) => { const g = ghost.current; if (g) g.style.transform = `translate(${x}px, ${y}px)`; };
  const drop = (f: FoodId, sx: number, sy: number) => { const w = ui.world, p = w.camera.toWorld(sx, sy - 30), a = near(w, p.x, p.y); if (a) feeder?.give(a, f, p); else if (sy < (document.querySelector('.bottom-bar')?.getBoundingClientRect().top ?? 0) - 6) feeder?.put(f, p.x, p.y); };
  return <Tray>{FOODS.map(({ id, label }) => <div class="food-cell" key={id}
    onPointerDown={(e) => { at.current = { x0: e.clientX, y0: e.clientY, on: false, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); }}
    onPointerMove={(e) => { const q = at.current; if (q.id !== e.pointerId) return; if (!q.on && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) > 12) { q.on = true; choose(id); setDrag(id); } if (q.on) { put(e.clientX, e.clientY); const p = ui.world.camera.toWorld(e.clientX, e.clientY - 30); ui.world.gaze(p.x, p.y); near(ui.world, p.x, p.y)?.express('cheery', 0.3); } }}
    onPointerUp={(e) => { const q = at.current; if (q.id !== e.pointerId) return; q.id = -1; if (q.on) { setDrag(null); drop(id, e.clientX, e.clientY); } else { tapSound(); choose(id); } }} onPointerCancel={() => { at.current.id = -1; setDrag(null); }}>
    <Button class={`food ${now === id ? 'on' : ''}`} aria-pressed={now === id} onTap={() => choose(id)}><Icon id={foodIcon(id)} size={46} /><span>{label}</span></Button></div>)}
    {drag && <div class="food-ghost" ref={(el) => { ghost.current = el; if (el && !el.style.transform) put(at.current.x0, at.current.y0); }}><Icon id={foodIcon(drag)} size={78} /></div>}</Tray>;
}
/** 수첩: 먹어 본 것과 그때의 얼굴 */
function Tasted({ panda }: { panda: PandaId }) {
  useGame(); return <ul class="tasted">{FOODS.map(({ id, label }) => { const n = tried(panda, id), face = (['sulky', 'happy', 'bliss'] as const)[tasteOf(panda, id)]; return <li key={id} class={n ? '' : 'yet'}>{n ? <><Icon id={foodIcon(id)} size={42} /><PandaFace id={panda} size={44} expr={face} /><span>{label}</span></> : <><b>?</b><span>아직</span></>}</li>; })}</ul>;
}
const pages: NotePage[] = [{ id: 'tasted', order: 25, label: '먹어 본 것', icon: 'basket', per: 'panda', view: Tasted }];

let pan = { x: 0, t: 0, v: 0 };
registerFeature({
  id: 'food', pages,
  tools: [{
    id: 'food', label: '밥', icon: 'basket', order: 10, tray: Basket,
    onOpen() { feeder?.open(); if (!hinted) { hinted = true; ui.say('먹이를 고르고 판다를 눌러요'); } },
    pointer: { // 판다가 아니면 마을 밀기와 똑같이. 톡 누르면 그 자리에 먹이를 놓는다
      down(t, w) { if (w.busy) return false; const a = t.actor ?? near(w, t.x, t.y); pan = { x: a ? NaN : t.sx, t: performance.now(), v: 0 }; if (a) feeder?.give(a, picked, { x: t.x, y: t.y }); else w.camera.stop(); return true; },
      move(t, w) { if (Number.isNaN(pan.x)) return; const n = performance.now(), d = t.sx - pan.x; pan.v = pan.v * 0.6 + (d / Math.max(1, n - pan.t)) * 400; pan.x = t.sx; pan.t = n; if (t.moved > 6) w.camera.drag(d); },
      up(t, w, tap) { if (Number.isNaN(pan.x)) return; if (tap) feeder?.put(picked, t.x, t.y); else if (performance.now() - pan.t < 60) w.camera.fling(pan.v); },
    },
  }],
  setup(w) { feeder = new Feeder(w); },
});
