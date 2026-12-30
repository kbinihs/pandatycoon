// tuning.ts — 조정값은 모두 여기에 모은다. 규칙 코드에는 숫자를 직접 쓰지 않는다.
import type { Zone } from '../panda/panda';

// ---------- 식구 (설계서 3장) ----------
export type PandaId = 'mom' | 'dad' | 'first' | 'gom' | 'hu';
export type Role = 'mom' | 'dad' | 'kid';
/** 성격 4축, 0~1. 행동 선택의 가중치가 된다 */
export interface Temper { /** 대담함 */ bold: number; /** 활발함 */ active: number; /** 붙임성 */ social: number; /** 먹성 */ hungry: number }
export type FoodId = 'bamboo' | 'shoot' | 'carrot' | 'apple' | 'bread' | 'milk';
/** 음식을 좋아하는 정도: 2 아주 좋아함, 1 좋아함, 0 시큰둥 */
export type Taste = 0 | 1 | 2;
export type GrowthKind = 'grown' | 'first' | 'twin';
export interface Member {
  id: PandaId; name: string; role: Role; growth: GrowthKind;
  /** 태어난 돌본 날. 1이면 처음부터 있는 식구 */ bornDay: number;
  temper: Temper; /** 쓰다듬으면 특히 좋아하는 곳 */ petSpot: Zone; taste: Record<FoodId, Taste>;
  /** 수첩에 쓰는 한마디 */ about: string;
}
export const FAMILY: Member[] = [
  { id: 'mom', name: '파니', role: 'mom', growth: 'grown', bornDay: 1, temper: { bold: 0.35, active: 0.35, social: 0.75, hungry: 0.7 }, petSpot: 'head', taste: { bamboo: 1, shoot: 2, carrot: 1, apple: 1, bread: 1, milk: 1 }, about: '다정하고 꼼꼼한 엄마' },
  { id: 'dad', name: '판돌', role: 'dad', growth: 'grown', bornDay: 1, temper: { bold: 0.8, active: 0.5, social: 0.7, hungry: 0.95 }, petSpot: 'belly', taste: { bamboo: 1, shoot: 2, carrot: 0, apple: 2, bread: 1, milk: 0 }, about: '엉뚱한 장난꾸러기 아빠' },
  { id: 'first', name: '판디', role: 'kid', growth: 'first', bornDay: 1, temper: { bold: 0.75, active: 0.85, social: 1, hungry: 0.5 }, petSpot: 'cheek', taste: { bamboo: 1, shoot: 1, carrot: 1, apple: 2, bread: 1, milk: 2 }, about: '사육사를 제일 좋아하는 관심쟁이' },
  { id: 'gom', name: '누누', role: 'kid', growth: 'twin', bornDay: 5, temper: { bold: 0.1, active: 0.3, social: 0.5, hungry: 0.55 }, petSpot: 'back', taste: { bamboo: 1, shoot: 0, carrot: 0, apple: 1, bread: 1, milk: 2 }, about: '생각이 많은 신중이' },
  { id: 'hu', name: '누룽지', role: 'kid', growth: 'twin', bornDay: 5, temper: { bold: 1, active: 1, social: 0.8, hungry: 0.8 }, petSpot: 'belly', taste: { bamboo: 1, shoot: 1, carrot: 2, apple: 1, bread: 2, milk: 1 }, about: '먼저 뛰어드는 행동대장' },
];

// ---------- 자라기 (설계서 7장) ----------
/** [태어난 뒤 돌본 날 수, 나이]. 나이: 0 갓난아기, 0.3부터 눈을 뜸, 1 아기, 2 어린이, 3 어른. 사이는 고르게 이어진다 */
export const GROWTH: Record<GrowthKind, [day: number, age: number][]> = {
  grown: [[0, 3]],
  first: [[0, 1], [11, 2], [24, 3]],
  twin: [[0, 0], [1, 0.14], [2, 0.3], [3, 0.45], [4, 1], [25, 2], [38, 3]],
};
export type Ability = 'roll' | 'bamboo' | 'ride' | 'walk' | 'play';
/** 태어난 뒤 며칠째부터 할 수 있는지 */
export const ABILITY: Record<GrowthKind, Record<Ability, number>> = {
  grown: { roll: 0, bamboo: 0, ride: 0, walk: 0, play: 0 },
  first: { roll: 1, bamboo: 2, ride: 6, walk: 0, play: 0 },
  twin: { roll: 4, bamboo: 14, ride: 14, walk: 11, play: 4 },
};
export type MilestoneId = 'meet' | 'first-roll' | 'first-bamboo' | 'twins-born' | 'eyes-open' | 'twins-baby' | 'first-child' | 'first-steps' | 'first-grown' | 'twins-child';
export interface Milestone { day: number; id: MilestoneId; pandas: PandaId[]; text: string }
export const MILESTONES: Milestone[] = [
  { day: 1, id: 'meet', pandas: ['mom', 'dad', 'first'], text: '판다 가족을 처음 만났어요' },
  { day: 2, id: 'first-roll', pandas: ['first'], text: '{first}가 처음으로 굴렀어요' },
  { day: 3, id: 'first-bamboo', pandas: ['first'], text: '{first}가 처음으로 대나무를 먹었어요' },
  { day: 5, id: 'twins-born', pandas: ['gom', 'hu'], text: '쌍둥이가 태어났어요' },
  { day: 7, id: 'eyes-open', pandas: ['gom', 'hu', 'first'], text: '쌍둥이가 눈을 떴어요' },
  { day: 9, id: 'twins-baby', pandas: ['gom', 'hu'], text: '쌍둥이도 이제 같이 놀 수 있어요' },
  { day: 12, id: 'first-child', pandas: ['first'], text: '{first}가 어린이가 됐어요' },
  { day: 16, id: 'first-steps', pandas: ['gom', 'hu'], text: '쌍둥이가 첫 걸음마를 했어요' },
  { day: 25, id: 'first-grown', pandas: ['first'], text: '{first}가 다 자랐어요' },
  { day: 30, id: 'twins-child', pandas: ['gom', 'hu'], text: '쌍둥이가 어린이가 됐어요' },
];
/** 몸무게(kg): 나이별 기준값. 체형에 따라 조금 달라진다 */
export const WEIGHT: [age: number, kg: number][] = [[0, 0.2], [0.45, 1.6], [1, 9], [2, 38], [3, 104]];

// ---------- 살림 ----------
export const GIFT_LEAVES = 5;
export const START_LEAVES = 0;

// ---------- 손 ----------
export const HAND = {
  /** 이만큼(px) 움직이면 톡이 아니라 문지르기 */ rubStart: 12,
  /** 손을 뗐다 대도 쓰다듬기가 이어지는 시간(초) */ keep: 2.6,
  /** 하트 하나에 필요한 문지른 거리(px): 보통 / 좋아하는 곳 */ heartEvery: 190, heartEveryFav: 90,
  /** 쓰다듬었다고 치는 거리(px) */ pettedAt: 420, /** 좋아하는 곳을 알아챈 거리(px) */ foundAt: 260,
  /** 길게 누르면 안기(초) */ holdToHug: 0.65, /** 안아 주기 버튼이 보이는 시간(초) */ hugButton: 5,
  /** 아기가 품에서 잠들기까지 토닥임 수 */ patsToSleep: 7,
  /** 안은 채 이만큼(초) 지나면 안아 주었다고 친다 */ huggedAt: 1.6,
};

// ---------- 마을 ----------
export const PACE = {
  /** 1초에 걷는 걸음 바퀴 수: 어른 / 아기. 속도 = 보폭 × 이 값 */ cadence: 1.0, cadenceKid: 1.95, /** 뛸 때 몇 배로 */ run: 1.75,
  /** 같은 행동을 다시 하고 싶어지기까지(초) */ bored: 60,
  /** 행동과 행동 사이에 쉬는 시간(초) */ rest: [1.2, 4.5] as [number, number],
};

// ---------- 밥·돌봄·수첩 ----------
// (밥 주기, 건강 살피기, 수첩의 조정값은 이 줄 아래에)
/** 먹이 바구니에 놓이는 순서 */
export const FOODS: { id: FoodId; label: string }[] = [
  { id: 'bamboo', label: '대나무' }, { id: 'shoot', label: '죽순' }, { id: 'carrot', label: '당근' }, { id: 'apple', label: '사과' }, { id: 'bread', label: '판다빵' }, { id: 'milk', label: '우유' },
];
export const FEED = {
  /** 배가 부르기까지 먹는 수 = base + 먹성 × more */ base: 2, more: 3, /** 하나가 소화되는 시간(초) */ digest: 80, /** 아주 좋아하는 것은 배가 불러도 이만큼 더 */ sweet: 1,
  /** 시큰둥한 먹이를 그래도 받아 먹는 비율 */ sneaky: 0.3, /** 돌려준 먹이를 다른 판다가 와서 먹기까지(초) */ leftover: 1.6, /** 땅에 놓인 먹이의 최대 수 */ ground: 3,
  /** 먹이가 날아가는 시간(초) */ toss: 0.55, /** 땅에 놓인 먹이를 알아채는 거리(마을 단위) */ smell: 620,
};
export const CARE = {
  /** 한 번에 있을 수 있는 응가 수 */ poops: 2, /** 첫 응가까지, 그다음 응가까지(초) */ firstPoop: 45, poopEvery: 100, /** 낙엽 한 번에 */ leaves: 1,
  /** 빗질: 다 보송해지는 빗질 수, 한 번으로 치는 문지른 거리(px) */ combs: 5, combPx: 130, /** 보송보송함이 이어지는 시간(초), 부푸는 정도 */ fluffy: 70, puff: 0.07,
  /** 1분에 뛰는 수: 갓난아기, 아기, 어른 */ beats: [150, 120, 72] as [number, number, number], /** 들어 보는 박자 수 */ listen: 6,
  /** 누룽지가 빗자루를 붙잡는 비율 */ grab: 0.45, /** 몸무게 기록을 남기는 수 */ keep: 40,
};

// ---------- 놀이·꾸미기 ----------
// (놀이, 가게, 놓는 물건의 조정값은 이 줄 아래에)

// ---------- 하루·선물·소리 ----------
// (오늘의 돌봄, 선물, 축하 장면, 소리의 조정값은 이 줄 아래에)

// ---------- 마을 다듬기 ----------
// (화면 맞춤, 자리 잡기, 판다 찾기의 조정값은 이 줄 아래에)
