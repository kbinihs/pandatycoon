// stamps.tsx — 위쪽의 오늘의 부탁 네 개. 누가(얼굴) 무엇을(그림) 바라는지 보여 주고, 들어주면 도장이 찍힌다.
import { useEffect, useRef } from 'preact/hooks';
import { Button, game, Icon, PandaFace, ui, useGame, Follow, type PandaId } from '../../kit';
import { MorningButton } from './clock';
import type { Flow } from './flow';
import { toolButton } from './guide';
import { iconOf, type Wish } from './rules';
import { changed, live, save, useLive } from './store';
import { finished, FREE } from './time';
import { doneText, wishText } from './words';

const nameOf = (id: PandaId) => game.panda(id).name;
const bounce = (el: Element | null) => el?.animate([{ transform: 'none' }, { transform: 'translateY(-14px) scale(1.12)' }, { transform: 'none' }, { transform: 'translateY(-6px) scale(1.05)' }, { transform: 'none' }], { duration: 760, iterations: 3, easing: 'ease-in-out' });
function Slot({ w, flow }: { w: Wish; flow: Flow }) {
  const l = useLive(), done = l.shown.has(w.id), fresh = l.fresh === w.id, ref = useRef<HTMLSpanElement>(null), all = w.who.length > 1;
  const tap = () => { if (done) { bounceOnce(ref.current); ui.say(doneText(w, nameOf)); return; } flow.hint(w.id); bounce(toolButton(w)); };
  return <span ref={ref} class={`day-slot ${w.by || all ? 'who' : ''} ${done ? 'done' : ''} ${fresh ? 'fresh' : ''} ${l.hint?.task === w.id ? 'now' : ''}`}><Button onTap={tap} aria-label={done ? `${doneText(w, nameOf)} (도장 찍음)` : wishText(w, nameOf)}>
    {w.by && <PandaFace id={w.by} size={42} />}{all && <Icon id="day-all" size={38} />}<Icon id={iconOf(w)} size={w.by || all ? 34 : 40} />{all && !done && <em aria-hidden>{w.who.map((p) => <i key={p} class={w.got.includes(p) ? 'on' : ''} />)}</em>}{done && <i class="day-seal"><Icon id="day-seal" size={54} /></i>}</Button></span>;
}
const bounceOnce = (el: Element | null) => el?.animate([{ transform: 'none' }, { transform: 'scale(1.18) rotate(6deg)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
/** 오늘 올 부탁을 모두 들어주면 도장 자리에 그 말이, 밤에 일기를 덮고 나면 "다음 날 아침으로" 버튼이 온다 */
export function Stamps({ flow }: { flow: Flow }) {
  useGame(); const l = useLive(), s = save.get(); if (!s.tasks.length) return null; if (s.phase === 'night' && s.read === s.day) return <MorningButton flow={flow} class="day-dawn" />;
  if (finished(s) && !l.gift && l.shown.size >= s.tasks.length) return <Button class="day-free" onTap={() => { live.card = true; live.hint = null; changed(); }}><Icon id="day-seal" size={44} /><span>{FREE}</span></Button>; // 누르면 빠르기를 고르는 카드
  return <div class={`day-stamps ${l.fresh ? 'thud-' + l.shown.size : ''} ${l.shown.size >= s.tasks.length ? 'all' : ''}`} role="group" aria-label="오늘의 부탁">{s.tasks.map((t) => <Slot key={s.day + t.id} w={t} flow={flow} />)}</div>;
}

/** 선물 상자 아래의 버튼, 위로 날아가는 잎 */
export function GiftLayer({ flow }: { flow: Flow }) {
  const l = useLive(), g = l.gift; return <>{g && g.landed && !g.open && <Follow key="gift" at={() => { const c = ui.world.camera; return live.gift && { x: live.gift.x, y: Math.min(live.gift.y + 76 / c.zoom, c.toWorld(0, c.h - c.bar - 10).y) }; }} floor={60}><Button class="day-openit" onTap={() => flow.openGift()}><Icon id="day-gift" size={42} />열어 보기</Button></Follow>}{l.fly && <Leaves key={l.fly.key} x={l.fly.x} y={l.fly.y} n={l.fly.n} />}</>;
}
function Leaves({ x, y, n }: { x: number; y: number; n: number }) {
  const mid = (n - 1) / 2;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { // 잎 개수 표시가 있는 곳으로 하나씩
    const el = ref.current!, chip = document.querySelector('.top .right .chip'), b = chip?.getBoundingClientRect(), tx = b ? b.left + 27 : innerWidth - 40, ty = b ? b.top + 26 : 40; [...el.children].forEach((c, i) => { const mx = x + (i - mid) * 46, my = y - 130 - (i % 2) * 34; c.animate([{ transform: `translate(${x}px,${y}px) scale(.3)`, opacity: 0 }, { transform: `translate(${mx}px,${my}px) scale(1.15) rotate(${(i - mid) * 14}deg)`, opacity: 1, offset: 0.36, easing: 'ease-in' }, { transform: `translate(${tx}px,${ty}px) scale(.6)`, opacity: 1, offset: 0.97 }, { transform: `translate(${tx}px,${ty}px) scale(.4)`, opacity: 0 }], { duration: 980 + i * 130, easing: 'ease-out', fill: 'both' }); });
    const t = setTimeout(() => chip?.animate([{ transform: 'none' }, { transform: 'scale(1.2)' }, { transform: 'none' }], { duration: 240, iterations: 3 }), 930); return () => clearTimeout(t);
  }, []); return <div ref={ref} class="day-leaves" aria-hidden>{Array.from({ length: n }, (_, i) => <span key={i}><Icon id="leaf" size={56} /></span>)}</div>;
}
