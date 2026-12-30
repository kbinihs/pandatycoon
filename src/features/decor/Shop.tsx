// Shop.tsx — 가게 창과, 자리를 고르는 동안의 작은 마을 지도
import { useEffect, useReducer, useState } from 'preact/hooks';
import { Button, game, getItem, Icon, PRICE, SLOTS, Tray, ui, useGame, Window, WORLD } from '../../kit';
import { sfx } from '../play/share';
import { buy, changeRoof, choosePlace, placing, put, putAway, stateOf } from './place';
import { isRoof, slotOf, type GoodId } from './rules';

export const LINES: Record<GoodId, [name: string, line: string]> = {
  fence: ['울타리', '뒤에 숨었다가 까꿍 해요'], flowers: ['꽃밭', '꽃 냄새를 맡고 뒹굴어요'], lantern: ['등불', '해가 지면 환하게 켜져요'], hammock: ['해먹', '누워서 흔들흔들 쉬어요'], swing: ['그네', '발을 굴러 높이 올라가요'], pond: ['연못', '첨벙첨벙 물놀이를 해요'], slide: ['미끄럼틀', '올라가서 슝 내려와요'],
  'roof-blue': ['하늘색 지붕', '집 지붕을 하늘색으로 칠해요'], 'roof-green': ['풀색 지붕', '집 지붕을 풀색으로 칠해요'], 'roof-plum': ['보라색 지붕', '집 지붕을 보라색으로 칠해요'],
};
const usePlacing = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); placing.subs.add(g); return () => { placing.subs.delete(g); }; }, []); return placing.id; };
const Leaves = ({ n, dim }: { n: number; dim?: boolean }) => <span class={`cost ${dim ? 'dim' : ''}`}><Icon id="leaf" size={24} />{n}</span>;

export function Shop({ close }: { close(): void }) {
  useGame(); const busy = usePlacing(), [open, setOpen] = useState<GoodId | null>(null), [short, setShort] = useState(false), w = ui.world; if (busy) return null;
  const goods = Object.keys(LINES) as GoodId[], tag = (id: GoodId) => { const s = stateOf(id); return s === 'placed' ? <span class="cost have">{isRoof(id) ? '칠했어요' : '놓았어요'}</span> : s === 'home' ? <span class="cost have">있어요</span> : <Leaves n={PRICE[id]} dim={s === 'short'} />; };
  if (!open) return <Window title="꾸미기 가게" close={close} class="shop"><p class="purse"><Leaves n={game.state.leaves} /></p><div class="goods">{goods.map((id) => <Button key={id} class={`good ${stateOf(id)}`} aria-label={LINES[id][0]} onTap={() => { setShort(false); setOpen(id); }}><Icon id={id} size={70} /><span>{LINES[id][0]}</span>{tag(id)}</Button>)}</div></Window>;
  const s = stateOf(open), [name, line] = LINES[open], roof = isRoof(open), use = () => { if (roof) changeRoof(w, open); else choosePlace(w, open); };
  return <Window title={name} close={close} class="shop one"><div class="big"><Icon id={open} size={190} /></div><p key={String(short)} class={short ? 'soon' : ''}>{short ? '잎을 더 모으면 살 수 있어요' : line}</p><div class="acts">
    {(s === 'buy' || s === 'short') && <Button class={`wide ${s === 'short' ? 'soft' : ''}`} onTap={() => { if (buy(open)) use(); else { sfx('nope'); setShort(true); } }}><Icon id="leaf" size={30} />{PRICE[open]}개로 사기</Button>}
    {s === 'home' && <Button class="wide" onTap={use}>{roof ? '칠하기' : '놓기'}</Button>}
    {s === 'placed' && (roof ? <Button class="wide" onTap={() => changeRoof(w, null)}>빨간 지붕으로 돌아가기</Button> : <><Button class="wide" onTap={use}>옮기기</Button><Button class="wide soft" onTap={() => { putAway(open); setOpen(null); }}>치우기</Button></>)}
    <Button class="soft back" onTap={() => setOpen(null)}>다른 것 보기</Button></div></Window>;
}
/** 세로 화면에서는 마을이 다 안 보이므로 작은 지도에서도 자리를 고른다 */
export function MiniMap({ close }: { close(): void }) {
  useGame(); const id = usePlacing(), w = ui.world; if (!id) return null; const here = slotOf(game.state.placed, id);
  if (!w.camera.pannable) return <Tray><Button class="soft" onTap={close}>그만두기</Button></Tray>;
  return <Tray><div class="map" role="group" aria-label="자리 고르기"><i class="map-house"><Icon id={game.state.placed.roof ?? 'roof-red'} size={64} /></i>{SLOTS.map((s) => { const cur = game.state.placed[s.id], def = cur ? getItem(cur) : null; return <Button key={s.id} class={`spot ${def ? 'taken' : ''}`} disabled={s.id === here} aria-label={`${SLOTS.indexOf(s) + 1}번 자리${def ? ` ${def.label}` : ''}`} onTap={() => put(w, s)}><Icon id={def?.icon ?? id} size={38} /></Button>; }).map((b, i) => <span key={SLOTS[i].id} class={`pin ${SLOTS[i].row}`} style={{ left: `${Math.min(91, Math.max(9, (SLOTS[i].x / WORLD.w) * 100))}%` }}>{b}</span>)}</div></Tray>;
}
