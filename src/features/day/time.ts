// time.ts — 지금이 몇 시이고 다음에 무슨 일이 오는지. 그림을 모르는 순수한 규칙.
import { game } from '../../game/game';
import { daysToMilestone } from '../../game/growth';
import { CLOCK } from '../../game/tuning';
import type { Phase } from './state';

/** 하늘 그림의 네 모습: 아침 → 낮 → 저녁 → 밤 */
export type Sky = 'morning' | 'noon' | 'evening' | 'night';
export interface Clock { sky: Sky; /** 하루가 어디까지 왔는지 0~1. 해가 이만큼 하늘을 건넜다 */ at: number }
/** 그 시각에 해가 있는 자리 */
export const sunAt = (hour: number) => Math.min(1, Math.max(0, (hour - CLOCK.start) / (CLOCK.night - CLOCK.start)));
export const clockOf = (hour: number, phase: Phase): Clock => ({ at: sunAt(hour), sky: phase === 'night' ? 'night' : hour >= CLOCK.dusk ? 'evening' : hour >= 12 ? 'noon' : 'morning' });
/** 시각을 쉬운 말로. 분은 말하지 않는다: 아침 9시, 낮 2시, 저녁 6시 */
export const hourText = (hour: number) => { const h = Math.floor(hour); return `${h < 12 ? '아침' : h < CLOCK.dusk ? '낮' : '저녁'} ${h > 12 ? h - 12 : h}시`; };
export const nowText = (hour: number, phase: Phase) => (phase === 'night' ? '밤' : hourText(hour));
/** 이 시각까지 마지막으로 새 부탁이 온 시각 */
export const waveAt = (hour: number) => CLOCK.wishes.filter((h) => h <= hour).pop() ?? CLOCK.wishes[0];
/** 다음에 무슨 일이 일어나는지 한 문장. done: 들어준 부탁의 수(하나도 없으면 새 부탁이 오지 않는다) */
export function nextText(hour: number, phase: Phase, done: number): string {
  if (phase === 'night') return '모두 자고 있어요'; if (hour >= CLOCK.night) return '모두 자러 가고 있어요'; if (hour >= CLOCK.dusk) return `${hourText(CLOCK.night)}에 모두 자러 가요`;
  const wave = CLOCK.wishes.find((h) => h > hour); return wave && done ? `${hourText(wave)}에 새 부탁이 와요` : `${hourText(CLOCK.dusk)}에 해가 져요`;
}
/** 다음 좋은 일(성장·이사·탄생)까지 남은 날. 쌍둥이의 순환이 이어지므로 언제나 있다 */
export function daysToNews(day: number, born = game.twinsBorn): number { return daysToMilestone(day, born); }
const DAYS = ['', '하루', '이틀', '사흘', '나흘'];
export const newsSoon = (left: number) => (left === 1 ? '내일 좋은 일이 있어요' : `${DAYS[left] ?? left + '일'} 뒤에 좋은 일이 있어요`);
