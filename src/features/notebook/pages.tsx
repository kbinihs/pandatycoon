// pages.tsx — 판다별 쪽에 들어가는 것들: 이름표, 찾아낸 좋아하는 것, 처음 한 일
import { useEffect, useState } from 'preact/hooks';
import { Button, FAMILY, game, getItem, hasProp, Icon, PandaFace, useGame, type PandaId } from '../../kit';
import { favorites, firsts, type Fav } from './rules';

/** 이름표: 얼굴, 이름, 한마디 */
export function NameTag({ panda }: { panda: PandaId }) {
  useGame(); const rec = game.panda(panda), [edit, setEdit] = useState(false), [text, setText] = useState(rec.name); useEffect(() => { setEdit(false); setText(rec.name); }, [panda, rec.name]);
  const done = () => { game.rename(panda, text); setEdit(false); };
  return <div class="nametag"><PandaFace id={panda} size={132} expr="happy" key={panda} /><div>
    {edit ? <form onSubmit={(e) => { e.preventDefault(); done(); }}><input class="name" value={text} maxLength={8} aria-label="판다 이름" autoFocus onInput={(e) => setText(e.currentTarget.value)} /><Button class="ok" onTap={done} disabled={!text.trim()}>다 됐어요</Button></form>
      : <h3>{rec.name}<Button class="pen" onTap={() => setEdit(true)} aria-label="이름 바꾸기"><Icon id="pencil" size={34} /></Button></h3>}
    <p>{FAMILY.find((m) => m.id === panda)!.about}</p></div></div>;
}
/** 놀이기구처럼 다른 기능이 찾아낸 것은 물건 목록에서 그림과 이름을 빌린다 */
const known = (f: Fav): Fav => { if (f.label) return f; const item = getItem(f.icon!); return { ...f, icon: item?.icon ?? (hasProp(f.icon!) ? f.icon : 'heart'), label: item?.label ?? '좋아하는 것' }; };
/** 찾아낸 좋아하는 것. 못 찾은 것은 물음표 */
export function Favorites({ panda }: { panda: PandaId }) {
  useGame(); return <ul class="favs">{favorites(panda, game.panda(panda).found).map(known).map((f) => <li key={f.key} class={f.icon ? '' : 'yet'}>{f.icon ? <Icon id={f.icon} size={50} /> : <b>?</b>}<span>{f.label}</span></li>)}</ul>;
}
/** 처음 한 일 */
export function Firsts({ panda }: { panda: PandaId }) {
  useGame(); const list = firsts(panda, game.state.milestones, (id) => game.panda(id).name); return list.length ? <ol class="firsts">{list.map((m) => <li key={m.id}><b>{m.day}일째</b><span>{m.text}</span></li>)}</ol> : <p class="soon">곧 멋진 일이 생길 거예요</p>;
}
