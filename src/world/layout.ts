// layout.ts — 마을의 자리. 단위는 "마을 단위"이고 마을 폭이 1200이다.
import type { PandaId } from '../game/tuning';
import { clamp, lerp } from '../panda/paint';

export const WORLD = { w: 1200, /** 풀밭의 앞쪽 끝(도구 줄에 가려지는 언저리) */ bottom: 920, horizon: 452 };
/** 그려 둔 배경의 왼쪽·오른쪽·아래 끝 */
export const PAINTED = { x0: -90, x1: WORLD.w + 90, bottom: 1062 };
/** 판다가 걸어 다니는 땅 */
export const GROUND = { x0: 70, x1: 1130, y0: 575, y1: 800 };
/** 판다의 그림 크기. 멀리 있을수록 작다 */
export const PANDA_SIZE = 0.62;
export const depth = (y: number) => lerp(0.88, 1.1, clamp((y - 560) / 240));
/** 아기는 실제 비율보다 조금 크게 그려야 아이폰에서도 누르기 쉽다 */
export const kidBoost = (age: number) => (age < 0.5 ? 1.05 : lerp(1.32, 1, clamp((age - 1) / 1.6)));

export interface Spot { x: number; y: number }
export const SPOTS = {
  /** 모여서 반기는 곳 */ gather: { x: 640, y: 725 }, /** 밥 먹는 자리 */ dining: { x: 292, y: 610 }, /** 집 앞 */ home: { x: 868, y: 600 }, /** 아기 포대기 자리 */ nest: { x: 800, y: 676 },
} satisfies Record<string, Spot>;

export interface Bed extends Spot { dir: -1 | 1 }
/** 잠자리: 엄마 아빠가 머리를 맞대고, 아이들은 그 앞에 */
const BEDS: Record<PandaId, Bed> = { mom: { x: 656, y: 662, dir: 1 }, dad: { x: 902, y: 622, dir: -1 }, first: { x: 738, y: 774, dir: 1 }, gom: { x: 604, y: 744, dir: 1 }, hu: { x: 926, y: 738, dir: -1 } };
/** 엄마가 갓난아기를 안고 자는 동안은 그 옆에 */
const NEST_BEDS: Partial<Record<PandaId, Bed>> = { dad: { x: 596, y: 640, dir: 1 }, first: { x: 676, y: 744, dir: 1 } };
export const BED_CENTER = 766;
export const bedOf = (id: PandaId, nursing: boolean): Bed => (nursing && NEST_BEDS[id]) || BEDS[id];

export interface Slot extends Spot { id: string; /** 이 자리에 놓는 물건의 크기 배율 */ k: number; row: 'back' | 'front' }
/** 놀이터 빈 자리 6곳. (x, y)는 물건의 바닥 가운데 */
export const SLOTS: Slot[] = [
  { id: 'a', x: 470, y: 560, k: 1, row: 'back' }, { id: 'b', x: 648, y: 548, k: 1, row: 'back' }, { id: 'c', x: 1128, y: 590, k: 0.95, row: 'back' },
  { id: 'd', x: 104, y: 700, k: 1.05, row: 'front' }, { id: 'e', x: 404, y: 772, k: 1.1, row: 'front' }, { id: 'f', x: 1000, y: 778, k: 1.1, row: 'front' },
];
