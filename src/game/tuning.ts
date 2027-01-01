// tuning.ts — 조정값은 모두 여기에 모은다. 규칙 코드에는 숫자를 직접 쓰지 않는다.
import type { Zone } from '../panda/panda';

// ---------- 식구 (설계서 3장) ----------
export type PandaId = 'mom' | 'dad' | 'first' | 'gom' | 'hu';
/** 쌍둥이 자리 둘. 다 자라면 떠나고 새 아기가 들어온다 */
export type TwinId = 'gom' | 'hu';
export const TWINS: TwinId[] = ['gom', 'hu'];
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
/** 처음 식구. 새로 태어난 쌍둥이의 성격과 취향은 저장된 기록에 있으므로, 찾을 때는 언제나 family.ts 의 traitsOf 로 */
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
/** 쌍둥이 자리의 순환. 다 자란 쌍둥이는 옆 마을로 이사하고, 그 자리에 새 쌍둥이가 태어나 처음부터 되풀이된다 */
export const LIFE = {
  /** 첫 쌍둥이가 태어나는 돌본 날 */ first: 5,
  /** 태어난 뒤 며칠째에: 눈 뜸, 같이 놂, 첫 걸음마, 어린이, 다 자람, 이사, 새 쌍둥이 탄생 */ eyes: 2, play: 4, walk: 11, child: 25, grown: 38, move: 40, next: 42,
  /** 새 쌍둥이의 성격이 정해지는 폭. 앞자리는 조심스러운 쪽, 뒷자리는 씩씩한 쪽이라 늘 서로 다르다(판다마다 다른 몸짓도 이 자리를 따라간다) */
  temper: { gom: { bold: [0.05, 0.4], active: [0.2, 0.55], social: [0.4, 1], hungry: [0.35, 0.95] }, hu: { bold: [0.65, 1], active: [0.65, 1], social: [0.5, 1], hungry: [0.4, 1] } } as Record<TwinId, Record<keyof Temper, [number, number]>>,
  /** 둘의 생김새가 이만큼은 달라야 한다(눈무늬·귀·털빛 차이의 합). 모자라면 다시 섞어 본다 */ differ: 1.5, tries: 24,
  /** 아이가 이름을 비워 두었을 때 쓰는 이름. 둘씩 짝 */ names: [['보리', '콩이'], ['단추', '도토리'], ['호두', '밤톨이'], ['두부', '만두'], ['구름이', '몽실이'], ['모찌', '찹쌀이'], ['버찌', '자두'], ['꼬물이', '꿈틀이'], ['솜이', '방울이'], ['감자', '옥수수']] as [string, string][],
};
export type MilestoneId = 'meet' | 'first-roll' | 'first-bamboo' | 'twins-born' | 'eyes-open' | 'twins-baby' | 'first-child' | 'first-steps' | 'first-grown' | 'twins-child' | 'twins-grown' | 'twins-move' | 'twins-new';
export interface Milestone { /** 처음 일어나는 돌본 날 */ day: number; /** 쌍둥이가 태어난 뒤 이만큼 지나면. 무리마다 되풀이된다. 없으면 한 번뿐인 일 */ after?: number; id: MilestoneId; pandas: PandaId[]; text: string }
/** 새로운 일의 목록. 며칠째에 무슨 일이 있는지는 growth.ts 의 milestonesOn 에게 묻는다 */
export const MILESTONES: Milestone[] = [
  { day: 1, id: 'meet', pandas: ['mom', 'dad', 'first'], text: '판다 가족을 처음 만났어요' },
  { day: 2, id: 'first-roll', pandas: ['first'], text: '{first}가 처음으로 굴렀어요' },
  { day: 3, id: 'first-bamboo', pandas: ['first'], text: '{first}가 처음으로 대나무를 먹었어요' },
  { day: LIFE.first, id: 'twins-born', pandas: ['gom', 'hu'], text: '쌍둥이가 태어났어요' },
  { day: LIFE.first + LIFE.eyes, after: LIFE.eyes, id: 'eyes-open', pandas: ['gom', 'hu', 'first'], text: '쌍둥이가 눈을 떴어요' },
  { day: LIFE.first + LIFE.play, after: LIFE.play, id: 'twins-baby', pandas: ['gom', 'hu'], text: '쌍둥이도 이제 같이 놀 수 있어요' },
  { day: 12, id: 'first-child', pandas: ['first'], text: '{first}가 어린이가 됐어요' },
  { day: LIFE.first + LIFE.walk, after: LIFE.walk, id: 'first-steps', pandas: ['gom', 'hu'], text: '쌍둥이가 첫 걸음마를 했어요' },
  { day: 25, id: 'first-grown', pandas: ['first'], text: '{first}가 다 자랐어요' },
  { day: LIFE.first + LIFE.child, after: LIFE.child, id: 'twins-child', pandas: ['gom', 'hu'], text: '쌍둥이가 어린이가 됐어요' },
  { day: LIFE.first + LIFE.grown, after: LIFE.grown, id: 'twins-grown', pandas: ['gom', 'hu'], text: '쌍둥이가 다 자랐어요' },
  { day: LIFE.first + LIFE.move, after: LIFE.move, id: 'twins-move', pandas: ['gom', 'hu'], text: '쌍둥이가 다 자라서 옆 마을로 이사했어요' },
  { day: LIFE.first + LIFE.next, after: LIFE.next, id: 'twins-new', pandas: ['gom', 'hu'], text: '새 쌍둥이가 태어났어요' },
];
/** 몸무게(kg): 나이별 기준값. 체형에 따라 조금 달라진다 */
export const WEIGHT: [age: number, kg: number][] = [[0, 0.2], [0.45, 1.6], [1, 9], [2, 38], [3, 104]];

// ---------- 살림 ----------
/** 선물의 잎: 그날 처음 연 선물 / 그 뒤의 선물 */
export const GIFT_LEAVES = 5, GIFT_MORE = 2;
export const START_LEAVES = 0;

// ---------- 손 ----------
export const HAND = {
  /** 이만큼(px) 움직이면 톡이 아니라 문지르기 */ rubStart: 12, /** 한 번에 문질렀다고 치는 가장 긴 거리(px). 손가락이 훌쩍 건너뛴 것은 다 세지 않는다 */ rubStep: 120,
  /** 손을 뗐다 대도 쓰다듬기가 이어지는 시간(초) */ keep: 2.6,
  /** 하트 하나에 필요한 문지른 거리(px): 보통 / 좋아하는 곳 */ heartEvery: 190, heartEveryFav: 90,
  /** 쓰다듬었다고 치는 거리(px) */ pettedAt: 420, /** 갓난아기는 손끝보다 조금 클 뿐이라 살짝만 문질러도 된다: 문지른 거리를 이만큼 곱한다 */ babyRub: 2.4, /** 좋아하는 곳을 알아챈 거리(px) */ foundAt: 260,
  /** 화면 높이가 이만큼(px)보다 낮으면(아이폰 가로) 내려 주기 버튼이 왼쪽에 선다. style.css 의 .btn.bottom 과 같은 값 */ low: 480,
  /** 길게 누르면 안기(초) */ holdToHug: 0.65, /** 안아 주기 버튼이 보이는 시간(초) */ hugButton: 5,
  /** 아기가 품에서 잠들기까지 토닥임 수 */ patsToSleep: 7,
  /** 안은 채 이만큼(초) 지나면 안아 주었다고 친다 */ huggedAt: 1.6, /** 다 큰 판다를 안았을 때 벌린 두 팔이 차지하는 가장 넓은 폭(화면 폭의 비율) */ hugWide: 0.97,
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
/** 장난감과 놀이기구. 발견 기록은 'toy:ball' 처럼 남고, 그림 이름(소품)도 이 id 그대로다 */
export type ToyId = 'ball' | 'bubble' | 'hammock' | 'slide' | 'swing' | 'pond' | 'flowers' | 'lantern' | 'fence';
/** 판다마다 제일 좋아하는 놀이. 앞의 것은 첫날부터 알아낼 수 있고, 뒤의 것은 꾸미기로 놓아야 알 수 있다 */
export const TOY_FAVORITE: Record<PandaId, [ToyId, ToyId]> = { mom: ['bubble', 'flowers'], dad: ['ball', 'hammock'], first: ['ball', 'slide'], gom: ['bubble', 'swing'], hu: ['ball', 'pond'] };
export const TOY_NAME: Record<ToyId, string> = { ball: '공놀이', bubble: '비눗방울', hammock: '해먹', slide: '미끄럼틀', swing: '그네', pond: '물놀이', flowers: '꽃밭', lantern: '등불 보기', fence: '까꿍 놀이' };
/** 가게 값(대나무 잎). 첫날 선물 5개로 해먹까지 살 수 있고, 하루 이틀에 하나씩 늘어 두 주쯤이면 다 모은다 */
export const PRICE = { fence: 2, flowers: 3, lantern: 4, hammock: 5, swing: 8, pond: 12, slide: 15, 'roof-blue': 6, 'roof-green': 6, 'roof-plum': 6 };
export const PLAY = {
  /** 공의 반지름(마을 단위), 굴러가는 빠르기, 튀는 정도 */ ball: { r: 27, speed: 330, bounce: 0.56 },
  /** 공이 판다끼리 오가다 아이에게 돌아오기까지: 이만큼 주고받으면 돌아온다 */ rally: 3,
  /** 누누가 새 놀이를 멀리서 구경하는 시간(초)과, 몇 번 놀면 겁이 없어지는지 */ shyWatch: 2.4, braveAfter: 3,
  /** 한 번 누르면 나오는 방울 수, 한꺼번에 떠 있는 최대 수, 사는 시간(초) */ bubbles: { n: 6, max: 34, life: [5, 8.5] as [number, number] },
  /** 놓은 물건을 스스로 쓰고 싶은 마음: 기본, 좋아하는 것, 새로 놓은 직후 배율과 그 시간(초), 다시 쓰고 싶어지기까지(초) */ want: { base: 0.95, favorite: 1.25, fresh: 1.7, freshFor: 80, again: 70 },
  /** 한 번 더! 하고 다시 탈 확률: 바탕 + 활발함 × 값 + 좋아하는 것 */ again: { base: 0.12, active: 0.45, favorite: 0.25, max: 2 },
  /** 판다를 누른 뒤 이 시간(초) 안에 기구를 누르면 그 판다가 간다 */ chosenFor: 8,
};

// ---------- 하루·선물·소리 ----------
// (오늘의 돌봄, 선물, 축하 장면, 소리의 조정값은 이 줄 아래에)
/** 하루 시계. 놀고 있는 동안만 가고, 밤이 되면 멈춘다 */
export const CLOCK = {
  /** 아침이 시작되는 시각, 해질녘, 모두 자러 가는 시각 */ start: 7, dusk: 18, night: 19,
  /** 게임 속 1시간이 실제로 몇 분인지(빠르기 1배일 때) */ minutes: 5, /** 고를 수 있는 하루의 빠르기(배). 시계만 빨라지고 판다는 그대로다 */ speeds: [1, 2, 4],
  /** 들어준 부탁이 새 부탁으로 바뀌는 시각. 첫 번째는 아침에 받는 부탁이다 */ wishes: [7, 10, 13, 16],
  /** 부탁을 다 들어주고 선물까지 열었으면 그 시각을 기다리지 않고 이만큼(실제 초) 뒤에 다음 부탁이 온다. 하루에 오는 횟수는 wishes 그대로다 */ soon: 45,
  /** 해질녘에 하품이 나오는 간격(초) */ yawnEvery: [14, 26] as [number, number],
  /** 시계 안내(처음 한 번)가 떠 있는 시간, 시계에서 빠르기 버튼으로 손가락이 옮겨 가기까지(초) */ tip: 11, tipTurn: 3.6,
};
export const DAY = {
  /** 문지르기가 어려우면 이만큼 톡톡 눌러도 쓰다듬기로 친다 */ tapsToPet: 4,
  /** 도장과 도장 사이(초), 넷째 도장 뒤 선물이 오기까지 */ stampGap: 1, giftAfter: 1.6,
  /** 시킨 일을 하는 판다가 있으면 넷째 도장 뒤 이만큼(초)까지는 끝나기를 기다렸다가 선물이 온다 */ giftWait: 10,
  /** 하늘이 물드는 시간, 밤이 되는 시간(초) */ duskSec: 9, nightSec: 9,
  /** 한 마리씩 잠자리로 가는 간격, 다 안 자도 밤이 되는 시간(초) */ bedGap: 2.4, nightMax: 55,
  /** 모두 잠든 뒤 일기가 펼쳐지기까지(초) */ diaryAfter: 3.5,
  /** 첫날 손가락 안내가 나오기까지 가만히 있는 시간, 도장을 눌렀을 때 안내가 머무는 시간(초) */ guideIdle: 2.2, hintSec: 14,
  /** 한꺼번에 보여 주는 축하 장면 수 */ scenes: 2,
  /** 축하할 일이 있는 날은 반기기가 이만큼(초) 지나면 장면으로 넘어간다. 그동안 도구 줄이 없으므로 짧게 */ greetMax: 10, /** 손을 떼고 이만큼(초) 지나야 장면이 바뀐다 */ lull: 0.6,
  /** 밤에 쟁반을 열어 둔 채 이만큼(초) 만지지 않으면 접고 일기를 편다 */ trayIdle: 7,
};
/** 판다의 부탁 */
export const WISH = {
  /** "꼭 이 판다에게"인 부탁의 수: [며칠째부터, 몇 개]. 판다들이 서로 닮아서 하나로 시작해 천천히 늘린다. 나머지는 누구에게 해 주어도 된다 */ strict: [[2, 1], [4, 2], [7, 3], [10, 4]] as [day: number, count: number][],
  /** 지난 부탁을 적어 두는 날 수. 되도록 이 안에는 같은 "누가 × 무엇"이 나오지 않게 하고, 고를 것이 모자라면 차례로 짧은 쪽으로 푼다(0이면 같은 날만 아니면 된다) */ gap: 6, rest: [6, 3, 1, 0], /** 한 번에 한 갈래(밥·손길·놀이·건강·꾸미기)에서 나오는 최대 수 */ perGroup: 2,
  /** 쉬운 것 하나와 밥 하나 말고 남은 두 자리에 각 갈래가 한 묶음에 평균 몇 번 나올지. heart 는 좋아하는 곳 찾기와 재워 주기 */ share: { play: 0.75, health: 0.7, home: 0.4, heart: 0.25 },
  /** 이름 붙은 날("모두에게")이 며칠마다 오는지와 그 차례 */ themeEvery: 4, themes: ['cuddle', 'feast', 'health', 'play'] as ('cuddle' | 'feast' | 'health' | 'play')[],
  /** 새로 할 수 있게 된 일을 며칠 동안, 몇 배로 자주 바랄지 */ newFor: 3, fresh: 4, /** 자라야 탈 수 있는 놀이기구 */ needsRide: ['hammock', 'slide', 'swing'],
  /** 부탁한 판다가 말풍선을 띄우는 간격(초), 떠 있는 시간(초) */ bubbleEvery: [9, 16] as [number, number], bubbleFor: 3.6,
  /** 다른 판다에게 해 주었을 때 누가 바랐는지 알려 주기까지(초), 같은 말을 다시 하기까지(초) */ nudgeAfter: 2.2, nudgeAgain: 25,
};
/** 다음 날 아침으로 넘기기 */
export const MORNING = {
  /** 낮에 넘길 때 밤이 되는 시간, 밤에서 동이 트는 시간, 동튼 뒤 아침이 되는 시간(초) */ nightfall: 1, dawn: 1.3, sunrise: 2.2,
  /** 한 마리씩 깨어나는 간격(초), 깨어나는 모습을 보여 주다가 모이는 곳으로 화면을 옮기기까지(초) */ wakeGap: 0.32, settle: 2,
};
/** 그림 일기: 마을 사진의 크기(px)와 화질, 사진을 남겨 두는 날 수(그보다 오래된 날은 그림과 글만 남는다) */
export const DIARY = { w: 240, h: 180, quality: 0.6, keep: 400, deeds: 12 };
export const SOUND = {
  /** 전체 음량 0~1 */ volume: 0.55, /** 같은 소리가 겹치지 않게 두는 틈(초) */ gap: 0.05, /** 같은 소리가 이 안에 또 나면 음높이를 바꾼다(초) */ again: 4, /** 한꺼번에 나는 소리 수 */ voices: 10,
};
/** 먹는 소리: 씹는 소리를 몇 가지 만들어 돌려 쓸지, 하나 만들고 쉬는 시간(ms), 입이 다 닫히기 얼마 전에 소리를 시작할지(초), 한 입 문 뒤와 씹는 소리 사이의 가장 짧은 틈(초) */
export const EATING = { takes: 6, restMs: 90, lead: 0.07, gap: 0.28 };

// ---------- 마을 다듬기 ----------
// (화면 맞춤, 자리 잡기, 판다 찾기의 조정값은 이 줄 아래에)
export const VIEW = {
  /** 세로 화면에서 가로로 보이는 마을 폭: 폭 390px일 때, 그보다 1px 넓어질 때마다 더 */ tall: 360, tallPer: 0.32,
  /** 가로 화면에서 보이는 마을 폭. 마을 전체(1200)보다 좁게 잡아 판다를 크게 보여 주고, 나머지는 밀어서 본다 */ wide: 900,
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
  /** "쓰다듬기" 버튼을 누르면 손이 대신 쓰다듬는 시간(초) */ auto: 2.8, /** 그동안 문지르는 거리. 쓰다듬었다고 치는 거리의 몇 배(1보다 커야 한 번 눌러 쓰다듬기가 되고, 좋아하는 곳이면 알아챈다) */ autoRub: 1.15, /** 마을에 그리는 손의 크기: 보통 / 갓난아기 */ hand: 0.5, handBaby: 0.36, /** 한 번 쓸어내리고 돌아오는 시간(초) */ stroke: 1.35,
  /** 하트가 손가락보다 이만큼(px) 위에서 뜬다 */ above: 62,
};
export const FIND = { /** 얼굴 버튼의 크기(px) */ size: 52, /** 도구 줄과의 틈(px) */ gap: 8, /** 얼굴이 화면 끝에서 이만큼(마을 단위) 안으로 들어와야 보이는 것으로 친다 */ edge: 8 };
export const CHASE = {
  /** 손가락을 따라가고 싶은 마음. 1이면 언제나 */ love: { first: 1, hu: 0.35 } as Partial<Record<PandaId, number>>,
  /** 땅을 이만큼(초) 누르고 있으면 알아챈다 */ notice: 0.12, /** 손을 뗀 뒤 그 자리에서 기다리는 시간 */ wait: 1.6,
};
