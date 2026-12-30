// state.ts — 하루의 상태와 그것이 바뀌는 규칙(순수 함수). 저장 조각 'day'의 모양이기도 하다.
import { CLOCK, DIARY, GIFT_LEAVES, GIFT_MORE, WISH, type MilestoneId, type PandaId } from '../../game/tuning';
import { FIRST_DAY, granted, KINDS, wish, type Fact, type What, type Wish } from './rules';
import { waveAt } from './time';
import type { Past, Plan, Theme } from './wishes';

/** care 낮 → dusk 해가 진다 → night 모두 잔다. 시각(hour)을 따라 넘어간다 */
export type Phase = 'care' | 'dusk' | 'night';
export type DeedKind = 'pet' | 'hug' | 'feed' | 'play' | 'weigh' | 'brush' | 'check' | 'clean' | 'decor';
/** 오늘 한 일 하나. x: 먹이·장난감·물건 이름 */
export interface Deed { k: DeedKind; p?: PandaId; x?: string }
export interface DiaryEntry { day: number; /** 실제 날짜 YYYY-MM-DD */ date: string; deeds: Deed[]; news: MilestoneId[]; /** 마을 사진(작은 JPEG). 없을 수도 있다 */ photo: string }
export interface DayState {
  day: number; date: string; /** 지금 시각(7~19). 놀고 있는 동안만 간다 */ hour: number; /** 하루의 빠르기(배) */ speed: number; /** 마지막으로 새 부탁이 온 시각 */ wave: number; /** 지금의 부탁 네 가지. 정해진 시각이 되면 들어준 것만 새로 바뀐다 */ tasks: Wish[]; /** 들어준 부탁의 id */ done: string[]; /** 이름 붙은 날 */ theme?: Theme; phase: Phase; /** 오늘 판다마다 톡톡 누른 수 */ taps: Partial<Record<PandaId, number>>;
  /** 지난 며칠의 부탁(되풀이하지 않으려고) */ past: Past[]; /** 한 번이라도 부탁한 놀이기구 */ asked: string[];
  /** 아직 열지 않은 선물. 다음 날이 되어도 사라지지 않는다 */ gifts: number; /** 오늘 연 선물 */ opened: number; /** 시계와 빠르기 버튼을 안내했는지 */ told?: boolean;
  /** 아직 보여 주지 않은 새로운 일 */ pending: MilestoneId[];
  deeds: Deed[]; news: MilestoneId[]; photo: string; diary: DiaryEntry[];
  /** 밤의 일기 장면까지 본 날. 일기를 펴기 전에 앱을 닫았으면 다시 열 때 이어서 보여 준다 */ read?: number;
}
export const emptyDay = (): DayState => ({ day: 0, date: '', hour: CLOCK.start, speed: CLOCK.speeds[0], wave: CLOCK.wishes[0], tasks: [], done: [], phase: 'care', taps: {}, past: [], asked: [], gifts: 0, opened: 0, pending: [], deeds: [], news: [], photo: '', diary: [] });

/** 오늘 것을 일기로 옮겨 적는다. 이미 있으면 고쳐 쓴다. 아무것도 하지 않은 날은 남기지 않는다 */
export function writeDiary(s: DayState): DiaryEntry | null {
  if (!s.day || !(s.deeds.length || s.news.length)) return null;
  const e: DiaryEntry = { day: s.day, date: s.date, deeds: s.deeds.map((d) => ({ ...d })), news: [...s.news], photo: s.photo };
  s.diary = [...s.diary.filter((o) => o.day !== s.day), e].sort((a, b) => a.day - b.day);
  const old = s.diary.length - DIARY.keep; s.diary.forEach((o, i) => { if (i < old) o.photo = ''; }); return e;
}
/** 새 하루. 어제 다 못 들어준 부탁은 그냥 지나가고, 못 연 선물과 못 본 축하는 이어진다 */
export function beginDay(s: DayState, day: number, date: string, plan: Plan) {
  if (s.deeds.length) writeDiary(s);
  Object.assign(s, { day, date, hour: CLOCK.start, wave: CLOCK.wishes[0], opened: 0, tasks: plan.wishes, theme: plan.theme, done: [], phase: 'care', taps: {}, deeds: [], news: [], photo: '' } satisfies Partial<DayState>); remember(s);
}
/** 오늘 나온 부탁을 적어 둔다. 도중에 바뀐 부탁도 함께 남는다 */
export function remember(s: DayState) {
  const today = s.past.find((p) => p.day === s.day), ids = [...new Set([...(today?.ids ?? []), ...s.tasks.map((t) => t.id)])]; s.past = [...s.past.filter((p) => p.day !== s.day && p.day >= s.day - WISH.gap), { day: s.day, ids }];
  for (const t of s.tasks) if (t.what === 'ride' && !s.asked.includes('ride:' + t.x)) s.asked.push('ride:' + t.x);
}
/** 새 부탁이 오는 시각이 됐다: 들어준 부탁을 새것으로 바꾼다. 못 들어준 것은 그 자리에 그대로 */
export function renew(s: DayState, wave: number, tasks: Wish[]) { s.wave = wave; s.tasks = tasks; s.done = []; remember(s); }
/** 한 일로 도장을 찍는다. 새로 찍힌 것만 돌려준다. 넷이 차면 선물이 하나 생긴다. 밤에는 부탁이 없다 */
export function stamp(s: DayState, facts: Fact[], newborn: PandaId[] = []): string[] {
  const fresh: string[] = []; if (s.phase === 'night') return fresh; for (const g of granted(s.tasks.filter((t) => !s.done.includes(t.id)), facts, newborn)) { const w = s.tasks.find((t) => t.id === g.id)!; if (g.p && w.who.includes(g.p) && !w.got.includes(g.p)) w.got.push(g.p); if (w.who.every((p) => w.got.includes(p))) fresh.push(w.id); }
  s.done.push(...fresh); if (fresh.length && s.tasks.every((t) => s.done.includes(t.id))) s.gifts++; return fresh;
}

/** 예전 저장의 단계 → 시각 */
const HOUR_OF: Record<string, number> = { care: 9, gift: 12, dusk: CLOCK.dusk, night: CLOCK.night };
/** 예전 저장(1판)을 지금 모양으로. 1판의 tasks·done 은 'pet' 같은 이름뿐이고 taps 는 숫자 하나였다. 하던 하루는 "누구에게든" 부탁으로 그대로 이어진다.
 *  2판까지는 시각이 없었고 'gift'(선물이 왔다) 단계가 있었다. 단계를 보고 시각을 정한다 */
export function migrateDay(old: unknown, from: number): DayState {
  const base = emptyDay(), o = (old && typeof old === 'object' ? old : {}) as Record<string, unknown>, list = (v: unknown) => (Array.isArray(v) ? v : []); if (from >= 3) return { ...base, ...(o as Partial<DayState>) }; const hour = HOUR_OF[String(o.phase)] ?? HOUR_OF.care, phase: Phase = o.phase === 'dusk' || o.phase === 'night' ? o.phase : 'care', clock = { hour, wave: waveAt(hour), phase, opened: phase === 'care' ? 0 : 1 };
  if (from >= 2) { const s = { ...base, ...(o as Partial<DayState>), ...clock } as DayState & { skips?: unknown }; delete s.skips; return s; }
  const kept = [...new Set(list(o.tasks))].filter((t): t is What => typeof t === 'string' && t in KINDS), names = kept.length || !o.day ? kept : FIRST_DAY().map((t) => t.what), tasks = names.map((t) => wish(t)), done = names.filter((t) => list(o.done).includes(t)).map((t) => wish(t).id);
  const out: DayState = { ...base, ...(o as Partial<DayState>), tasks, done, taps: {}, past: [], asked: [], ...clock }; for (const k of ['pending', 'deeds', 'news', 'diary'] as const) if (!Array.isArray(out[k])) out[k] = [];
  if (typeof out.gifts !== 'number') out.gifts = 0; return out;
}
/** 지금 선물을 열면 나올 잎 */
export const leavesIn = (s: Pick<DayState, 'opened'>) => (s.opened ? GIFT_MORE : GIFT_LEAVES);
/** 선물 하나를 열고 나온 잎의 수를 돌려준다. 열 것이 없으면 0 */
export function openGift(s: DayState): number { if (s.gifts < 1) return 0; const n = leavesIn(s); s.gifts--; s.opened++; return n; }
/** 한 일을 적는다. 같은 판다와 같은 일을 또 하면 새로 적지 않는다 */
export function note(s: DayState, d: Deed) { if (s.deeds.length < DIARY.deeds && !s.deeds.some((o) => o.k === d.k && o.p === d.p && o.x === d.x)) s.deeds.push(d); }
