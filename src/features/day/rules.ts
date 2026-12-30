// rules.ts — 오늘의 돌봄을 고르고, 무엇을 하면 도장이 찍히는지 정하는 순수한 규칙. 그림을 모른다.
import type { GameEvents } from '../../game/events';
import { DAY, type PandaId } from '../../game/tuning';

export type TaskId = 'pet' | 'feed' | 'hug' | 'play' | 'weigh' | 'brush' | 'clean' | 'check' | 'twins';
/** 돌봄으로 치는 사건들 */
export const CARE_EVENTS = ['tapped', 'petted', 'hugged', 'fed', 'played', 'weighed', 'brushed', 'checked', 'cleaned', 'placed', 'discovered'] as const;
export type CareEvent = (typeof CARE_EVENTS)[number];
export interface Task {
  /** 도장에 그리는 소품 */ icon: string;
  /** 이 일을 하는 도구. 없으면 맨손 */ tool?: 'food' | 'play' | 'care';
  /** 쟁반에서 고를 것의 이름 */ pick?: RegExp;
  hint: string; done: string;
}
export const TASKS: Record<TaskId, Task> = {
  pet: { icon: 'hand', hint: '판다를 살살 문질러 보세요', done: '쓰다듬어 주었어요' },
  feed: { icon: 'apple', tool: 'food', hint: '판다에게 밥을 줘 보세요', done: '맛있게 먹었어요' },
  hug: { icon: 'hug', hint: '판다를 꼭 안아 주세요', done: '꼭 안아 주었어요' },
  play: { icon: 'ball', tool: 'play', hint: '판다랑 같이 놀아 보세요', done: '신나게 놀았어요' },
  weigh: { icon: 'scale', tool: 'care', pick: /체중계|몸무게/, hint: '판다를 체중계에 올려 보세요', done: '몸무게를 쟀어요' },
  brush: { icon: 'day-comb', tool: 'care', pick: /빗(?!자루)/, hint: '빗으로 털을 빗어 주세요', done: '털이 보송보송해요' },
  clean: { icon: 'day-broom', tool: 'care', pick: /빗자루|청소/, hint: '빗자루로 응가를 치워 주세요', done: '마당이 깨끗해요' },
  check: { icon: 'day-scope', tool: 'care', pick: /청진기|진찰/, hint: '청진기로 콩닥콩닥 들어 보세요', done: '모두 튼튼해요' },
  twins: { icon: 'day-twins', hint: '쌍둥이를 살살 돌봐 주세요', done: '쌍둥이를 돌봐 주었어요' },
};
const HEALTH: TaskId[] = ['weigh', 'brush', 'clean', 'check'];

/**
 * 그날의 돌봄 4가지. 같은 날이면 언제 불러도 같다.
 * 첫날은 쉬운 것만. 둘째 날부터 건강 살피기가 하나씩 돌아가며 들어오고, 쌍둥이가 태어나면 쌍둥이 돌보기가 늘 들어온다.
 */
export function pickTasks(day: number, twins: boolean): TaskId[] {
  if (day <= 1) return ['pet', 'feed', 'hug', 'play'];
  const n = HEALTH.length, health = HEALTH[(day - 2) % n], heart: TaskId = day % 2 ? 'hug' : 'pet';
  if (!twins) return [heart, 'feed', 'play', health];
  if (day % 3 === 0) return ['feed', 'twins', health, HEALTH[(day - 2 + n / 2) % n]]; // 사흘에 한 번은 건강 살피는 날
  return [day % 2 ? 'feed' : heart, 'twins', 'play', health];
}

const DIRECT: Partial<Record<CareEvent, TaskId>> = { petted: 'pet', fed: 'feed', hugged: 'hug', played: 'play', weighed: 'weigh', brushed: 'brush', checked: 'check', cleaned: 'clean' };
const TWINS: PandaId[] = ['gom', 'hu'];
/** 이 사건으로 찍히는 도장들. taps: 오늘 톡톡 누른 수, cradling: 엄마가 쌍둥이를 품에 안고 있는지 */
export function stampsFor<K extends CareEvent>(event: K, e: GameEvents[K], { taps = 0, cradling = false } = {}): TaskId[] {
  const out: TaskId[] = [], direct = DIRECT[event], panda = 'panda' in e ? e.panda : undefined; if (direct) out.push(direct);
  if (event === 'tapped' && taps >= DAY.tapsToPet) out.push('pet');
  if (panda && event !== 'discovered' && ((TWINS.includes(panda) && event !== 'played') || (panda === 'mom' && cradling && (event === 'petted' || event === 'hugged')))) out.push('twins'); // 품에 있는 아기는 엄마째로 쓰다듬는다
  return out;
}
