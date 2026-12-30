// measure.ts — 나이와 DNA로 몸의 비율을 정한다. 머리 반폭 = 100 기준, 1(아기)~3(어른) 사이는 연속 보간.
import { clamp, lerp, mixc, type RGB } from './paint';
import type { DNA } from './dna';

const G = {           // baby  child adult
  scale:  [0.60, 0.76, 1.0],
  bodyW:  [84, 104, 127], bodyH: [118, 180, 232], headY: [-162, -219, -264],
  shX:    [64, 80, 97], shY: [-76, -124, -164], armR: [17.5, 22, 28], armS: [0.42, 0.68, 0.92],
  footX:  [68, 90, 112], footY: [-23, -29, -36], footR: [25, 31, 39], yokeY: [-58, -96, -132],
  headH:  [90, 87, 84], crown: [86, 82, 80],
  eyeX:   [43, 41, 39], eyeY: [20, 12, 5], patchW: [31, 29, 27.5], patchL: [38, 38, 38.5], eyeR: [13, 11.2, 9.6],
  noseY:  [41, 36, 31], noseW: [9.5, 11.5, 13.5], muzW: [33, 38, 43], muzH: [21, 26, 31], mouthY: [11, 13, 15],
  earA:   [47, 45, 43], earR: [31, 32, 34],
} as const;
export type Measure = Record<keyof typeof G, number>;

export function measure(d: DNA, age: number): Measure {
  const t = clamp(age, 1, 3) - 1, p = {} as Measure;
  for (const k in G) { const key = k as keyof typeof G, a = G[key]; p[key] = t < 1 ? lerp(a[0], a[1], t) : lerp(a[1], a[2], t - 1); }
  const grown = clamp((age - 1) / 2), bd = d.build * grown, tall = 1 + 0.05 * bd; // 체형 차이는 자랄수록 드러난다
  p.scale *= 1 + (d.size - 1) * (0.35 + 0.65 * grown);
  for (const k of ['bodyH', 'headY', 'shY', 'yokeY'] as const) p[k] *= tall;
  p.bodyW *= 1 + d.chub * 0.11 + bd * 0.05; p.shX *= 1 + d.chub * 0.07 + bd * 0.12; p.armR *= 1 + bd * 0.09; p.footR *= 1 + bd * 0.06;
  p.footX *= 1 + d.chub * 0.05; p.armR *= 1 + d.chub * 0.06;
  p.eyeR *= d.eyeSize; p.noseW *= d.nose; p.earR *= d.earSize;
  return p;
}

export interface Palette { white: RGB; ink: RGB; pad: RGB; blush: RGB; tongue: RGB }
export function palette(d: DNA, age: number): Palette {
  const t = d.tint, white = t < 0.5 ? mixc([255, 253, 250], [255, 246, 229], t * 2) : mixc([255, 246, 229], [247, 228, 205], (t - 0.5) * 2);
  const young = clamp(2 - age);
  let ink = mixc([76, 73, 82], [94, 74, 66], d.ink); ink = mixc(ink, [112, 96, 96], young * 0.18);
  return { white, ink, pad: mixc([176, 136, 130], [226, 160, 154], young), blush: [240, 142, 128], tongue: [236, 128, 128] };
}
