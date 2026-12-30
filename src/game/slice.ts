// slice.ts — 기능별 저장 조각. 기능은 자기 조각만 읽고 쓴다.
import { game } from './game';

export interface SliceDef<T> { /** 처음 값 */ initial(): T; /** 모양을 바꿀 때마다 1씩 올린다 */ version?: number; /** 예전 조각을 지금 모양으로 */ migrate?(old: unknown, from: number): T }
export interface Slice<T> { get(): T; change(fn: (d: T) => void): void }

/** const food = defineSlice('food', { initial: () => ({ fed: 0 }) });  food.get().fed;  food.change((d) => { d.fed++; }) */
export function defineSlice<T extends object>(id: string, def: SliceDef<T>): Slice<T> {
  const v = def.version ?? 1;
  const get = (): T => {
    const all = game.state.slices, cur = all[id];
    if (cur && cur.v === v) return cur.data as T;
    let data = def.initial();
    if (cur) try { data = def.migrate ? def.migrate(cur.data, cur.v) : { ...data, ...(cur.data as object) }; } catch (e) { console.error(`[slice:${id}] 옮기기 실패`, e); }
    all[id] = { v, data }; return data;
  };
  return { get, change: (fn) => game.change(() => fn(get())) };
}
