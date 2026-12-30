// 수첩 — registry.pages 에 등록된 쪽을 모두 모아 보여 준다. 쪽은 어느 기능이든 등록할 수 있다.
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { box, brush, bus, COLOR, css, defineProp, ellipse, game, Icon, PandaFace, registerFeature, tapSound, useGame, useRegistry, Window, type PandaId } from '../../kit';
import { Favorites, Firsts, NameTag, Neighbors } from './pages';
import './notebook.css';

const C = COLOR;
defineProp('notebook', (g) => { brush(g, 'nb', () => box(17, 10, 66, 82, 8), C.pink, { line: 0.55 }); brush(g, 'nb-p', () => box(27, 17, 51, 68, 5), C.cream, { line: 0.3 }); brush(g, 'nb-e1', () => ellipse(41, 35, 6.5, 6.5), C.ink, { line: 0 }); brush(g, 'nb-e2', () => ellipse(65, 35, 6.5, 6.5), C.ink, { line: 0 }); brush(g, 'nb-f', () => ellipse(53, 49, 18, 16), C.white, { line: 0.4 }); for (const x of [46, 60]) brush(g, 'nb-y' + x, () => ellipse(x, 48, 4.4, 5.4), C.ink, { line: 0 }); g.fillStyle = css(C.ink); g.beginPath(); g.ellipse(53, 54, 2.4, 1.7, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,120,104,.5)'; g.lineWidth = 2.4; g.lineCap = 'round'; for (const y of [72, 79]) { g.beginPath(); g.moveTo(37, y); g.lineTo(69, y); g.stroke(); } for (const y of [24, 42, 60, 78]) brush(g, 'nb-r', () => box(12, y - 3, 14, 5.5, 2.5), C.yellow, { line: 0.4 }); });
defineProp('pencil', (g) => { g.save(); g.translate(50, 50); g.rotate(0.75); brush(g, 'pc', () => box(-9, -40, 18, 60, 3), C.yellow, { line: 0.5 }); brush(g, 'pc-e', () => box(-9, -47, 18, 13, 5), C.pink, { line: 0.4 }); g.fillStyle = css(C.cream); g.beginPath(); g.moveTo(-8.5, 20); g.lineTo(8.5, 20); g.lineTo(0, 40); g.fill(); g.fillStyle = css(C.ink); g.beginPath(); g.moveTo(-3.4, 32); g.lineTo(3.4, 32); g.lineTo(0, 40); g.fill(); g.restore(); });

let last = 'first'; // 마지막에 본 쪽: 판다 이름표 또는 'book:쪽'
const Tab = ({ on, label, go, children }: { on: boolean; label: string; go(): void; children: ComponentChildren }) => <button type="button" class={`nb-tab ${on ? 'on' : ''}`} aria-pressed={on} aria-label={label} onClick={go}>{children}</button>;
function Notebook({ close }: { close(): void }) {
  useGame(); const reg = useRegistry(), family = game.family, books = reg.pages.filter((p) => p.per === 'book' && (p.id !== 'neighbors' || game.state.alumni.length)), each = reg.pages.filter((p) => p.per === 'panda'), [tab, setTab] = useState(last), body = useRef<HTMLDivElement>(null);
  const book = books.find((p) => 'book:' + p.id === tab), panda: PandaId = family.some((p) => p.id === tab) ? (tab as PandaId) : family[0]?.id ?? 'mom';
  const go = (t: string) => { tapSound(); bus.emit('sfx', { name: 'page' }); last = t; setTab(t); }; useEffect(() => { body.current?.closest('.scroll')?.scrollTo(0, 0); }, [tab]);
  return <Window class="notebook" close={close}><nav class="nb-tabs">{family.map((p) => <Tab key={p.id} go={() => go(p.id)} on={!book && p.id === panda} label={p.name}><PandaFace id={p.id} size={50} /></Tab>)}{books.map((p) => <Tab key={p.id} go={() => go('book:' + p.id)} on={book === p} label={p.label}><Icon id={p.icon} size={44} /></Tab>)}</nav>
    <div class="nb-page" key={tab} ref={body}>{book ? <section><h4>{book.label}</h4><book.view panda={panda} /></section> : each.map((p) => <section key={p.id} class={'nb-' + p.id}>{p.label && <h4>{p.label}</h4>}<p.view panda={panda} /></section>)}</div></Window>;
}
registerFeature({
  id: 'notebook', tools: [{ id: 'notebook', label: '수첩', icon: 'notebook', order: 50, window: Notebook, onOpen: () => bus.emit('sfx', { name: 'page' }) }],
  pages: [{ id: 'name', order: 10, label: '', icon: 'tag', per: 'panda', view: NameTag }, { id: 'favorites', order: 20, label: '좋아하는 것', icon: 'heart', per: 'panda', view: Favorites }, { id: 'firsts', order: 40, label: '처음 한 일', icon: 'star', per: 'panda', view: Firsts }, { id: 'neighbors', order: 70, label: '옆 마을 식구', icon: 'house', per: 'book', view: Neighbors }],
});
