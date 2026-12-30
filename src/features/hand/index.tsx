// 손 — 첫 번째 기능. 톡 누르기, 쓰다듬기, 안아 주기. 새 기능을 만들 때 이 폴더를 본보기로 삼는다.
import { useEffect, useReducer } from 'preact/hooks';
import { Button, Follow, Icon, registerFeature, type Actor, type World } from '../../kit';
import { Hug } from './hug';
import { HandTouch } from './touch';

let hand: HandTouch | null = null, hug: Hug | null = null; const subs = new Set<() => void>(), changed = () => { for (const f of [...subs]) f(); };
const useHand = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); return () => { subs.delete(g); }; }, []); };

function HugLayer() {
  useHand(); if (!hand || !hug) return null; const h = hug, a = hand.chosen;
  if (h.actor) return h.phase === 'hold' ? <><p class="hint">{h.asleep ? '쉿, 품에서 잠들었어요' : '톡톡 토닥여 보세요'}</p><Button class="wide bottom" onTap={() => h.stop()}>{h.asleep ? '살살 눕혀 주기' : '내려 주기'}</Button></> : null;
  if (!a || a.carrier) return null; const at = () => (a.hidden ? null : { x: a.x, y: a.y - a.lift }); // 발밑에 떠야 얼굴을 가리지 않는다
  return <Follow key={a.id} at={at} dy={74} margin={78} floor={126}><Button class="hug" onTap={() => start(a)}><Icon id="hug" size={46} />안아 주기</Button></Follow>;
}
function start(a: Actor) { hand?.choose(null); hug?.start(a); }

registerFeature({
  id: 'hand',
  setup(w: World) { hug = new Hug(w, changed); hand = new HandTouch(w, start, (a) => hug!.prepare(a), changed); },
  overlays: [{ id: 'hug', view: HugLayer }],
});
