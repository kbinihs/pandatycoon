// items.ts — 마을 자리에 놓는 물건. 기능 파일에서 defineItem 으로 등록한다.
import type { Ctx } from '../panda/paint';
import type { Script } from '../behavior/brain';
import type { Actor } from './actor';
import type { Slot } from './layout';
import type { World } from './world';

/** 마을에 놓인 물건 하나 */
export interface Placed { slot: Slot; def: ItemDef; /** 놓인 뒤 흐른 시간 */ t: number; /** 지금 쓰고 있는 판다 */ user: Actor | null; /** 물건이 마음대로 쓰는 칸(흔들림 등) */ data: Record<string, number> }
export interface ItemDef {
  id: string; label: string; /** 가게와 버튼에 쓰는 소품 그림 */ icon: string; price?: number;
  /** 원점은 바닥 가운데. 판다보다 뒤에 그린다 */
  draw(ctx: Ctx, item: Placed): void;
  /** 판다보다 앞에 그릴 부분(난간, 해먹 앞자락) */
  drawFront?(ctx: Ctx, item: Placed): void;
  update?(item: Placed, dt: number, w: World): void;
  /** 물건을 눌렀을 때. true면 처리했다는 뜻 */
  tap?(item: Placed, w: World): boolean | void;
  /** 판다가 스스로 쓰는 마음(0~1)과 쓰는 대본. use는 아이가 시켰을 때도 쓴다 */
  want?(a: Actor, item: Placed): number;
  use?(a: Actor, item: Placed, w: World): Script;
  /** 누를 수 있는 크기(반너비, 높이) */
  size?: [number, number];
}
const registry = new Map<string, ItemDef>();
export const defineItem = (d: ItemDef) => { registry.set(d.id, d); };
export const getItem = (id: string) => registry.get(id);
export const allItems = () => [...registry.values()];
