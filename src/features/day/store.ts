// store.ts — 저장 조각과, 저장하지 않는 "지금 화면"의 상태
import { useEffect, useReducer } from 'preact/hooks';
import { bus, defineSlice } from '../../kit';
import type { PandaId } from '../../game/tuning';
import { emptyDay, migrateDay } from './state';

declare module '../../game/events' {
  interface GameEvents {
    /** 부탁이 정해졌다(아침, 그리고 새 부탁이 올 때마다). 아직 못 들어준 것만. 예: clean 이 있으면 돌봄 기능이 응가를 꼭 하나 둔다 */
    dayTasks: { day: number; tasks: string[] };
    /** 오늘 부탁받은 먹이(아직 못 들어준 것). 배가 불러도 이것은 먹는다. food 가 비어 있으면 무엇이든 */
    wantedFood: { panda: PandaId; food: string }[];
    /** 오늘 놀이기구를 타고 싶다고 한 판다. 그 기구를 누르면 이 판다가 먼저 간다 */
    wantedRide: { panda: PandaId; toy: string }[];
  }
}
export const save = defineSlice('day', { initial: emptyDay, version: 3, migrate: migrateDay });
/** 화면에서만 쓰는 것 */
export const live = {
  /** 도장이 이미 찍혀 보이는 일 */ shown: new Set<string>(), /** 방금 찍힌 도장 */ fresh: null as string | null,
  /** 손가락 안내. auto: 첫날 저절로 나온 것 */ hint: null as { task: string; left: number; auto: boolean; card: boolean } | null,
  /** 놓여 있는 선물의 자리(마을 좌표)와 열린 정도 */ gift: null as { x: number; y: number; open: boolean; landed: boolean } | null,
  /** 위쪽 하늘 표시를 눌러 연 카드 */ card: false, /** 시계와 빠르기 버튼을 가리키는 안내가 떠 있을 남은 시간(초) */ tip: 0,
  /** 상단으로 날아가는 잎 */ fly: null as { x: number; y: number; n: number; key: number } | null,
};
const subs = new Set<() => void>();
export const changed = () => { for (const f of [...subs]) f(); };
export const useLive = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); g(); return () => { subs.delete(g); }; }, []); return live; };
export const sfx = (name: string) => bus.emit('sfx', { name });
