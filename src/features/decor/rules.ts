// rules.ts — 가게와 놓기의 규칙. 화면도 그림도 모르는 순수한 함수들.
import { PRICE } from '../../game/tuning';

export type GoodId = keyof typeof PRICE;
/** 자리 id → 놓인 물건. 지붕 색은 'roof' 자리에 놓인 것으로 친다 */
export type Layout = Record<string, string | null | undefined>;
export const ROOF = 'roof';
export const isRoof = (id: GoodId) => id.startsWith('roof-');
export const slotOf = (l: Layout, id: string) => Object.keys(l).find((s) => l[s] === id) ?? null;
/** 산 적이 있거나 이미 놓여 있으면 내 것 */
export const owns = (id: GoodId, owned: readonly string[], l: Layout) => owned.includes(id) || slotOf(l, id) !== null;

/** buy 살 수 있다, short 잎이 모자라다, home 사 두었다, placed 놓여 있다 */
export type Shelf = 'buy' | 'short' | 'home' | 'placed';
export function shelf(id: GoodId, { leaves, owned, placed }: { leaves: number; owned: readonly string[]; placed: Layout }): Shelf {
  if (slotOf(placed, id)) return 'placed'; if (owns(id, owned, placed)) return 'home'; return leaves >= PRICE[id] ? 'buy' : 'short';
}
/** 자리에 놓기. 차례대로 하면 되는 일들을 돌려준다. 다른 물건이 있으면: 옮겨 온 물건이면 서로 자리를 바꾸고, 새 물건이면 있던 것을 집으로 치운다 */
export function putDown(l: Layout, slot: string, item: string): { slot: string; item: string | null }[] {
  const from = slotOf(l, item), there = l[slot] ?? null; if (from === slot) return [];
  return [...(from ? [{ slot: from, item: null }] : []), { slot, item }, ...(from && there ? [{ slot: from, item: there }] : [])];
}
