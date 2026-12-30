// family.ts — 그 자리에 사는 판다가 누구이고 어떤 판다인지. 성격·취향·좋아하는 곳·한마디는 언제나 여기로 묻는다.
import type { Zone } from '../panda/panda';
import type { GameState, PandaRecord } from './state';
import { FAMILY, TOY_FAVORITE, type FoodId, type PandaId, type Taste, type Temper, type ToyId } from './tuning';

export interface Traits { temper: Temper; petSpot: Zone; taste: Record<FoodId, Taste>; about: string; /** 제일 좋아하는 놀이 */ toys: [ToyId, ToyId] }
/** 기록에 적힌 값이 있으면 그것을, 없으면 처음 식구의 표를 쓴다 */
export function traitsOf(p: { id: PandaId } & Partial<Traits>): Traits { const m = FAMILY.find((q) => q.id === p.id)!; return { temper: p.temper ?? m.temper, petSpot: p.petSpot ?? m.petSpot, taste: p.taste ?? m.taste, about: p.about ?? m.about, toys: p.toys ?? TOY_FAVORITE[p.id] }; }
/** 그날 그 자리에 살던 판다. 이사한 날까지는 떠난 판다의 날이다 */
export const residentOn = (s: Pick<GameState, 'pandas' | 'alumni'>, id: PandaId, day: number): PandaRecord => s.alumni.find((a) => a.id === id && day <= a.left) ?? s.pandas.find((p) => p.id === id)!;
