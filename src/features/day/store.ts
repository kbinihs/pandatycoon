// store.ts — 저장 조각과, 저장하지 않는 "지금 화면"의 상태
import { useEffect, useReducer } from 'preact/hooks';
import { bus, defineSlice } from '../../kit';
import type { TaskId } from './rules';
import { emptyDay } from './state';

declare module '../../game/events' {
  interface GameEvents {
    /** 오늘의 돌봄이 정해졌다. 같은 날 다시 열면 아직 남은 것만. 예: clean 이 있으면 돌봄 기능이 응가를 꼭 하나 둔다 */
    dayTasks: { day: number; tasks: string[] };
  }
}
export const save = defineSlice('day', { initial: emptyDay });
/** 화면에서만 쓰는 것 */
export const live = {
  /** 도장이 이미 찍혀 보이는 일 */ shown: new Set<TaskId>(), /** 방금 찍힌 도장 */ fresh: null as TaskId | null,
  /** 손가락 안내. auto: 첫날 저절로 나온 것 */ hint: null as { task: TaskId; left: number; auto: boolean; card: boolean } | null,
  /** 놓여 있는 선물의 자리(마을 좌표)와 열린 정도 */ gift: null as { x: number; y: number; open: boolean; landed: boolean } | null,
  /** 상단으로 날아가는 잎 */ fly: null as { x: number; y: number; key: number } | null,
};
const subs = new Set<() => void>();
export const changed = () => { for (const f of [...subs]) f(); };
export const useLive = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); g(); return () => { subs.delete(g); }; }, []); return live; };
export const sfx = (name: string) => bus.emit('sfx', { name });
