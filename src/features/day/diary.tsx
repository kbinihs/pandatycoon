// diary.tsx — 그림 일기. 돌본 날마다 한 쪽: 마을 사진, 한 일의 그림, 한 문장.
import { Button, game, getItem, hasProp, Icon, PandaFace, ui, useGame, type PandaId } from '../../kit';
import type { Deed, DiaryEntry } from './state';
import { save, sfx } from './store';
import { diaryText } from './words';

/** 쌍둥이 자리에는 때마다 다른 판다가 살므로, 이름과 얼굴(그날의 나이)은 언제나 그 일기의 날로 찾는다 */
const nameOn = (id: PandaId, day: number) => game.nameOn(id, day), WEEK = '일월화수목금토';
const dateText = (d: string) => { const [y, m, n] = d.split('-').map(Number); return n ? `${m}월 ${n}일 ${WEEK[new Date(y, m - 1, n).getDay()]}요일` : ''; };
const ICON: Record<Deed['k'], string> = { pet: 'hand', hug: 'hug', feed: 'apple', play: 'ball', weigh: 'scale', brush: 'day-comb', check: 'day-scope', clean: 'day-broom', decor: 'house' };
const iconOf = (d: Deed) => { const item = d.x ? getItem(d.x)?.icon : undefined; return item && hasProp(item) ? item : d.x && hasProp(d.x) ? d.x : ICON[d.k]; };
/** 한 일의 그림. 판다 얼굴 옆에 한 일 */
function Deeds({ e, max, size }: { e: DiaryEntry; max: number; size: number }) { return <div class="day-deeds">{e.deeds.slice(0, max).map((d, i) => <span key={i}>{d.p && <PandaFace id={d.p} rec={game.resident(d.p, e.day)} day={e.day} size={size} expr="happy" />}<Icon id={iconOf(d)} size={size * 0.86} /></span>)}</div>; }
const Photo = ({ e }: { e: DiaryEntry }) => (e.photo ? <img class="day-photo" src={e.photo} alt="" draggable={false} /> : <div class="day-photo none"><Icon id="day-diary" size={64} /></div>);

/** 펼친 한 쪽 */
function Page({ e }: { e: DiaryEntry }) {
  const text = diaryText(e, nameOn), cols = 9, cells = [...text], rows = Math.max(2, Math.ceil(cells.length / cols)); while (cells.length < rows * cols) cells.push('');
  return <article class="day-page"><header><b>{e.day}일째</b><span>{dateText(e.date)}</span><Icon id="sun" size={34} /></header><Photo e={e} /><Deeds e={e} max={5} size={36} /><p class="day-cells" aria-label={text}>{cells.map((c, i) => <i key={i} aria-hidden>{c}</i>)}</p></article>;
}
export function showDiary(e: DiaryEntry, night = false) {
  sfx('page'); const back = night ? ui.hush() : () => {};
  ui.scene((close) => <div class="day-diary shade"><div class="day-open"><Page e={e} /><Button class="wide" onTap={() => { sfx('page'); close(); back(); }}>{night ? <><Icon id="day-moon" size={34} />잘 자요</> : '덮기'}</Button></div></div>);
}
/** 수첩의 그림 일기 쪽. 새 날이 앞에 온다 */
export function DiaryPage() {
  useGame(); const list = [...save.get().diary].reverse(); if (!list.length) return <div class="day-empty"><Icon id="day-diary" size={96} /><p>오늘 밤에 첫 일기가 생겨요</p></div>;
  return <div class="day-book">{list.map((e) => <Button key={e.day} class="day-card" aria-label={`${e.day}일째 일기 보기`} onTap={() => showDiary(e)}><Photo e={e} /><b>{e.day}일째</b><span>{diaryText(e, nameOn)}</span></Button>)}</div>;
}
