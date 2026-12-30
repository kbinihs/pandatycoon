// rules.ts — 몸무게 기록과 심장 박자의 규칙. 그림을 모르는 순수한 함수들.
import { CARE } from '../../game/tuning';

/** 잰 기록: 돌본 날과 몸무게(kg) */
export interface Weighed { d: number; kg: number }
/** 기록에 더한다. 같은 날 다시 재면 그날 것을 바꾼다 */
export const record = (log: Weighed[], d: number, kg: number): Weighed[] => [...log.filter((q) => q.d !== d), { d, kg }].sort((a, b) => a.d - b.d).slice(-CARE.keep);
/** 지난번(더 이른 날)보다 는 양. 처음 재면 null */
export function gain(log: Weighed[], d: number, kg: number): number | null { const old = log.filter((q) => q.d < d); return old.length ? Math.round((kg - old[old.length - 1].kg) * 1000) / 1000 : null; }
/** 아이가 읽기 쉬운 몸무게: 1kg이 안 되면 g, 큰 판다는 반올림 */
export const showKg = (kg: number) => (kg < 0.9995 ? `${Math.round(kg * 1000)}g` : kg < 40 ? `${Math.round(kg * 10) / 10}kg` : `${Math.round(kg)}kg`);
/** 카드의 한 줄. 아기에게는 얼마나 컸는지 */
export const gainText = (up: number | null, grown: boolean) => (up === null ? '처음 재 봤어요' : up >= 0.005 ? `지난번보다 ${showKg(up)} 늘었어요` : grown ? '지난번과 똑같아요' : '오늘도 튼튼해요');
/** 1분에 뛰는 수. 어릴수록 빠르다 */
export function beats(age: number) { const [born, baby, grown] = CARE.beats; return Math.round(age < 1 ? born + (baby - born) * Math.max(0, age) : age >= 3 ? grown : baby + ((grown - baby) * (age - 1)) / 2); }
/** 저울 바늘의 각도(라디안). 200g도 100kg도 움직임이 보이게 */
export const needle = (kg: number) => (kg <= 0 ? -2.1 : -2.1 + 4.2 * Math.min(1, Math.log10(1 + kg * 9) / 3.15));
