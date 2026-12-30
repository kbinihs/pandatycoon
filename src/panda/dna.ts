// dna.ts — 판다 한 마리를 정의하는 유전자. 전부 연속값이라 부모값을 섞어 아기를 만들 수 있다.
import { rng, lerp, clamp } from './paint';
import type { ExprName } from './expressions';

/** 톡 눌렀을 때의 대표 반응. 실제 동작은 reactions.ts */
export type ReactName = 'startle' | 'flop' | 'hop' | 'wonder' | 'wiggle';

type Range3 = [number, number, number];
export type GeneKey = 'patchSize' | 'patchTilt' | 'patchShape' | 'earSize' | 'earGap' | 'faceWide' | 'cheek' | 'muzzle' | 'nose' | 'eyeSize' | 'tint' | 'ink' | 'chub' | 'build' | 'size' | 'tuft' | 'back' | 'fluff' | 'blush';
export const GENES: Record<GeneKey, Range3> = {
  //            [최소, 최대, 기본]
  patchSize:   [0.80, 1.25, 1.0],  // 눈무늬 크기
  patchTilt:   [8, 52, 30],        // 눈무늬 기울기(도). 바깥 아래로 처짐
  patchShape:  [0, 1, 0.5],        // 0 둥근형 → 0.5 물방울형 → 1 길게 흐르는 팔자형
  earSize:     [0.80, 1.28, 1.0],
  earGap:      [0.86, 1.14, 1.0],  // 귀 간격
  faceWide:    [-1, 1, 0],         // -1 갸름 … +1 넓적
  cheek:       [0, 1, 0.5],        // 볼살 + 볼털
  muzzle:      [0, 1, 0.5],        // 주둥이 길이
  nose:        [0.80, 1.28, 1.0],
  eyeSize:     [0.90, 1.15, 1.0],
  tint:        [0, 1, 0.3],        // 0 순백 → 0.4 크림 → 1 옅은 갈색 기
  ink:         [0, 1, 0.4],        // 검은 털: 0 푸른 먹 → 1 밤갈색
  chub:        [-1, 1, 0],         // 체형
  build:       [-1, 1, 0],         // -1 작고 동그란 어깨 … +1 떡 벌어진 어깨 (자랄수록 드러남)
  size:        [0.88, 1.14, 1.0],  // 덩치
  tuft:        [0, 1, 0.3],        // 정수리 머리털
  back:        [-1, 1, 0.3],       // 등 무늬: -1 V자 … +1 U자
  fluff:       [0.7, 1.45, 1.0],   // 털 부숭부숭함
  blush:       [0, 1, 0.5],
};
export type DNA = Record<GeneKey, number> & { id: string; seed: number; sex: 'f' | 'm'; mood: ExprName; react: ReactName };
const KEYS = Object.keys(GENES) as GeneKey[];
export const makeDNA = (o: Partial<DNA> = {}): DNA => {
  const d = {} as DNA;
  for (const k of KEYS) d[k] = clamp(o[k] ?? GENES[k][2], GENES[k][0], GENES[k][1]);
  return Object.assign(d, { id: o.id ?? '', seed: o.seed ?? 1, sex: o.sex ?? 'f', mood: o.mood ?? 'calm', react: o.react ?? 'hop' });
};
/** 부모 유전자 섞기 + 작은 변이 (나중에 새 아기를 만들 때) */
export const inherit = (mom: DNA, dad: DNA, seed: number, over: Partial<DNA> = {}): DNA => {
  const r = rng(seed * 31 + 7), d = {} as Record<GeneKey, number>;
  for (const k of KEYS) { // 대체로 한쪽 부모를 뚜렷이 닮고, 가끔 중간. 변이는 종 모양 분포라 극단은 드물다
    const [a, b] = GENES[k], pick = r(), t = pick < 0.43 ? r() * 0.12 : pick < 0.86 ? 1 - r() * 0.12 : 0.3 + r() * 0.4;
    d[k] = lerp(mom[k], dad[k], t) + (r() + r() + r() - 1.5) * 0.26 * (b - a);
  }
  if (r() < 0.22) d.tuft = 0.7 + r() * 0.3;
  if (r() < 0.16) d.tint = 0.75 + r() * 0.25;
  d.patchSize = Math.min(d.patchSize, 1.22 - 0.0035 * (52 - Math.min(52, d.patchTilt)));
  if (d.patchSize < 0.88) d.eyeSize = Math.min(d.eyeSize, 1.04);
  const pickOf = <T,>(a: T[]) => a[(r() * a.length) | 0];
  return makeDNA({ ...d, seed, mood: pickOf<ExprName>(['calm', 'cheery', 'composed', 'curious', 'shy']), react: pickOf<ReactName>(['startle', 'hop', 'wonder', 'wiggle']), ...over });
};

// 확정 가족. 아이가 승인한 생김새이므로 값을 바꾸지 않는다.
const mom: DNA = makeDNA({ id: 'mom', seed: 21, mood: 'calm', react: 'startle', patchSize: 0.96, patchTilt: 22, patchShape: 0.05, earSize: 0.98, earGap: 1.03, faceWide: 0.15, cheek: 0.9, muzzle: 0.3, nose: 0.9, eyeSize: 1.08, tint: 0.5, ink: 0.95, chub: 0.25, build: -1, size: 0.93, tuft: 0, back: 0.95, fluff: 1.15, blush: 0.8 });
const dad: DNA = makeDNA({ id: 'dad', seed: 34, sex: 'm', mood: 'calm', react: 'flop', patchSize: 1.2, patchTilt: 44, patchShape: 1, earSize: 1.16, earGap: 1.1, faceWide: 1, cheek: 0.8, muzzle: 0.75, nose: 1.24, eyeSize: 0.96, tint: 0.05, ink: 0.1, chub: 1, build: 1, size: 1.1, tuft: 0.45, back: -0.95, fluff: 1.1, blush: 0.3 });
export const PRESETS: Record<'mom' | 'dad' | 'first' | 'gom' | 'hu', DNA> = {
  mom, dad,
  // 첫째 판디: 아빠의 삐죽 머리 + 엄마의 동그란 눈무늬, 등 U
  first: makeDNA({ id: 'first', seed: 5, mood: 'cheery', react: 'hop', patchSize: 0.98, patchTilt: 22, patchShape: 0.05, earSize: 1.0, earGap: 1.0, faceWide: 0, cheek: 0.5, muzzle: 0.35, nose: 0.95, eyeSize: 1.08, tint: 0.14, ink: 0.45, chub: 0.05, build: 0.1, size: 1, tuft: 1, back: 0.9, fluff: 1.0, blush: 0.9 }),
  // 신중이 쌍둥이: 아빠의 팔자 눈무늬(작게) + 엄마의 크림빛, 등 V, 작고 동그란 귀
  gom: makeDNA({ id: 'gom', seed: 8, mood: 'composed', react: 'wonder', patchSize: 0.86, patchTilt: 46, patchShape: 0.95, earSize: 0.80, earGap: 1.1, faceWide: 0.35, cheek: 0.7, muzzle: 0.2, nose: 0.88, eyeSize: 1.02, tint: 0.55, ink: 0.7, chub: 0.1, build: -0.4, size: 0.96, tuft: 0, back: -0.95, fluff: 1.2, blush: 0.6 }),
  // 씩씩이 쌍둥이: 물방울 눈무늬, 옅은 갈색 기, 등 U, 큰 귀, 통통
  hu: makeDNA({ id: 'hu', seed: 13, mood: 'cheery', react: 'wiggle', patchSize: 1.0, patchTilt: 34, patchShape: 0.5, earSize: 1.28, earGap: 0.98, faceWide: 0.7, cheek: 1, muzzle: 0.55, nose: 1.1, eyeSize: 1.04, tint: 0.95, ink: 0.95, chub: 1, build: 0.5, size: 1.04, tuft: 0.3, back: 0.9, fluff: 1.05, blush: 0.7 }),
};
