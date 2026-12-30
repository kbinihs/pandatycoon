// recipes.ts — 효과음 만드는 법. 소리 하나는 짧은 소리 조각(voice)들의 묶음이다. 오디오를 모르는 순수한 자료.
export interface Voice {
  /** 파형. noise 는 바람·스치는 소리 */ w: 'sine' | 'triangle' | 'noise';
  /** 시작 높이 → 끝 높이(Hz). noise 는 거르는 높이 */ f: number; to?: number;
  /** 시작(초), 길이(초), 크기 0~1 */ t?: number; d: number; g: number;
  /** 커지는 데 걸리는 시간(초). 짧을수록 톡 */ a?: number;
  /** 떨림: 빠르기(Hz)와 폭(0~1, 음높이의 비율) */ vib?: [rate: number, depth: number]; /** noise 를 거르는 좁기 */ q?: number;
}
export interface Recipe { voices: Voice[]; /** 소리 길이(초) */ length: number }
const r = (...voices: Voice[]): Recipe => ({ voices, length: Math.max(...voices.map((v) => (v.t ?? 0) + v.d)) });
const s = (f: number, d: number, g: number, o: Partial<Voice> = {}): Voice => ({ w: 'sine', f, d, g, ...o });
const tri = (f: number, d: number, g: number, o: Partial<Voice> = {}): Voice => ({ w: 'triangle', f, d, g, ...o });
const n = (f: number, d: number, g: number, o: Partial<Voice> = {}): Voice => ({ w: 'noise', f, d, g, ...o });
/** 실로폰 한 음 */
const bell = (f: number, t: number, g = 0.34, d = 0.42): Voice[] => [s(f, d, g, { t }), s(f * 3, d * 0.4, g * 0.14, { t })];
const C5 = 523, D5 = 587, E5 = 659, G5 = 784, A5 = 880, C6 = 1047, E6 = 1319;

export const RECIPES: Record<string, Recipe> = {
  tap: r(s(620, 0.09, 0.26, { to: 760 }), s(1240, 0.04, 0.05)),
  pop: r(s(380, 0.13, 0.42, { to: 820 })),
  // 판다가 내는 소리
  purr: r(tri(150, 0.5, 0.3, { a: 0.12, vib: [22, 0.1] }), s(300, 0.46, 0.08, { a: 0.14, vib: [22, 0.06] })),
  hug: r(s(294, 0.6, 0.24, { a: 0.08, to: 330 }), s(440, 0.65, 0.16, { t: 0.1, a: 0.1 }), s(587, 0.7, 0.1, { t: 0.2, a: 0.12 })),
  pat: r(s(190, 0.13, 0.44, { to: 120 }), n(500, 0.06, 0.08, { q: 0.7 })),
  sleep: r(s(494, 0.6, 0.16, { a: 0.1 }), s(392, 0.7, 0.16, { t: 0.34, a: 0.1 }), s(330, 0.95, 0.15, { t: 0.7, a: 0.12 })),
  yawn: r(tri(300, 0.95, 0.2, { to: 205, a: 0.34, vib: [5, 0.03] }), n(760, 0.9, 0.05, { a: 0.36, to: 420, q: 1 })),
  nope: r(tri(320, 0.15, 0.22, { to: 280 }), tri(262, 0.24, 0.22, { t: 0.17, to: 225 })),
  // 먹는 소리는 eating.ts 에 있다
  // 놀이
  bounce: r(s(210, 0.2, 0.44, { to: 95 }), tri(420, 0.05, 0.08, { to: 260 })),
  bubble: r(s(520, 0.1, 0.22, { to: 1150, a: 0.015 }), s(760, 0.11, 0.14, { t: 0.09, to: 1500, a: 0.015 })),
  splash: r(n(1500, 0.42, 0.24, { to: 500, a: 0.02, q: 0.6 }), s(480, 0.09, 0.14, { t: 0.13, to: 900 }), s(620, 0.09, 0.1, { t: 0.24, to: 1100 })),
  slide: r(s(880, 0.55, 0.18, { to: 330, a: 0.04 }), n(900, 0.5, 0.05, { to: 400, a: 0.06, q: 0.8 })),
  swing: r(n(420, 0.55, 0.16, { to: 760, a: 0.26, q: 1 }), s(330, 0.45, 0.07, { a: 0.18, to: 392 })),
  // 돌봄
  sweep: r(n(2300, 0.22, 0.15, { to: 1500, a: 0.08, q: 0.7 }), n(1900, 0.24, 0.15, { t: 0.24, to: 2700, a: 0.09, q: 0.7 })),
  brush: r(n(2900, 0.26, 0.11, { to: 1900, a: 0.1, q: 0.9 })),
  // 작은 스피커는 아주 낮은 소리를 못 내므로 배음을 섞는다
  heartbeat: r(tri(118, 0.16, 0.6, { to: 78 }), s(236, 0.13, 0.3, { to: 160 }), tri(104, 0.2, 0.46, { t: 0.25, to: 66 }), s(208, 0.15, 0.22, { t: 0.25, to: 136 })),
  // 하루
  stamp: r(s(150, 0.17, 0.62, { to: 62 }), n(900, 0.06, 0.2, { q: 0.6 }), ...bell(G5, 0.12, 0.17, 0.4)),
  coin: r(...bell(E5, 0, 0.24, 0.24), ...bell(A5, 0.1, 0.26, 0.5)),
  place: r(s(260, 0.13, 0.4, { to: 170 }), ...bell(C5, 0.07, 0.14, 0.32)),
  gift: r(...[0, 0.17, 0.34, 0.51].map((t, i) => n(1500 + i * 180, 0.09, 0.14, { t, q: 1 })), s(330, 0.8, 0.14, { to: 660, a: 0.5 })),
  found: r(...bell(C5, 0), ...bell(E5, 0.11), ...bell(G5, 0.22), ...bell(C6, 0.33, 0.3, 0.65)),
  fanfare: r(...bell(G5 / 2, 0, 0.26, 0.3), ...bell(C5, 0.14, 0.28, 0.3), ...bell(E5, 0.28, 0.28, 0.3), ...bell(G5, 0.42, 0.3, 0.9), ...bell(E5, 0.44, 0.17, 0.8), ...bell(C6, 0.68, 0.26, 1), s(C5 / 2, 1, 0.16, { t: 0.42, a: 0.04 }), ...bell(E6, 0.86, 0.1, 0.8)),
  page: r(n(2100, 0.24, 0.17, { to: 3300, a: 0.1, q: 0.6 }), n(1300, 0.08, 0.1, { t: 0.2, q: 0.8 })),
  step: r(s(150, 0.07, 0.17, { to: 95 }), n(480, 0.05, 0.05, { q: 0.8 })),
};
/** 보호자 메뉴의 '소리 들어 보기'에 적는 이름 */
export const LABEL: Record<string, string> = {
  tap: '버튼', pop: '뽁', purr: '기분 좋은 소리', hug: '안아 주기', pat: '토닥토닥', sleep: '잠들기', yawn: '하품', nope: '싫어요', bounce: '통통', bubble: '비눗방울', splash: '첨벙', slide: '미끄럼', swing: '그네', sweep: '빗자루', brush: '빗질', heartbeat: '두근두근', stamp: '도장', coin: '나뭇잎', place: '놓기', gift: '선물 상자', found: '찾았다', fanfare: '축하', page: '책장', step: '발소리',
};
/** 모르는 이름은 조용한 기본음 */
export const PLAIN: Recipe = r(s(D5, 0.1, 0.12));
export const recipeOf = (name: string): Recipe => (Object.hasOwn(RECIPES, name) ? RECIPES[name] : PLAIN);

/** 되풀이될 때 옮겨 가는 음높이(반음). 이웃한 값이 서로 다르고 어울리는 음들이다 */
const DRIFT = [0, 2, -1, 4, 1, -3, 3, -2];
/** 멜로디가 있는 소리는 음을 바꾸지 않는다 */
const FIXED = new Set(['fanfare', 'sleep', 'found', 'stamp', 'heartbeat', 'coin']);
/** 몇 번째 되풀이인지에 따른 빠르기(음높이 배율). voice: 판다마다 다른 목소리(반음) */
export const pitchOf = (name: string, repeat: number, voice = 0) => 2 ** (((FIXED.has(name) ? 0 : DRIFT[repeat % DRIFT.length] * 0.6) + voice) / 12);
/** 자꾸 되풀이되면 조금씩 작아진다 */
export const softer = (repeat: number) => Math.max(0.55, 1 - repeat * 0.06);
