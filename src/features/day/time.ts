// time.ts — 지금이 몇 시이고 다음에 무슨 일이 오는지. 그림을 모르는 순수한 규칙.
import { game } from '../../game/game';
import { daysToMilestone } from '../../game/growth';
import { CLOCK } from '../../game/tuning';
import type { DayState, Phase } from './state';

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
type Now = Pick<DayState, 'hour' | 'phase' | 'wave' | 'tasks' | 'done' | 'gifts'>;
/** 오늘 아직 오지 않은 다음 부탁의 시각. 부탁은 시각보다 먼저 올 수 있으므로 시계가 아니라 마지막으로 온 것(wave)을 본다 */
export const nextWave = (s: Pick<Now, 'wave'>) => CLOCK.wishes.find((h) => h > s.wave);
const allDone = (s: Now) => s.tasks.length > 0 && s.tasks.every((t) => s.done.includes(t.id));
/** 부탁을 다 들어주고 선물도 다 열어서, 낮에 할 부탁이 없는 때 */
export const idle = (s: Now) => s.phase === 'care' && !s.gifts && allDone(s);
/** 오늘 올 부탁까지 모두 끝났다. 해질녘부터는 새 부탁이 오지 않는다 */
export const finished = (s: Now) => s.phase !== 'night' && !s.gifts && allDone(s) && (s.phase === 'dusk' || !nextWave(s));
/** 지금 올 차례인 부탁의 시각: 정해진 시각이 됐거나, 할 부탁이 없는 채로 rested 초를 놀았거나. 아직이면 null */
export function dueWave(s: Now, rested: number): number | null { if (s.phase !== 'care') return null; const wave = waveAt(s.hour); if (wave > s.wave) return wave; return idle(s) && rested >= CLOCK.soon ? nextWave(s) ?? null : null; }
/** 줄이 바뀌어도 말이 끊기지 않게 붙여 둔다 */
export const FREE = '오늘 부탁은 다 들어줬으니 마음껏\u00a0놀거나 시간을\u00a0빨리\u00a0돌려요';
/** 다음에 무슨 일이 일어나는지 한 문장. 하나도 못 들어줬으면 새 부탁이 오지 않는다 */
export function nextText(s: Now): string {
  const { hour, phase } = s;
  if (phase === 'night') return '모두 자고 있어요'; if (hour >= CLOCK.night) return '모두 자러 가고 있어요'; if (hour >= CLOCK.dusk) return `${hourText(CLOCK.night)}에 모두 자러 가요`;
  const wave = nextWave(s); if (allDone(s)) return s.gifts ? (wave ? '선물을 열면 새 부탁이 와요' : '선물이 기다리고 있어요') : wave ? '조금 뒤에 새 부탁이 와요' : FREE;
  return wave && s.done.length ? `${hourText(wave)}에 새 부탁이 와요` : `${hourText(CLOCK.dusk)}에 해가 져요`;
}
/** 다음 좋은 일(성장·이사·탄생)까지 남은 날. 쌍둥이의 순환이 이어지므로 언제나 있다 */
export function daysToNews(day: number, born = game.twinsBorn): number { return daysToMilestone(day, born); }
const DAYS = ['', '하루', '이틀', '사흘', '나흘'];
export const newsSoon = (left: number) => (left === 1 ? '내일 좋은 일이 있어요' : `${DAYS[left] ?? left + '일'} 뒤에 좋은 일이 있어요`);
