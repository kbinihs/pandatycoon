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

// ---------- 놀이·꾸미기 ----------
// (놀이, 가게, 놓는 물건의 조정값은 이 줄 아래에)

// ---------- 하루·선물·소리 ----------
// (오늘의 돌봄, 선물, 축하 장면, 소리의 조정값은 이 줄 아래에)

// ---------- 마을 다듬기 ----------
// (화면 맞춤, 자리 잡기, 판다 찾기의 조정값은 이 줄 아래에)
export const VIEW = {
  /** 세로 화면에서 가로로 보이는 마을 폭: 폭 390px일 때, 그보다 1px 넓어질 때마다 더 */ tall: 360, tallPer: 0.32,
  /** 가로 화면에서 보이는 마을 폭 */ wide: 1090,
  /** 뒷줄 판다의 귀 끝부터 앞줄 발끝까지의 높이. 위 표시와 아래 도구 줄 사이에 다 들어가야 한다 */ stage: 450,
  /** 가로 화면에서 지붕까지 보이려면 더 필요한 높이 */ house: 80,
  /** 앞줄 판다의 발이 이 높이(마을 단위)에 온다. 도구 줄 바로 위 */ foot: 818,
  /** 도구 줄이 없을 때 발아래에 남기는 화면(px), 도구 줄과 발 사이 틈(px), 쟁반이 커도 이만큼(화면 비율)까지만 올라간다 */ floorMin: 36, floorGap: 8, /** 세로로 여유가 있으면 발아래에 더 띄우는 틈(px). 판다를 고르면 뜨는 버튼이 여기 들어간다 */ floorAir: 58, floorMax: 0.36,
};
export const SPACE = {
  /** 얼굴이 이만큼(0~1) 가려지면 자리를 비켜 준다 */ shy: 0.3,
  /** 자리를 고를 때 얼굴을 가리는 자리를 얼마나 싫어할지 */ dislike: 320,
  /** 화면 안에 있던 판다가 화면 밖 자리를 고르기 싫어하는 정도 */ offscreen: 170,
  /** 걸어갈 때 앞뒤로 돌아가 볼 수 있는 폭 */ bends: [0, 35, -35, 70, -70, 110, -110, 160, -160],
  /** 만진 판다를 화면이 따라가는 시간(초), 화면 가장자리에서 남기는 폭 */ follow: 6, followMargin: 92,
};
export const TRICK = {
  /** 재롱을 다른 행동보다 얼마나 자주 할지 */ often: 0.42, /** 같은 재롱을 다시 하고 싶어지기까지(PACE.bored 의 몇 배) */ cool: 2.2,
  /** 마을에서 같은 재롱이 다시 나오기까지(초) */ fresh: 70, /** 하품이 옮을 확률 */ catching: 0.65,
  /** 판다마다 좋아하는 재롱과 그 정도. 없으면 안 한다 */
  love: {
    yawn: { mom: 0.6, dad: 0.9, first: 0.5, gom: 0.6, hu: 0.3 }, itch: { mom: 0.4, dad: 1, first: 0.3, gom: 0.5, hu: 0.7 },
    sneeze: { mom: 0.6, dad: 0.7, first: 0.6, gom: 0.6, hu: 0.6 }, butterfly: { mom: 0.4, first: 0.9, gom: 1.1 },
    shimmy: { dad: 0.9, first: 0.7, hu: 1 }, doze: { mom: 0.3, dad: 0.9, first: 0.5, gom: 0.6 },
    flop: { dad: 0.7, first: 0.5, hu: 0.9 }, daze: { dad: 0.4, first: 0.6, hu: 0.8 }, spin: { first: 0.4, hu: 1.1 },
    wash: { mom: 1.2, gom: 0.6 }, peek: { first: 1, gom: 0.7 }, toes: { first: 0.7, gom: 0.8, hu: 0.6 }, hiccup: { first: 0.5, gom: 0.4, hu: 0.5 },
    pounce: { hu: 1, first: 0.4 }, lean: { mom: 0.8, dad: 0.5, gom: 0.8, hu: 0.3 }, bellyride: { dad: 1.5 },
  } as Record<string, Partial<Record<PandaId, number>>>,
};
export const PET = {
  /** 스스로 문질러 쓰다듬기를 이만큼 하면 손 그림 안내가 사라진다 */ hintUntil: 3, /** 톡 누른 반응이 끝나고 안내가 뜨기까지, 안내가 떠 있는 시간(초) */ hintDelay: 0.35, hint: 5.2,
  /** "쓰다듬기" 버튼을 누르면 손이 대신 쓰다듬는 시간(초) */ auto: 2.8, /** 마을에 그리는 손의 크기 */ hand: 0.5,
  /** 하트가 손가락보다 이만큼(px) 위에서 뜬다 */ above: 62,
};
export const FIND = { /** 얼굴 표시의 크기(px) */ size: 66, /** 얼굴이 화면 끝에서 이만큼(마을 단위) 안으로 들어와야 보이는 것으로 친다 */ edge: 8 };
export const CHASE = {
  /** 손가락을 따라가고 싶은 마음. 1이면 언제나 */ love: { first: 1, hu: 0.35 } as Partial<Record<PandaId, number>>,
  /** 땅을 이만큼(초) 누르고 있으면 알아챈다 */ notice: 0.12, /** 손을 뗀 뒤 그 자리에서 기다리는 시간 */ wait: 1.6,
};
