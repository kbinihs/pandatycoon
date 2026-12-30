// state.ts — 저장되는 것의 모양과 처음 값. 여기 있는 것만 기기에 저장된다.
import { PRESETS, type DNA } from '../panda/dna';
import { FAMILY, START_LEAVES, type GrowthKind, type PandaId, type Role, type Temper } from './tuning';

/** 저장 형식이 바뀌면 올리고, migrate.ts 에 바꾸는 법을 적는다 */
export const SCHEMA = 1;

export interface PandaRecord {
  id: PandaId; name: string; role: Role; dna: DNA; growth: GrowthKind; bornDay: number; temper: Temper;
  /** 아이가 찾아낸 좋아하는 것. 예: 'pet:head', 'food:apple', 'toy:ball' */
  found: string[];
}
export interface GameState {
  schema: number;
  /** 사육사 이름. 이 기기에만 저장한다 */
  keeper: string;
  sound: boolean;
  /** 돌본 날(1부터). 0이면 아직 시작 전 */
  day: number;
  /** 마지막으로 새 하루를 연 실제 날짜 YYYY-MM-DD */
  lastDate: string;
  leaves: number;
  pandas: PandaRecord[];
  /** 마을 자리 id → 놓은 물건 id */
  placed: Record<string, string | null>;
  /** 지나온 새로운 일 id → 돌본 날 */
  milestones: Record<string, number>;
  /** 기능별 조각. defineSlice 로만 다룬다 */
  slices: Record<string, { v: number; data: unknown }>;
}
export const newGame = (): GameState => ({
  schema: SCHEMA, keeper: '', sound: true, day: 0, lastDate: '', leaves: START_LEAVES,
  pandas: FAMILY.map((m) => ({ id: m.id, name: m.name, role: m.role, dna: { ...PRESETS[m.id] }, growth: m.growth, bornDay: m.bornDay, temper: { ...m.temper }, found: [] })),
  placed: {}, milestones: {}, slices: {},
});
