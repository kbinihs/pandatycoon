// state.ts — 하루의 상태와 그것이 바뀌는 규칙(순수 함수). 저장 조각 'day'의 모양이기도 하다.
import { DIARY, type MilestoneId, type PandaId } from '../../game/tuning';
import { pickTasks, type TaskId } from './rules';

/** care 돌보는 중 → gift 선물이 왔다 → dusk 해가 진다 → night 모두 잔다 */
export type Phase = 'care' | 'gift' | 'dusk' | 'night';
export type DeedKind = 'pet' | 'hug' | 'feed' | 'play' | 'weigh' | 'brush' | 'check' | 'clean' | 'decor';
/** 오늘 한 일 하나. x: 먹이·장난감·물건 이름 */
export interface Deed { k: DeedKind; p?: PandaId; x?: string }
export interface DiaryEntry { day: number; /** 실제 날짜 YYYY-MM-DD */ date: string; deeds: Deed[]; news: MilestoneId[]; /** 마을 사진(작은 JPEG). 없을 수도 있다 */ photo: string }
export interface DayState {
  day: number; date: string; tasks: TaskId[]; done: TaskId[]; phase: Phase; taps: number;
  /** 아직 열지 않은 선물. 다음 날이 되어도 사라지지 않는다 */ gifts: number;
  /** 아직 보여 주지 않은 새로운 일 */ pending: MilestoneId[];
  deeds: Deed[]; news: MilestoneId[]; photo: string; diary: DiaryEntry[];
  /** 밤의 일기 장면까지 본 날. 일기를 펴기 전에 앱을 닫았으면 다시 열 때 이어서 보여 준다 */ read?: number;
}
export const emptyDay = (): DayState => ({ day: 0, date: '', tasks: [], done: [], phase: 'care', taps: 0, gifts: 0, pending: [], deeds: [], news: [], photo: '', diary: [] });

/** 오늘 것을 일기로 옮겨 적는다. 이미 있으면 고쳐 쓴다. 아무것도 하지 않은 날은 남기지 않는다 */
export function writeDiary(s: DayState): DiaryEntry | null {
  if (!s.day || !(s.deeds.length || s.news.length)) return null;
  const e: DiaryEntry = { day: s.day, date: s.date, deeds: s.deeds.map((d) => ({ ...d })), news: [...s.news], photo: s.photo };
  s.diary = [...s.diary.filter((o) => o.day !== s.day), e].sort((a, b) => a.day - b.day);
  const old = s.diary.length - DIARY.keep; s.diary.forEach((o, i) => { if (i < old) o.photo = ''; }); return e;
}
/** 새 하루. 어제 다 못 한 도장은 그냥 지나가고, 못 연 선물과 못 본 축하는 이어진다 */
export function beginDay(s: DayState, day: number, date: string, twins: boolean) {
  if (s.deeds.length) writeDiary(s);
  Object.assign(s, { day, date, tasks: pickTasks(day, twins), done: [], phase: 'care', taps: 0, deeds: [], news: [], photo: '' } satisfies Partial<DayState>);
}
/** 도장을 찍는다. 새로 찍힌 것만 돌려준다. 넷이 차면 선물이 하나 생긴다 */
export function stamp(s: DayState, ids: TaskId[]): TaskId[] {
  const fresh = ids.filter((t) => s.tasks.includes(t) && !s.done.includes(t)); if (!fresh.length) return []; s.done.push(...fresh);
  if (s.phase === 'care' && s.tasks.every((t) => s.done.includes(t))) { s.phase = 'gift'; s.gifts++; } return fresh;
}
/** 선물 하나를 연다. 오늘 선물까지 다 열면 해가 진다 */
export function openGift(s: DayState): boolean { if (s.gifts < 1) return false; s.gifts--; if (s.phase === 'gift' && !s.gifts) s.phase = 'dusk'; return true; }
/** 한 일을 적는다. 같은 판다와 같은 일을 또 하면 새로 적지 않는다 */
export function note(s: DayState, d: Deed) { if (s.deeds.length < DIARY.deeds && !s.deeds.some((o) => o.k === d.k && o.p === d.p && o.x === d.x)) s.deeds.push(d); }
