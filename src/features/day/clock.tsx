// clock.tsx — 위쪽의 작은 하늘. 며칠째인지, 하루가 어디까지 왔는지를 해와 달로 보여 준다. 누르면 다음 일을 알려 주는 카드가 뜨고, 다음 날 아침으로 갈 수 있다.
import { Button, game, Icon, useGame, useUi } from '../../kit';
import type { Flow } from './flow';
import { live, changed, save, sfx, useLive } from './store';
import { clockOf, daysToNews, HOUR, newsSoon, nextText, stampAt, type Clock } from './time';

const W = 84, H = 46, spot = (at: number) => ({ x: 9 + at * (W - 18), y: 37 - Math.sin(Math.PI * at) * 25 });
/** 하늘 그림. 점 네 개는 도장 자리이고, 해가 점을 하나씩 지나간다 */
function Sky({ clock, all, n }: { clock: Clock; all: number; n: number }) {
  const { x, y } = spot(clock.at), h = clock.hour, night = h === 'night';
  return <svg class={`day-sky ${h}`} viewBox={`0 0 ${W} ${H}`} aria-hidden>
    <rect class="air" width={W} height={H} />
    {night ? <><path d="M46 9a12 12 0 1 0 9 19 10 10 0 0 1-9-19z" fill="#fce9a8" />{[[14, 14, 1.7], [26, 8, 1.2], [70, 12, 1.8], [62, 26, 1.2], [20, 28, 1.3]].map(([a, b, r]) => <circle key={a} cx={a} cy={b} r={r} fill="#fff6cf" />)}</> : <>
      <path d={`M${Array.from({ length: 21 }, (_, i) => { const p = spot(i / 20); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('L')}`} fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.6" stroke-dasharray="1.5 3.2" stroke-linecap="round" />
      {Array.from({ length: all }, (_, i) => { const p = spot(stampAt(i + 1, all)); return <circle key={i} cx={p.x} cy={p.y} r="3.1" fill={i < n ? '#ee8d6c' : '#fffdf6'} stroke="rgba(150,110,90,.45)" stroke-width="1" />; })}
      <g class="sun" style={{ transform: `translate(${x}px, ${y}px)` }}><circle r="10.5" fill="rgba(255,238,170,.55)" /><circle r="7.2" fill={h === 'evening' ? '#f5855a' : '#ffc83e'} stroke="#fff6d8" stroke-width="1.4" /></g></>}
    <path class="hill" d={`M0 ${H}V39Q16 30 34 38T${W} 35V${H}z`} />
  </svg>;
}
const useNow = () => { useGame(); const l = useLive(), s = save.get(), all = s.tasks.length || 4, n = Math.min(all, l.shown.size); return { s, all, n, clock: clockOf(s.phase === 'gift' && n < all ? 'care' : s.phase, n, all) }; };
export function ClockButton() {
  const { all, n, clock } = useNow(), day = game.day; if (!day) return null;
  return <Button class={`day-clock ${clock.hour}`} aria-label={`${day}일째 ${HOUR[clock.hour]}, 하루 보기`} onTap={() => { live.card = live.card ? null : 'open'; live.hint = null; changed(); }}><Sky clock={clock} all={all} n={n} /><b>{day}<small>일째</small></b></Button>;
}
/** 넘기기. 부탁이 남았으면 한 번 되묻는다 */
const ask = (flow: Flow) => { if (flow.open.length && save.get().phase === 'care') { live.card = 'ask'; changed(); } else flow.morning(); };
/** 밤 화면에 바로 보이는 버튼 */
export function MorningButton({ flow }: { flow: Flow }) { return flow.maySkip ? <Button class="wide day-dawn" onTap={() => flow.morning()}><Icon id="sun" size={36} />다음 날 아침으로</Button> : <p class="day-dawn-off">내일 아침에 다시 만나요</p>; }

/** 하늘을 누르면 뜨는 카드 */
export function DayCard({ flow }: { flow: Flow }) {
  const { s, all, n, clock } = useNow(), u = useUi(), left = daysToNews(game.day); if (!live.card || u.quiet) return null; const close = () => { live.card = null; changed(); };
  return <div class="shade day-shade" onClick={(e) => { if (e.target === e.currentTarget) close(); }}><section class="window day-now" role="dialog" aria-label="오늘 하루">
    <Button class="close" onTap={close} aria-label="닫기">✕</Button><p class="day-home">{game.state.keeper}의 판다 마을</p>
    <div class="day-look"><Sky clock={clock} all={all} n={n} /><h2>{game.day}일째 {HOUR[clock.hour]}</h2></div>
    {live.card === 'ask' ? <><p class="day-next">부탁이 남았는데 다음 날로 갈까요?</p><div class="day-yesno"><Button class="wide" onTap={() => flow.morning()}>네</Button><Button class="wide soft" onTap={() => { sfx('page'); close(); }}>아니요</Button></div></> : <>
      <p class="day-next">{nextText(s.phase, n, all)}</p>{left && <p class="day-soon"><Icon id="star" size={30} />{newsSoon(left)}</p>}
      <Button class="wide" disabled={!flow.maySkip} onTap={() => ask(flow)}><Icon id="sun" size={34} />다음 날 아침으로</Button></>}
  </section></div>;
}
