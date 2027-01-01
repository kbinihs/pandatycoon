// finder.tsx — 화면 밖에 있는 판다를 찾아 주는 얼굴 버튼. 도구 줄 곁 정해진 자리에, 왼쪽에 있는 판다는 왼쪽에 오른쪽은 오른쪽에 나란히 놓인다. 누르면 그 판다 쪽으로 화면이 옮겨 간다.
import { useEffect, useState } from 'preact/hooks';
import { Button, FIND, game, josa, PandaFace, PRIO, ui, useUi, type Actor, type PandaId } from '../../kit';

interface Lost { left: PandaId[]; right: PandaId[]; /** 화면 아래에서 띄우는 높이(px) */ up: number }
const NONE: Lost = { left: [], right: [], up: 0 };
/** 얼굴이 화면 밖으로 거의 나간 판다들. 순서는 식구 순서라 걸어 다녀도 버튼이 자리를 바꾸지 않는다 */
function lost(): Lost {
  const w = ui.world, c = w.camera; if (!c.pannable || c.closeUp || w.busy || ui.quiet > 0 || ui.scenes.length || !c.bar) return NONE;
  const tool = !!ui.tool; if (tool && w.actors.some((a) => a.brain.prio >= PRIO.asked && c.sees(a.x) && c.toScreen(a.x, a.y).y > c.h - c.bar - FIND.size * 2)) return NONE; // 도구 줄 바로 앞에서 돌봄을 받는 판다를 가리지 않는다
  const out = w.actors.filter((a) => !a.hidden && !a.carrier && !a.newborn && !c.sees(a.head.x, FIND.edge));
  /** 도구를 쓰는 동안에는 가까운 판다 하나씩만. 누르면 그다음 판다가 나온다 */
  const ids = (left: boolean) => { const l = out.filter((a) => a.x < c.x === left), near = tool ? [...l].sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x)).slice(0, 1) : l; return game.family.filter((p) => near.some((a) => a.id === p.id)).map((p) => p.id); }, left = ids(true), right = ids(false);
  // 가로 화면은 도구 줄 양옆의 빈 구석, 세로 화면은 도구 줄(쟁반이 열렸으면 쟁반) 바로 위
  const most = Math.max(left.length, right.length), need = 34 + most * (FIND.size + 4), wide = Math.max(0, ...[...document.querySelectorAll<HTMLElement>('.bottom-bar > *')].map((e) => e.offsetWidth)), beside = c.w > c.h && (c.w - wide) / 2 - 20 > need;
  return { left, right, up: beside ? 0 : Math.round(c.bar + FIND.gap) };
}
function go(id: PandaId) { const w = ui.world, a = w.actor(id) as Actor | null; if (!a) return; w.camera.panTo(a.x); w.touched(a); if (!a.asleep && a.brain.free()) { a.attend(2.6); a.panda.lookAt(0, 0.1, 2.4); a.panda.react(a.temper.active > 0.6 ? 'cheer' : 'wave'); } else a.panda.perk(); }
/** away: 판다에게 할 일을 고르는 중이라 비켜 있어야 할 때 */
export function Finder({ away }: { away: boolean }) {
  useUi(); const [list, set] = useState<Lost>(NONE);
  useEffect(() => { let key = '', wait = 0; return ui.world.onTick((dt) => { if ((wait -= dt) > 0) return; wait = 0.2; const l = lost(), k = JSON.stringify(l); if (k !== key) { key = k; set(l); } }); }, []);
  if (away || ui.world.busy) return null;
  return <>{(['left', 'right'] as const).map((side) => list[side].length > 0 && <nav key={side} class={`finder ${side}`} style={list.up ? { bottom: `${list.up}px` } : undefined}><svg viewBox="0 0 14 24" width="14" height="24" aria-hidden><path d="M11 3 3 12l8 9" /></svg>{list[side].map((id) => <Button key={id} onTap={() => go(id)} aria-label={`${josa(game.panda(id).name, '이/가')} 있는 곳 보기`}><PandaFace id={id} size={FIND.size - 6} /></Button>)}</nav>)}</>;
}
