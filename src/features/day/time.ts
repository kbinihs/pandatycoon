// time.ts — 지금이 하루 중 언제이고 다음에 무슨 일이 오는지. 그림을 모르는 순수한 규칙.
import { MILESTONES } from '../../game/tuning';
import type { Phase } from './state';

/** 아침 → 낮 → 저녁 → 밤 */
export type Hour = 'morning' | 'noon' | 'evening' | 'night';
export const HOUR: Record<Hour, string> = { morning: '아침', noon: '낮', evening: '저녁', night: '밤' };
export interface Clock { hour: Hour; /** 하루가 어디까지 왔는지 0~1. 해가 이만큼 하늘을 건넜다 */ at: number }
/** 도장 하나마다 해가 한 칸 간다. 넷을 다 모으면 서쪽 하늘에 걸리고, 해질녘에 산으로 내려간다 */
export function clockOf(phase: Phase, stamps: number, all: number): Clock {
  if (phase === 'night') return { hour: 'night', at: 1 }; if (phase === 'dusk') return { hour: 'evening', at: 0.94 };
  const n = Math.min(stamps, all); return { hour: n ? 'noon' : 'morning', at: stampAt(n, all) };
}
/** n번째 도장까지 모았을 때 해가 있는 자리 */
export const stampAt = (n: number, all: number) => 0.1 + (n / Math.max(1, all)) * 0.68;
const COUNT = ['', '하나', '둘', '셋', '넷'];
/** 다음에 무슨 일이 일어나는지 한 문장 */
export function nextText(phase: Phase, stamps: number, all: number): string {
  if (phase === 'night') return '모두 자고 있어요, 아침에 다시 만나요'; if (phase === 'dusk') return '해가 지면 모두 자러 가요'; if (phase === 'gift') return '선물을 열면 해가 져요';
  const left = Math.max(0, all - stamps); return !left ? '곧 선물이 와요' : left === all ? `도장 ${COUNT[left] ?? left}을 모으면 저녁이 와요` : `도장 ${COUNT[left] ?? left}${left === 1 ? '만' : '을'} 더 모으면 저녁이 와요`;
}
/** 다음 좋은 일(성장·탄생)까지 남은 날. 더 없으면 null */
export function daysToNews(day: number): number | null { const m = MILESTONES.map((q) => q.day).filter((d) => d > day).sort((a, b) => a - b)[0]; return m ? m - day : null; }
const DAYS = ['', '하루', '이틀', '사흘', '나흘'];
export const newsSoon = (left: number) => (left === 1 ? '내일 좋은 일이 있어요' : `${DAYS[left] ?? left + '일'} 뒤에 좋은 일이 있어요`);
