// naming.tsx — 새로 태어난 쌍둥이의 이름을 아이가 짓는다. 비워 두면 마련해 둔 이름으로 부른다.
import { useState } from 'preact/hooks';
import { bus, game, josa, PandaFace, tapSound, Typing, ui, type PandaRecord } from '../../kit';
import './life.css';

const waiting = () => game.family.filter((p) => p.unnamed);
function Form({ close }: { close(): void }) {
  const [list] = useState(waiting), [i, setI] = useState(0), [text, setText] = useState(''), baby = list[i]; if (!baby) return null;
  const done = () => { (document.activeElement as HTMLElement | null)?.blur(); tapSound(); game.rename(baby.id, text.trim() || baby.name); bus.emit('sfx', { name: 'found' }); setText(''); if (i + 1 < list.length) setI(i + 1); else close(); };
  return <Typing class="shade naming"><form class="window ask" key={baby.id} onSubmit={(e) => { e.preventDefault(); done(); }}>
    <Faces list={list} now={baby} /><h2>{i ? '이 아기는 뭐라고 부를까요?' : '아기 이름을 지어 주세요'}</h2>
    <input class="name" type="text" value={text} maxLength={8} placeholder={baby.name} autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="done" aria-label="아기 이름" onInput={(e) => setText(e.currentTarget.value)} />
    <p class="preview">{text.trim() ? `내 이름은 ${josa(text.trim().slice(0, 8), '이에요/예요')}!` : `비워 두면 ${josa(baby.name, '이에요/예요')}`}</p><button type="submit" class="btn wide">다 됐어요</button>
  </form></Typing>;
}
/** 둘을 나란히 보여 주고, 지금 이름을 짓는 아기를 크게 */
const Faces = ({ list, now }: { list: PandaRecord[]; now: PandaRecord }) => <div class="naming-faces">{list.map((p) => <span key={p.id} class={p === now ? 'on' : ''}><PandaFace id={p.id} size={116} expr={p === now ? 'happy' : 'calm'} /></span>)}</div>;

let asking: Promise<void> | null = null;
/** 이름 없는 아기가 있으면 차례로 묻는다. 다 지으면 끝난다. 이미 묻는 중이면 그것을 함께 기다린다 */
export function askNames(): Promise<void> { return (asking ??= waiting().length ? new Promise<void>((ok) => { ui.scene((close) => <Form close={() => { close(); asking = null; ok(); }} />); }) : null) ?? Promise.resolve(); }
