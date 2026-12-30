// 손에 든 먹이 하나. 대본이 bite·chew·v 를 움직이고, 먹는 포즈들이 읽어서 그린다.
import type { Jaw } from '../frame';
import type { Drawable } from '../parts';
import type { PoseKit } from '../pose';

export interface Morsel extends Drawable {
  /** 한가운데가 원점인 똑바로 선 그림 */ mid: Drawable;
  /** 가운데에서 입에 닿는 위쪽 끝까지 */ h: number; /** 길쭉한 먹이 */ long: boolean;
  /** 입으로 가져간 정도 0~1 */ bite: number; /** 씹는 정도 0~1 */ chew: number; /** 포즈마다 뜻이 다른 값 */ v: number;
}
const blank: Drawable = { draw() {} };
const NONE: Morsel = { ...blank, mid: blank, h: 40, long: false, bite: 0.5, chew: 0, v: 0 };
export const morselOf = (k: PoseKit): Morsel => ('mid' in k.held ? (k.held as Morsel) : NONE);
/** 먹는 포즈마다 1초에 씹는 횟수 */
export const CHEW: Record<string, number> = { 'eat-one': 2.05, 'eat-belly': 1.95, 'eat-two': 2.5, 'eat-cheeks': 2.65 };
/** 지금까지 턱이 돈 바퀴 수. 기계처럼 똑같지 않게 빨라졌다 느려졌다 한다. 소수 부분이 0.75일 때 입이 닫힌다 */
export const jawTurn = (t: number, hz: number) => hz * t + 0.1 * Math.sin(1.9 * t) + 0.045 * Math.sin(4.7 * t);
/** 우물우물. hz 빠르기, size 크기 */
export const chewJaw = (k: PoseKit, m: Morsel, hz = CHEW['eat-one'], size = 1): Jaw => { const f = jawTurn(k.t, hz) * 2 * Math.PI, a = m.chew * size; return { x: Math.cos(f) * 4.2 * a, y: (0.5 + 0.5 * Math.sin(f)) * 6 * a, open: Math.max(0, m.bite - 0.45) * 1.1 * (1 - m.chew) }; };
/** 먹이의 그림 크기. 아기는 조금 작게 */
export const foodScale = (k: PoseKit) => 0.72 + 0.34 * k.p.armS;
