// guide.tsx — 무엇을 하면 되는지 손가락 그림으로 보여 주기. 버튼이든 판다든 지금 눌러야 할 것을 찾아 가리킨다.
import { useEffect, useRef } from 'preact/hooks';
import { Icon, registry, ui, useUi, type Actor, type World } from '../../kit';
import { TASKS, type TaskId } from './rules';
import { live, useLive } from './store';

interface Aim { x: number; y: number; how: 'tap' | 'rub' }
const ORDER = { food: 10, play: 20, care: 30 } as const;
const middle = (el: Element): Aim => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, how: 'tap' }; };
const toolOf = (task: TaskId) => { const want = TASKS[task].tool; return want ? registry.tools.find((t) => t.id === want) ?? registry.tools.find((t) => t.order === ORDER[want]) : undefined; };
export const toolButton = (task: TaskId) => { const t = toolOf(task); return t ? document.querySelectorAll('.tools .tool')[registry.tools.indexOf(t)] ?? null : null; };
const trayButton = (task: TaskId) => { const p = TASKS[task].pick; return p ? [...document.querySelectorAll('.tray button')].find((b) => p.test(`${b.getAttribute('aria-label') ?? ''} ${b.textContent ?? ''}`)) : undefined; };
/** 가리킬 판다: 화면에 보이는 것 가운데 첫째가 먼저 */
function pandaFor(task: TaskId, w: World): Actor | null {
  const seen = w.actors.filter((a) => !a.hidden && !a.carrier && w.camera.sees(a.head.x, 44)); if (task === 'twins') return seen.find((a) => a.id === 'gom' || a.id === 'hu') ?? null;
  const up = seen.filter((a) => !a.newborn); return up.find((a) => a.id === 'first') ?? up.sort((a, b) => Math.abs(a.x - w.camera.x) - Math.abs(b.x - w.camera.x))[0] ?? null;
}
/** 지금 가리킬 곳. 도구가 아직 없으면 null */
export function aim(task: TaskId): Aim | null {
  const w = ui.world, tool = toolOf(task); if (TASKS[task].tool && !tool) return null;
  if (tool && ui.tool !== tool.id) { const b = toolButton(task); return b ? middle(b) : null; }
  const inTray = tool && trayButton(task); if (inTray && inTray.getAttribute('aria-pressed') !== 'true' && !inTray.classList.contains('on')) return middle(inTray);
  if (task === 'hug') { const b = document.querySelector('.btn.hug'); if (b) return middle(b); }
  if (task === 'clean') { const m = w.entities.filter((e) => e.kind === 'mess' && !e.gone && w.camera.sees(e.x, 44) && !w.actorAt(e.x, e.y - 14))[0]; if (!m) return null; const p = w.camera.toScreen(m.x, m.y - 18); return { ...p, how: 'tap' }; }
  const a = pandaFor(task, w); if (!a) return null; const h = a.head, p = w.camera.toScreen(h.x, h.y + h.r * (task === 'pet' ? -0.7 : 0.35)); return { ...p, how: task === 'pet' || task === 'brush' || task === 'twins' ? 'rub' : 'tap' };
}
function Hand({ task }: { task: TaskId }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0, x = NaN, y = NaN; const step = () => { id = requestAnimationFrame(step); const el = ref.current; if (!el) return; const q = ui.quiet || ui.scenes.length ? null : aim(task); if (!q) { el.style.opacity = '0'; return; } if (Number.isNaN(x) || Math.hypot(q.x - x, q.y - y) > 700) { x = q.x; y = q.y; } x += (q.x - x) * 0.16; y += (q.y - y) * 0.16; el.style.opacity = '1'; el.style.transform = `translate(${x}px, ${y}px)`; el.className = `day-hand ${q.how} ${q.y > innerHeight - 130 ? 'down' : ''}`; }; step(); return () => cancelAnimationFrame(id); }, [task]);
  return <div ref={ref} class="day-hand" aria-hidden><i class="day-ring" /><span><Icon id="day-point" size={82} /></span></div>;
}
/** 할 일을 그림으로: 도구 → 판다 */
function Card({ task }: { task: TaskId }) { const t = TASKS[task], tool = toolOf(task); return <div class="day-card-hint" role="status"><div>{tool && tool.icon !== t.icon && <><Icon id={tool.icon} size={46} /><Arrow /></>}<Icon id={t.icon} size={58} /><Arrow /><Icon id={task === 'twins' ? 'day-twins' : 'day-face'} size={54} /></div><p>{t.hint}</p></div>; }
const Arrow = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#d99a72" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden><path d="M4 12h15M13 6l6 6-6 6" /></svg>;
export function Guide() { useLive(); const u = useUi(), h = live.hint; if (!h || u.quiet) return null; return <><Hand key={h.task} task={h.task} />{h.card && !u.toast && <Card task={h.task} />}</>; }
