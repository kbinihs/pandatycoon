// clock.tsx — 위쪽의 작은 하늘과 하루의 빠르기. 며칠째 몇 시인지를 해와 달로 보여 준다. 누르면 다음 일을 알려 주는 카드가 뜬다.
import { Button, CLOCK, game, Icon, useGame, useUi } from '../../kit';
import type { Flow } from './flow';
import { live, changed, save, useLive } from './store';
import { clockOf, daysToNews, newsSoon, nextText, nowText, sunAt, type Clock } from './time';

const W = 84, H = 46, spot = (at: number) => ({ x: 9 + at * (W - 18), y: 37 - Math.sin(Math.PI * at) * 25 });
/** 하늘 그림. 해가 시각을 따라 하늘을 건넌다. 점은 새 부탁이 오는 시각이고, 이미 온 것은 색이 찬다 */
function Sky({ clock, wave }: { clock: Clock; wave: number }) {
  const { x, y } = spot(clock.at), h = clock.sky, night = h === 'night';
  return <svg class={`day-sky ${h}`} viewBox={`0 0 ${W} ${H}`} aria-hidden>
    <rect class="air" width={W} height={H} />
    {night ? <><path d="M46 9a12 12 0 1 0 9 19 10 10 0 0 1-9-19z" fill="#fce9a8" />{[[14, 14, 1.7], [26, 8, 1.2], [70, 12, 1.8], [62, 26, 1.2], [20, 28, 1.3]].map(([a, b, r]) => <circle key={a} cx={a} cy={b} r={r} fill="#fff6cf" />)}</> : <>
      <path d={`M${Array.from({ length: 21 }, (_, i) => { const p = spot(i / 20); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('L')}`} fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.6" stroke-dasharray="1.5 3.2" stroke-linecap="round" />
      {CLOCK.wishes.slice(1).map((w) => { const at = sunAt(w), p = spot(at); return <circle key={w} cx={p.x} cy={p.y} r="3.1" fill={w <= wave || at <= clock.at ? '#ee8d6c' : '#fffdf6'} stroke="rgba(150,110,90,.45)" stroke-width="1" />; })}
      <g class="sun" style={{ transform: `translate(${x}px, ${y}px)` }}><circle r="10.5" fill="rgba(255,238,170,.55)" /><circle r="7.2" fill={h === 'evening' ? '#f5855a' : '#ffc83e'} stroke="#fff6d8" stroke-width="1.4" /></g></>}
    <path class="hill" d={`M0 ${H}V39Q16 30 34 38T${W} 35V${H}z`} />
  </svg>;
}
const useNow = () => { useGame(); useLive(); const s = save.get(); return { s, clock: clockOf(s.hour, s.phase), now: nowText(s.hour, s.phase) }; };
export function ClockButton() {
  const { s, clock, now } = useNow(), day = game.day; if (!day) return null;
  return <Button class={`day-clock ${clock.sky}`} aria-label={`${day}일째 ${now}, 하루 보기`} onTap={() => { live.card = !live.card; live.hint = null; changed(); }}><Sky clock={clock} wave={s.wave} /><b>{day}<small>일째</small><i>{now}</i></b></Button>;
}

// ---------- 하루의 빠르기 ----------
/** 빠를수록 많아지는 세모와 몇 배인지 */
const Pace = ({ n }: { n: number }) => { const k = CLOCK.speeds.indexOf(n) + 1; return <><svg viewBox={`0 0 ${k * 11 + 3} 16`} width={k * 11 + 3} height="16" aria-hidden>{Array.from({ length: k }, (_, i) => <path key={i} d={`M${i * 11 + 2.5} 2.5v11l9-5.5z`} fill="currentColor" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" />)}</svg><span>{n}배</span></>; };
const Choices = ({ flow, class: cls = '' }: { flow: Flow; class?: string }) => { const { s } = useNow(); return <div class={`day-speeds ${cls}`} role="group" aria-label="하루의 빠르기">{CLOCK.speeds.map((n) => <Button key={n} class={s.speed === n ? 'on' : ''} aria-pressed={s.speed === n} aria-label={`${n}배 빠르기`} onTap={() => flow.setSpeed(n)}><Pace n={n} /></Button>)}</div>; };
/** 위쪽에 늘 있는 빠르기. 넓은 화면은 셋을 나란히, 좁은 화면은 누를 때마다 1 → 2 → 4 로 도는 버튼 하나(day.css 가 하나만 보여 준다). 밤에는 시계가 멈추므로 없다 */
export function Speeds({ flow }: { flow: Flow }) {
  const { s } = useNow(), l = CLOCK.speeds, next = l[(l.indexOf(s.speed) + 1) % l.length]; if (!game.day || s.phase === 'night') return null;
  return <><Choices flow={flow} class="row" /><Button class={`day-speed ${s.speed > 1 ? 'on' : ''}`} aria-label={`하루 빠르기 ${s.speed}배, 누르면 ${next}배`} onTap={() => flow.setSpeed(next)}><Pace n={s.speed} /></Button></>;
}
/** 밤 화면과 카드의 버튼. 몇 번이든 누를 수 있다 */
export const MorningButton = ({ flow, class: cls = '' }: { flow: Flow; class?: string }) => <Button class={`wide ${cls}`} onTap={() => flow.morning()}><Icon id="sun" size={36} />다음 날 아침으로</Button>;

/** 하늘을 누르면 뜨는 카드 */
export function DayCard({ flow }: { flow: Flow }) {
  const { s, clock, now } = useNow(), u = useUi(), left = daysToNews(game.day); if (!live.card || u.quiet) return null; const close = () => { live.card = false; changed(); };
  return <div class="shade day-shade" onClick={(e) => { if (e.target === e.currentTarget) close(); }}><section class="window day-now" role="dialog" aria-label="오늘 하루">
    <Button class="close" onTap={close} aria-label="닫기">✕</Button><p class="day-home">{game.state.keeper}의 판다 마을</p>
    <div class="day-look"><Sky clock={clock} wave={s.wave} /><h2>{game.day}일째 {now}</h2></div>
    <p class="day-next">{nextText(s)}</p>{left && <p class="day-soon"><Icon id="star" size={30} />{newsSoon(left)}</p>}
    {s.phase === 'night' ? <MorningButton flow={flow} /> : <Choices flow={flow} />}
  </section></div>;
}
