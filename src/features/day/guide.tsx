// guide.tsx — 무엇을 하면 되는지 손가락 그림으로 보여 주기. 버튼이든 판다든 지금 눌러야 할 것을 찾아 가리킨다.
import { useEffect, useRef } from 'preact/hooks';
import { CLOCK, game, Icon, PandaFace, registry, ui, useUi, type Actor, type PandaId, type World } from '../../kit';
import { iconOf, KINDS, pickOf, type Wish } from './rules';
import { live, save, useLive } from './store';
import { wishText } from './words';

interface Aim { x: number; y: number; how: 'tap' | 'rub' }
const middle = (el: Element): Aim => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, how: 'tap' }; };
const toolOf = (w: Wish) => { const want = KINDS[w.what].tool; return want ? registry.tools.find((t) => t.id === want) : undefined; };
export const toolButton = (w: Wish) => { const t = toolOf(w); return t ? document.querySelectorAll('.tools .tool')[registry.tools.indexOf(t)] ?? null : null; };
const trayButton = (w: Wish) => { const p = pickOf(w); return p ? [...document.querySelectorAll('.tray button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim() === p) : undefined; };
const RUB = ['pet', 'spot', 'brush', 'twins'];
/** 가리킬 판다: 부탁한 판다. 정해지지 않았으면 화면에 보이는 것 가운데 첫째가 먼저 */
function pandaFor(q: Wish, w: World): Actor | null {
  const seen = w.actors.filter((a) => !a.hidden && !a.carrier && w.camera.sees(a.head.x, 44)); if (q.what === 'twins') return seen.find((a) => a.id === 'gom' || a.id === 'hu') ?? null;
  const left = q.who.filter((p) => !q.got.includes(p)); if (left.length) return seen.find((a) => left.includes(a.id)) ?? null; const by = seen.find((a) => a.id === q.by); if (by) return by;
  const up = seen.filter((a) => !a.newborn); return up.find((a) => a.id === 'first') ?? up.sort((a, b) => Math.abs(a.x - w.camera.x) - Math.abs(b.x - w.camera.x))[0] ?? null;
}
/** 지금 가리킬 곳. 도구가 아직 없으면 null */
function aim(q: Wish): Aim | null {
  const w = ui.world, tool = toolOf(q); if (KINDS[q.what].tool && !tool) return null;
  if (tool && ui.tool !== tool.id) { const b = toolButton(q); return b ? middle(b) : null; } if (tool?.window) return null; // 가게가 열렸으면 고르는 것은 아이가
  const inTray = tool && trayButton(q); if (inTray && inTray.getAttribute('aria-pressed') !== 'true' && !inTray.classList.contains('on')) return middle(inTray);
  if (q.what === 'hug' || q.what === 'lull') { const b = [...document.querySelectorAll('.btn.hug')].find((o) => o.textContent?.includes('안아')); if (b) return middle(b); }
  if (q.what === 'clean') { const m = w.entities.filter((e) => e.kind === 'mess' && !e.gone && w.camera.sees(e.x, 44) && !w.actorAt(e.x, e.y - 14))[0]; if (!m) return null; const p = w.camera.toScreen(m.x, m.y - 18); return { ...p, how: 'tap' }; }
  const a = pandaFor(q, w); if (!a) return null; const h = a.head, p = w.camera.toScreen(h.x, h.y + h.r * (RUB.includes(q.what) ? -0.8 : 0.35)); return { ...p, how: RUB.includes(q.what) ? 'rub' : 'tap' };
}
function Hand({ at, id: key }: { /** 지금 가리킬 곳 */ at(): Aim | null; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0, x = NaN, y = NaN; const step = () => { id = requestAnimationFrame(step); const el = ref.current; if (!el) return; const q = ui.quiet || ui.scenes.length ? null : at(); if (!q) { el.style.opacity = '0'; return; } if (Number.isNaN(x) || Math.hypot(q.x - x, q.y - y) > 700) { x = q.x; y = q.y; } x += (q.x - x) * 0.16; y += (q.y - y) * 0.16; el.style.opacity = '1'; el.style.transform = `translate(${x}px, ${y}px)`; el.className = `day-hand ${q.how} ${q.y > innerHeight - 130 ? 'down' : ''}`; }; step(); return () => cancelAnimationFrame(id); }, [key]);
  return <div ref={ref} class="day-hand" aria-hidden><i class="day-ring" /><span><Icon id="day-point" size={82} /></span></div>;
}
/** 부탁을 그림과 한 문장으로: 누가 → 도구 → 무엇을. 첫날은 도구 → 무엇을 → 판다 */
function Card({ w }: { w: Wish }) {
  const tool = toolOf(w), icon = iconOf(w), via = tool && tool.icon !== icon && <><Icon id={tool.icon} size={46} /><Arrow /></>, all = w.who.length > 1;
  return <div class="day-card-hint" role="status"><div>{w.by ? <><PandaFace id={w.by} size={60} expr="happy" key={w.by} /><Arrow />{via}<Icon id={icon} size={58} /></> : <>{via}<Icon id={icon} size={58} /><Arrow /><Icon id={all ? 'day-all' : w.what === 'twins' ? 'day-twins' : 'day-face'} size={54} /></>}</div><p>{wishText(w, (id: PandaId) => game.panda(id).name)}</p></div>;
}
const Arrow = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#d99a72" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden><path d="M4 12h15M13 6l6 6-6 6" /></svg>;
/** 처음 한 번: 시계를 가리키다가 빠르기 버튼으로 옮겨 간다 */
const atClock = (): Aim | null => { const el = [...document.querySelectorAll(live.tip > CLOCK.tip - CLOCK.tipTurn ? '.day-clock' : '.day-speed, .day-speeds.row .btn:nth-child(2)')].find((e) => e.getBoundingClientRect().width > 0); return el ? middle(el) : null; };
const ClockTip = () => <><Hand id="clock" at={atClock} /><div class="day-card-hint tip" role="status"><div><Icon id="sun" size={50} /><Arrow /><Icon id="day-moon" size={46} /></div><p>시계를 누르면 하루를 빨리 가게 할 수 있어요</p></div></>;
export function Guide() { useLive(); const u = useUi(), h = live.hint, w = h && save.get().tasks.find((t) => t.id === h.task); if (live.tip > 0 && !live.card && !u.quiet) return <ClockTip />; if (!h || !w || u.quiet) return null; return <><Hand key={h.task} id={w.id} at={() => aim(w)} />{h.card && !u.toast && <Card w={w} />}</>; }
