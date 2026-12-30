// room.tsx — 보호자 메뉴의 '소리 들어 보기'. 게임의 소리를 모두 눌러 듣고, 대나무 먹는 소리를 고른다.
import { Button, defineSlice, FOODS, game, ui, useGame, Window } from '../../kit';
import { BAMBOO, BAMBOO_FIRST } from './eating';
import type { Player } from './player';
import { LABEL, RECIPES } from './recipes';
import './sound.css';

export const save = defineSlice('sound', { initial: () => ({ /** 고른 대나무 소리 1~3 */ bamboo: BAMBOO_FIRST as number }) });
/** 들어 볼 소리에 버튼 소리가 겹치지 않게, 소리 없는 버튼을 쓴다 */
const Hear = ({ label, note, on, go }: { label: string; note?: string; on?: boolean; go(): void }) => <button type="button" class={`btn ${on ? 'on' : ''}`} aria-pressed={on} onClick={go}><span>{label}</span>{note && <small>{note}</small>}</button>;

function Room({ close, player }: { close(): void; player: Player }) {
  const g = useGame(), mine = save.get().bamboo;
  return <Window title="소리 들어 보기" class="sound-room" close={close}>
    {!g.state.sound && <div class="off"><span>소리가 꺼져 있어요</span><Button onTap={() => { game.change((s) => { s.sound = true; }); player.wake(); }}>소리 켜기</Button></div>}
    <h3>대나무 먹는 소리</h3><p>고른 소리로 대나무를 먹어요.</p>
    <div class="three">{BAMBOO.map((b) => <Hear key={b.id} label={b.label} note={b.note} on={mine === b.id} go={() => { save.change((d) => { d.bamboo = b.id; }); player.meal('bamboo'); }} />)}</div>
    <h3>다른 먹이</h3><div class="many">{FOODS.filter((f) => f.id !== 'bamboo').map((f) => <Hear key={f.id} label={f.label} go={() => player.meal(f.id)} />)}</div>
    <h3>그 밖의 소리</h3><div class="many">{Object.keys(RECIPES).map((k) => <Hear key={k} label={LABEL[k] ?? k} go={() => player.play(k)} />)}</div>
  </Window>;
}
/** 보호자 메뉴의 한 줄 */
export const SoundRow = ({ close, player }: { close(): void; player: Player }) => <><span>효과음</span><Button class="soft" onTap={() => { close(); ui.scene((done) => <Room close={done} player={player} />); }}>소리 들어 보기</Button></>;
