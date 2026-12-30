// finder.tsx — 화면 밖에 있는 판다의 얼굴을 가장자리에 작게 띄운다. 누르면 그 판다 쪽으로 화면이 옮겨 간다.
import { useEffect, useState } from 'preact/hooks';
import { Button, FIND, game, josa, PandaFace, ui, useUi, type Actor, type PandaId } from '../../kit';

interface Lost { id: PandaId; side: 'left' | 'right'; y: number }
/** 얼굴이 화면 밖으로 거의 나간 판다들과 표시할 높이(px) */
function lost(): Lost[] {
  const w = ui.world, c = w.camera; if (!c.pannable || c.closeUp || w.busy || ui.quiet > 0 || ui.scenes.length) return [];
  const out = w.actors.filter((a) => !a.hidden && !a.carrier && !a.newborn && !c.sees(a.head.x, FIND.edge)).map((a): Lost => ({ id: a.id, side: a.x < c.x ? 'left' : 'right', y: c.toScreen(a.x, a.head.y).y }));
  for (const side of ['left', 'right'] as const) { const l = out.filter((o) => o.side === side).sort((p, q) => p.y - q.y), top = 150, end = c.h - c.floor - FIND.size; let y = top; for (const o of l) { o.y = Math.max(y, Math.min(end, o.y - FIND.size / 2)); y = o.y + FIND.size + 10; } const over = y - 10 - FIND.size - end; if (over > 0) for (const o of l) o.y -= over; }
  return out.map((o) => ({ ...o, y: Math.round(o.y / 6) * 6 }));
}
function go(id: PandaId) { const w = ui.world, a = w.actor(id) as Actor | null; if (!a) return; w.camera.panTo(a.x); w.touched(a); if (!a.asleep && a.brain.free()) { a.attend(2.6); a.panda.lookAt(0, 0.1, 2.4); a.panda.react(a.temper.active > 0.6 ? 'cheer' : 'wave'); } else a.panda.perk(); }
export function Finder() {
  useUi(); const [list, set] = useState<Lost[]>([]);
  useEffect(() => { let key = '', wait = 0; return ui.world.onTick((dt) => { if ((wait -= dt) > 0) return; wait = 0.2; const l = lost(), k = JSON.stringify(l); if (k !== key) { key = k; set(l); } }); }, []);
  return <>{list.map((o) => <div key={o.id} class={`finder ${o.side}`} style={{ transform: `translateY(${o.y}px)` }}><Button onTap={() => go(o.id)} aria-label={`${josa(game.panda(o.id).name, '이/가')} 있는 곳 보기`}><PandaFace id={o.id} size={FIND.size - 10} /></Button></div>)}</>;
}
