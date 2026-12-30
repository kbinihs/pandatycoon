// rules.ts — 판다의 부탁이 무엇이고, 무엇을 하면 들어준 것이 되는지 정하는 순수한 규칙. 그림을 모른다.
import type { GameEvents } from '../../game/events';
import { DAY, FOODS, TOY_NAME, type FoodId, type PandaId, type ToyId } from '../../game/tuning';

/**
 * 부탁의 종류. feed·ride·place 는 x 에 먹이·놀이기구·물건 이름이 붙는다.
 * play(아무 놀이)와 twins(쌍둥이 돌보기)는 첫날, 모두와 노는 날, 예전 저장에서만 쓴다.
 */
export type What = 'pet' | 'spot' | 'hug' | 'hello' | 'lull' | 'feed' | 'ball' | 'bubble' | 'ride' | 'weigh' | 'brush' | 'check' | 'clean' | 'place' | 'move' | 'play' | 'twins';
/** 아이가 하고 싶다고 고른 다섯 가지: 밥, 쓰다듬고 안기, 같이 놀기, 건강 살피기, 집 꾸미기 */
export type Group = 'food' | 'heart' | 'play' | 'health' | 'home';
export interface Wish {
  /** 하루 안에서 하나뿐인 이름. '누가:무엇:어느 것' */ id: string;
  /** 부탁한 판다. 없으면 첫날처럼 누구의 부탁도 아니다 */ by?: PandaId;
  /** 꼭 이 판다(들)에게 해 주어야 한다. 비어 있으면 누구에게 해 주어도 된다. 여럿이면 모두에게 */ who: PandaId[];
  what: What; x?: string;
  /** 여럿일 때 이미 해 준 판다 */ got: PandaId[];
}
interface Kind { group: Group; /** 도장과 말풍선에 그리는 소품 */ icon: string; /** 이 일을 하는 도구. 없으면 맨손 */ tool?: 'food' | 'play' | 'care' | 'decor'; /** 쟁반에서 고를 것의 이름 */ pick?: string }
export const KINDS: Record<What, Kind> = {
  pet: { group: 'heart', icon: 'hand' }, spot: { group: 'heart', icon: 'day-spot' }, hug: { group: 'heart', icon: 'hug' }, hello: { group: 'heart', icon: 'day-hello' }, lull: { group: 'heart', icon: 'day-lull' }, twins: { group: 'heart', icon: 'day-twins' },
  feed: { group: 'food', icon: 'apple', tool: 'food' },
  ball: { group: 'play', icon: 'ball', tool: 'play', pick: TOY_NAME.ball }, bubble: { group: 'play', icon: 'day-bubble', tool: 'play', pick: TOY_NAME.bubble }, ride: { group: 'play', icon: 'swing', tool: 'play' }, play: { group: 'play', icon: 'ball', tool: 'play' },
  weigh: { group: 'health', icon: 'care-scale', tool: 'care', pick: '체중계' }, brush: { group: 'health', icon: 'care-comb', tool: 'care', pick: '빗' }, check: { group: 'health', icon: 'care-steth', tool: 'care', pick: '청진기' }, clean: { group: 'health', icon: 'care-broom', tool: 'care', pick: '빗자루' },
  place: { group: 'home', icon: 'house', tool: 'decor' }, move: { group: 'home', icon: 'house', tool: 'decor' },
};
export const groupOf = (w: Pick<Wish, 'what'>) => KINDS[w.what].group;
/** 맨손으로 되는 쉬운 부탁 */
export const EASY: What[] = ['pet', 'hug', 'hello'];
/** 부탁의 그림. 먹이는 밥 쟁반의 그림, 놀이기구·물건은 이름이 곧 그림 이름이다 */
export const iconOf = (w: Pick<Wish, 'what' | 'x' | 'who'>) => (w.x ? (w.what === 'feed' ? 'food-' : '') + w.x : w.what === 'feed' && w.who.length > 1 ? 'cake' : KINDS[w.what].icon);
/** 쟁반에서 골라야 하는 버튼의 이름. 없으면 고를 것이 없다 */
export const pickOf = (w: Pick<Wish, 'what' | 'x'>): string | undefined => (w.what === 'feed' ? FOODS.find((f) => f.id === (w.x as FoodId))?.label : w.what === 'ride' ? TOY_NAME[w.x as ToyId] : KINDS[w.what].pick);

export const wish = (what: What, by?: PandaId, { x, who = [] }: { x?: string; who?: PandaId[] } = {}): Wish => ({ id: [who.length > 1 ? 'all' : by ?? 'any', what, ...(x ? [x] : [])].join(':'), ...(by ? { by } : {}), who, what, ...(x ? { x } : {}), got: [] });
/** 첫날: 쉬운 것 네 가지를 누구에게든. 배우는 날이다 */
export const FIRST_DAY = (): Wish[] => (['pet', 'feed', 'hug', 'play'] as const).map((w) => wish(w));

// ---------- 들어주기 ----------
/** 돌봄으로 치는 사건들 */
export const CARE_EVENTS = ['tapped', 'petted', 'soothed', 'hugged', 'lulled', 'fed', 'played', 'weighed', 'brushed', 'checked', 'cleaned', 'placed'] as const;
export type CareEvent = (typeof CARE_EVENTS)[number];
export interface Around { /** 이 판다를 오늘 톡톡 누른 수 */ taps?: number; /** 엄마가 갓난아기를 품에 안고 있는지 */ cradling?: boolean; /** 지금 갓난아기인 식구 */ newborn?: PandaId[] }
/** 한 일 하나: 누구에게 무엇을 */
export interface Fact { what: What; x?: string; p?: PandaId }
const SAME: Partial<Record<CareEvent, What>> = { petted: 'pet', soothed: 'spot', hugged: 'hug', lulled: 'lull', weighed: 'weigh', brushed: 'brush', checked: 'check', cleaned: 'clean' };
/** 사건을 부탁의 말로 옮긴다 */
export function factsOf<K extends CareEvent>(event: K, e: GameEvents[K], { taps = 0, cradling = false, newborn = [] }: Around = {}): Fact[] {
  const p = 'panda' in e ? (e.panda as PandaId) : undefined, out: Fact[] = [], same = SAME[event]; if (same) out.push({ what: same, p });
  if (event === 'tapped') { out.push({ what: 'hello', p }); if (taps >= DAY.tapsToPet) out.push({ what: 'pet', p }); } // 문지르기가 어려우면 톡톡
  if ('food' in e) out.push({ what: 'feed', x: e.food as string, p });
  if ('toy' in e) { const toy = e.toy as string; out.push(toy === 'ball' || toy === 'bubble' ? { what: toy, p } : { what: 'ride', x: toy, p }, { what: 'play', x: toy, p }); }
  if ('item' in e && e.item) out.push({ what: 'place', x: e.item as string }, { what: 'move' });
  if (p === 'mom' && cradling) for (const b of newborn) for (const f of [...out]) if (f.p === 'mom' && (f.what === 'pet' || f.what === 'hug')) out.push({ ...f, p: b }); // 품에 있는 아기는 엄마째로 쓰다듬는다
  if (out.some((f) => (f.p === 'gom' || f.p === 'hu') && !['ball', 'bubble', 'ride', 'play', 'hello'].includes(f.what))) out.push({ what: 'twins' });
  return out;
}
const same = (w: Wish, f: Fact) => w.what === f.what && (!w.x || w.x === f.x);
/** 이 일로 부탁한 판다 가운데 누가 만족하는지. 갓난아기 둘은 아직 똑같아서 어느 쪽에게 해 주어도 된다 */
const pleased = (w: Wish, p: PandaId | undefined, newborn: PandaId[]): PandaId | null => { if (!p) return null; const left = w.who.filter((o) => !w.got.includes(o)); return left.find((o) => o === p) ?? (newborn.includes(p) ? left.find((o) => newborn.includes(o)) ?? null : null); };
export interface Granted { id: string; /** 해 준 판다 */ p?: PandaId }
/** 이 일들로 들어준 부탁들 */
export function granted(wishes: Wish[], facts: Fact[], newborn: PandaId[] = []): Granted[] {
  const out: Granted[] = [];
  for (const w of wishes) for (const f of facts) { if (!same(w, f)) continue; if (!w.who.length) { out.push({ id: w.id, p: f.p }); break; } const p = pleased(w, f.p, newborn); if (p) { out.push({ id: w.id, p }); break; } }
  return out;
}
/** 비슷하지만 바란 판다나 바란 것이 아닌 부탁. 꾸짖지 않고 누가 무엇을 바랐는지만 살짝 알려 준다. other: 다른 판다에게 해 주었는지 */
export function almost(wishes: Wish[], facts: Fact[], newborn: PandaId[] = []): { wish: Wish; other: boolean } | null {
  for (const w of wishes) { if (w.who.length !== 1 || ['hello', 'spot', 'lull'].includes(w.what)) continue; for (const f of facts) { if (w.what !== f.what || !f.p) continue; const him = !!pleased(w, f.p, newborn); if (him && w.x && w.x !== f.x) return { wish: w, other: false }; if (!him && same(w, f)) return { wish: w, other: true }; } }
  return null;
}
