// layout.ts — 마을의 자리. 단위는 "마을 단위"이고 마을 폭이 1200이다.
import { clamp, lerp } from '../panda/paint';

export const WORLD = { w: 1200, /** 화면 아래 끝이 닿는 높이 */ bottom: 920, horizon: 452 };
/** 판다가 걸어 다니는 땅 */
export const GROUND = { x0: 70, x1: 1130, y0: 575, y1: 785 };
/** 판다의 그림 크기. 멀리 있을수록 작다 */
export const PANDA_SIZE = 0.62;
export const depth = (y: number) => lerp(0.88, 1.1, clamp((y - 560) / 240));
/** 아기는 실제 비율보다 조금 크게 그려야 아이폰에서도 누르기 쉽다 */
export const kidBoost = (age: number) => (age < 0.5 ? 1.05 : lerp(1.32, 1, clamp((age - 1) / 1.6)));

export interface Spot { x: number; y: number }
export const SPOTS = {
  /** 모여서 반기는 곳 */ gather: { x: 640, y: 725 }, /** 밥 먹는 자리 */ dining: { x: 292, y: 610 }, /** 집 앞 */ home: { x: 868, y: 600 }, /** 아기 포대기 자리 */ nest: { x: 778, y: 646 },
} satisfies Record<string, Spot>;

export interface Slot extends Spot { id: string; /** 이 자리에 놓는 물건의 크기 배율 */ k: number; row: 'back' | 'front' }
/** 놀이터 빈 자리 6곳. (x, y)는 물건의 바닥 가운데 */
export const SLOTS: Slot[] = [
  { id: 'a', x: 470, y: 560, k: 1, row: 'back' }, { id: 'b', x: 648, y: 548, k: 1, row: 'back' }, { id: 'c', x: 1128, y: 590, k: 0.95, row: 'back' },
  { id: 'd', x: 104, y: 700, k: 1.05, row: 'front' }, { id: 'e', x: 404, y: 772, k: 1.1, row: 'front' }, { id: 'f', x: 1000, y: 778, k: 1.1, row: 'front' },
];
