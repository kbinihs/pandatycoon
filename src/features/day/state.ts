// state.ts — 하루의 상태와 그것이 바뀌는 규칙(순수 함수). 저장 조각 'day'의 모양이기도 하다.
import { DIARY, WISH, type MilestoneId, type PandaId } from '../../game/tuning';
import { FIRST_DAY, granted, KINDS, wish, type Fact, type What, type Wish } from './rules';
import type { Past, Plan, Theme } from './wishes';

/** care 돌보는 중 → gift 선물이 왔다 → dusk 해가 진다 → night 모두 잔다 */
export type Phase = 'care' | 'gift' | 'dusk' | 'night';
export type DeedKind = 'pet' | 'hug' | 'feed' | 'play' | 'weigh' | 'brush' | 'check' | 'clean' | 'decor';
/** 오늘 한 일 하나. x: 먹이·장난감·물건 이름 */
export interface Deed { k: DeedKind; p?: PandaId; x?: string }
export interface DiaryEntry { day: number; /** 실제 날짜 YYYY-MM-DD */ date: string; deeds: Deed[]; news: MilestoneId[]; /** 마을 사진(작은 JPEG). 없을 수도 있다 */ photo: string }
export interface DayState {
  day: number; date: string; /** 오늘의 부탁 네 가지. 날이 시작될 때 정해 하루 동안 그대로 둔다 */ tasks: Wish[]; /** 들어준 부탁의 id */ done: string[]; /** 이름 붙은 날 */ theme?: Theme; phase: Phase; /** 오늘 판다마다 톡톡 누른 수 */ taps: Partial<Record<PandaId, number>>;
  /** 지난 며칠의 부탁(되풀이하지 않으려고) */ past: Past[]; /** 한 번이라도 부탁한 놀이기구 */ asked: string[]; /** 아이가 다음 날로 넘긴 수(실제 날짜마다 새로 센다) */ skips: { date: string; n: number };
  /** 아직 열지 않은 선물. 다음 날이 되어도 사라지지 않는다 */ gifts: number;
  /** 아직 보여 주지 않은 새로운 일 */ pending: MilestoneId[];
  deeds: Deed[]; news: MilestoneId[]; photo: string; diary: DiaryEntry[];
  /** 밤의 일기 장면까지 본 날. 일기를 펴기 전에 앱을 닫았으면 다시 열 때 이어서 보여 준다 */ read?: number;
}
export const emptyDay = (): DayState => ({ day: 0, date: '', tasks: [], done: [], phase: 'care', taps: {}, past: [], asked: [], skips: { date: '', n: 0 }, gifts: 0, pending: [], deeds: [], news: [], photo: '', diary: [] });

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
  Object.assign(s, { day, date, tasks: plan.wishes, theme: plan.theme, done: [], phase: 'care', taps: {}, deeds: [], news: [], photo: '' } satisfies Partial<DayState>); remember(s);
}
/** 오늘 나온 부탁을 적어 둔다. 도중에 바뀐 부탁도 함께 남는다 */
export function remember(s: DayState) {
  const today = s.past.find((p) => p.day === s.day), ids = [...new Set([...(today?.ids ?? []), ...s.tasks.map((t) => t.id)])]; s.past = [...s.past.filter((p) => p.day !== s.day && p.day >= s.day - WISH.gap), { day: s.day, ids }];
  for (const t of s.tasks) if (t.what === 'ride' && !s.asked.includes('ride:' + t.x)) s.asked.push('ride:' + t.x);
}
/** 한 일로 도장을 찍는다. 새로 찍힌 것만 돌려준다. 넷이 차면 선물이 하나 생긴다 */
export function stamp(s: DayState, facts: Fact[], newborn: PandaId[] = []): string[] {
  const fresh: string[] = []; for (const g of granted(s.tasks.filter((t) => !s.done.includes(t.id)), facts, newborn)) { const w = s.tasks.find((t) => t.id === g.id)!; if (g.p && w.who.includes(g.p) && !w.got.includes(g.p)) w.got.push(g.p); if (w.who.every((p) => w.got.includes(p))) fresh.push(w.id); }
  s.done.push(...fresh); if (fresh.length && s.phase === 'care' && s.tasks.every((t) => s.done.includes(t.id))) { s.phase = 'gift'; s.gifts++; } return fresh;
}
/** 아이가 오늘 다음 날로 더 넘길 수 있는지. max 0이면 언제나 */
export const maySkip = (s: Pick<DayState, 'skips'>, today: string, max: number) => max <= 0 || s.skips.date !== today || s.skips.n < max;
export function countSkip(s: DayState, today: string) { s.skips = { date: today, n: (s.skips.date === today ? s.skips.n : 0) + 1 }; }

/** 예전 저장(1판)을 지금 모양으로. 1판의 tasks·done 은 'pet' 같은 이름뿐이고 taps 는 숫자 하나였다. 하던 하루는 "누구에게든" 부탁으로 그대로 이어진다 */
export function migrateDay(old: unknown, from: number): DayState {
  const base = emptyDay(), o = (old && typeof old === 'object' ? old : {}) as Record<string, unknown>, list = (v: unknown) => (Array.isArray(v) ? v : []); if (from >= 2) return { ...base, ...(o as Partial<DayState>) };
  const kept = [...new Set(list(o.tasks))].filter((t): t is What => typeof t === 'string' && t in KINDS), names = kept.length || !o.day ? kept : FIRST_DAY().map((t) => t.what), tasks = names.map((t) => wish(t)), done = names.filter((t) => list(o.done).includes(t)).map((t) => wish(t).id);
  const out: DayState = { ...base, ...(o as Partial<DayState>), tasks, done, taps: {}, past: [], asked: [], skips: base.skips }; for (const k of ['pending', 'deeds', 'news', 'diary'] as const) if (!Array.isArray(out[k])) out[k] = [];
  if (!['care', 'gift', 'dusk', 'night'].includes(out.phase)) out.phase = 'care'; if (typeof out.gifts !== 'number') out.gifts = 0; return out;
}
/** 선물 하나를 연다. 오늘 선물까지 다 열면 해가 진다 */
export function openGift(s: DayState): boolean { if (s.gifts < 1) return false; s.gifts--; if (s.phase === 'gift' && !s.gifts) s.phase = 'dusk'; return true; }
/** 한 일을 적는다. 같은 판다와 같은 일을 또 하면 새로 적지 않는다 */
export function note(s: DayState, d: Deed) { if (s.deeds.length < DIARY.deeds && !s.deeds.some((o) => o.k === d.k && o.p === d.p && o.x === d.x)) s.deeds.push(d); }
