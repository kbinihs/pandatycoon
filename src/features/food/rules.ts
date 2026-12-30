// rules.ts — 배부름과 입맛의 규칙. 그림도 시계도 모르는 순수한 함수들.
import { FEED, type FoodId, type Taste } from '../../game/tuning';

/** 배 속: 마지막으로 먹은 때(초)와 그때의 양 */
export interface Tummy { n: number; at: number }
/** 지금 배 속에 남은 양. 시계를 뒤로 돌려도 늘지 않는다 */
export const left = (t: Tummy | undefined, now: number) => (t ? Math.max(0, t.n - Math.max(0, now - t.at) / FEED.digest) : 0);
export const room = (hungry: number) => FEED.base + Math.round(hungry * FEED.more);
/** 배가 불러서 더 못 먹는지. 아주 좋아하는 것은 조금 더 들어간다 */
export const isFull = (t: Tummy | undefined, now: number, hungry: number, taste: Taste) => left(t, now) + 1 > room(hungry) + (taste === 2 ? FEED.sweet : 0) + 0.5;
export const eat = (t: Tummy | undefined, now: number): Tummy => ({ n: left(t, now) + 1, at: now });

/** 판다의 대답. milk 아직 우유만, drop 놓침, full 배부름, refuse 고개 돌림, eat 먹는다 */
export type Answer = 'milk' | 'drop' | 'full' | 'refuse' | 'eat';
export interface Ask { food: FoodId; taste: Taste; newborn: boolean; bamboo: boolean; full: boolean; /** 이 먹이를 처음 보는지. 시큰둥한 것은 처음에는 꼭 고개를 돌린다 */ first: boolean }
export function answer(q: Ask, rand = Math.random): Answer {
  if (q.newborn) return q.food === 'milk' ? (q.full ? 'full' : 'eat') : 'milk';
  if (q.full) return 'full'; if (q.food === 'bamboo' && !q.bamboo) return 'drop';
  return q.taste === 0 && (q.first || rand() >= FEED.sneaky) ? 'refuse' : 'eat';
}
