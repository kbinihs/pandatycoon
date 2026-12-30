// rules.ts — 놀이의 규칙. 그림을 모르는 순수한 함수들.
import { smooth } from '../../panda/paint';
import { PLAY, TOY_FAVORITE, type PandaId, type Temper, type ToyId } from '../../game/tuning';

export interface Player { id: PandaId; temper: Temper; /** 놀이기구를 탈 수 있는지 */ ride: boolean; /** 제일 좋아하는 놀이. 없으면 처음 식구의 표 */ likes?: [ToyId, ToyId]; /** 걸어 다닐 수 있는지 */ walk: boolean }
export type Hour = 'day' | 'dusk' | 'night';
/** 올라타야 하는 기구. 아직 못 타는 아기는 엉덩방아를 찧는다 */
export const needsRide = (t: ToyId) => t === 'hammock' || t === 'slide' || t === 'swing';
export const isFavorite = (id: PandaId, t: ToyId, likes: ToyId[] = TOY_FAVORITE[id]) => likes.includes(t);

/** 때에 따라 어울리는 정도 */
const HOUR: Record<Hour, Partial<Record<ToyId, number>> & { rest: number }> = {
  day: { lantern: 0.3, hammock: 0.85, rest: 1 }, dusk: { lantern: 1.7, hammock: 1.1, pond: 0.5, rest: 0.75 }, night: { lantern: 1.1, hammock: 1.5, rest: 0 },
};
/** 놓인 물건을 지금 얼마나 쓰고 싶은지. age: 놓은 지(초), since: 이 판다가 마지막으로 쓴 지(초) */
export function toyWish(p: Player, toy: ToyId, { hour, age, since }: { hour: Hour; age: number; since: number }): number {
  const W = PLAY.want, h = HOUR[hour][toy] ?? HOUR[hour].rest, lively = toy === 'slide' || toy === 'swing' || toy === 'pond', like = lively ? 0.6 + p.temper.active * 0.6 : 1.15 - p.temper.active * 0.35;
  const shy = p.temper.bold < 0.2, fresh = age < W.freshFor ? (shy ? (age < 25 ? 0.1 : 1.2) : W.fresh * (0.6 + p.temper.bold * 0.6)) : 1; // 조심스러운 판다는 새 물건을 한참 구경만 한다
  return W.base * h * like * fresh * (isFavorite(p.id, toy, p.likes) ? W.favorite : 1) * (needsRide(toy) && !p.ride ? 0.45 : 1) * (p.walk ? 1 : 0.6) * smooth(W.again * 0.2, W.again, since);
}
/** 또! 하고 다시 타는지. done: 이미 탄 횟수 */
export const wantsAgain = (p: Player, toy: ToyId, done: number, rand: number) => done <= PLAY.again.max && rand < PLAY.again.base + p.temper.active * PLAY.again.active + (isFavorite(p.id, toy, p.likes) ? PLAY.again.favorite : 0);

/** 공을 누구에게 보낼지. passes: 지금까지 판다끼리 주고받은 횟수. 'child'면 아이에게 돌아온다 */
export function passTo(from: Player, others: { p: Player; far: number }[], passes: number, rand: () => number): PandaId | 'child' {
  if (passes >= PLAY.rally || !others.length) return 'child'; const back = from.id === 'first' ? 0.5 : 0.22 + passes * 0.14; if (rand() < back) return 'child';
  const list = others.map((o) => ({ id: o.p.id, w: (1.2 - Math.min(1, o.far / 700)) * (0.5 + o.p.temper.active) * (from.id === 'mom' && o.p.id !== 'dad' ? 2 : 1) })); let r = rand() * list.reduce((s, o) => s + o.w, 0);
  for (const o of list) if ((r -= o.w) <= 0) return o.id; return list[list.length - 1].id;
}
/** 누가 갈지: 가까울수록, 탈 수 있을수록, 걸을 수 있을수록 먼저. 작을수록 좋다 */
export const errand = (p: Player, toy: ToyId, far: number) => far + (needsRide(toy) && !p.ride ? 260 : 0) + (p.walk ? 0 : 420) - p.temper.bold * 60 - (isFavorite(p.id, toy, p.likes) ? 90 : 0);
