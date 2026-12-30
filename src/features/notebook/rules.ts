// rules.ts — 수첩에 적을 것을 고르는 순수한 규칙
import { traitsOf, type Traits } from '../../game/family';
import { FOODS, LIFE, MILESTONES, TOY_NAME, type MilestoneId, type PandaId } from '../../game/tuning';
import { josa } from '../../kit/josa';

const SPOT = { head: '머리', cheek: '볼', belly: '배', back: '등' } as const;
export interface Fav { key: string; /** 못 찾았으면 null */ icon: string | null; label: string }
/** 좋아하는 것 칸. 쓰다듬는 곳 하나와 아주 좋아하는 먹이들은 처음부터 칸이 있고, 다른 기능이 찾아낸 것은 뒤에 붙는다 */
export function favorites(id: PandaId, found: string[], m: Pick<Traits, 'petSpot' | 'taste'> = traitsOf({ id })): Fav[] {
  const known = ['pet:' + m.petSpot, ...FOODS.filter((f) => m.taste[f.id] === 2).map((f) => 'food:' + f.id)], out = known.map((key): Fav => { const [kind, what] = key.split(':'); return found.includes(key) ? (kind === 'pet' ? { key, icon: 'hand', label: `${SPOT[what as keyof typeof SPOT]} 쓰다듬기` } : { key, icon: 'food-' + what, label: FOODS.find((f) => f.id === what)!.label }) : { key, icon: null, label: kind === 'pet' ? '쓰다듬는 곳' : '먹이' }; });
  for (const key of found) if (!known.includes(key)) { const [kind, what] = key.split(':'); out.push({ key, icon: what, label: kind === 'toy' ? TOY_NAME[what as keyof typeof TOY_NAME] ?? '' : '' }); } return out;
}
/** 새로 태어난 쌍둥이가 지금까지 해낸 일과 그날. 기록(milestones)에는 첫 무리의 날만 남으므로 태어난 날부터 셈한다 */
export const since = (born: number, today: number): Partial<Record<MilestoneId, number>> => Object.fromEntries(MILESTONES.filter((m) => m.after !== undefined && m.after < LIFE.move).map((m) => [m.id, born + m.after!] as const).concat([['twins-new', born]]).filter(([, d]) => d <= today));
/** 이 판다가 처음 한 일들. 날짜 순서대로 */
export const firsts = (id: PandaId, done: Partial<Record<MilestoneId, number>>, name: (id: PandaId) => string) => MILESTONES.filter((m) => done[m.id] && m.pandas.includes(id)).map((m) => ({ id: m.id, day: done[m.id]!, text: fill(m.text, name) })).sort((a, b) => a.day - b.day);
/** '{first}가' → '판디가', '봄이'처럼 이름에 맞는 조사로 */
export const fill = (text: string, name: (id: PandaId) => string) => text.replace(/\{(\w+)\}(가|는|를)?/g, (_, id: PandaId, p?: string) => (p ? josa(name(id), p === '가' ? '이/가' : p === '는' ? '은/는' : '을/를') : name(id)));
