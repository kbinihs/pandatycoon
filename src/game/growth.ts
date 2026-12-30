// growth.ts — 돌본 날로 나이·몸무게·할 수 있는 일을 셈하는 순수 함수들
import { ABILITY, GROWTH, LIFE, MILESTONES, WEIGHT, type Ability, type GrowthKind, type Milestone } from './tuning';
import type { PandaRecord } from './state';

const along = (table: [number, number][], x: number): number => {
  if (x <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) { const [x1, y1] = table[i], [x0, y0] = table[i - 1]; if (x < x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0); }
  return table[table.length - 1][1];
};
export type Stage = 'newborn' | 'baby' | 'child' | 'adult';
type Born = Pick<PandaRecord, 'growth' | 'bornDay'>;

export const isBorn = (p: Born, day: number) => day >= p.bornDay;
/** 나이 0~3. 태어나기 전이면 0 */
export const ageOn = (p: Born, day: number) => along(GROWTH[p.growth], Math.max(0, day - p.bornDay));
export const stageOf = (age: number): Stage => (age < 0.5 ? 'newborn' : age < 2 ? 'baby' : age < 3 ? 'child' : 'adult');
export const eyesOpen = (age: number) => age >= 0.25;
export const can = (p: Born, what: Ability, day: number) => day - p.bornDay >= ABILITY[p.growth][what];
/** 며칠째에 무슨 일이 있는지. 쌍둥이의 일은 무리마다 되풀이된다. born: 쌍둥이 자리에 사는(또는 곧 태어날) 무리의 태어난 날. 어느 무리의 것이든 답은 같다 */
export function milestonesOn(day: number, born: number = LIFE.first): Milestone[] {
  const N = LIFE.next, t = day > LIFE.first ? (((day - born) % N) + N) % N || N : -1; return MILESTONES.filter((m) => (m.after === undefined ? m.day === day : m.after === t)).map((m) => (m.day === day ? m : { ...m, day }));
}
/** 다음 새로운 일까지 남은 날. 순환이 끝없이 이어지므로 언제나 있다 */
export function daysToMilestone(day: number, born?: number): number { let n = 1; while (!milestonesOn(day + n, born).length && n <= LIFE.next) n++; return n; }
/** 몸무게(kg). 소수 첫째 자리(아주 작을 때는 둘째 자리)까지 */
export function weightOn(p: Born & { dna: { chub: number; size: number } }, day: number): number {
  const kg = along(WEIGHT, ageOn(p, day)) * (1 + p.dna.chub * 0.08) * p.dna.size, d = kg < 5 ? 100 : 10;
  return Math.round(kg * d) / d;
}
export type { GrowthKind };
