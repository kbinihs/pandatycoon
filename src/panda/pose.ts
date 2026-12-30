// pose.ts — 포즈를 등록하고 만드는 도구.
// 새 포즈는 src/panda/poses/ 에 파일 하나를 더하고 definePose 또는 defineSitPose 를 부르면 끝이다(색인 파일 없음).
import { clamp, lerp, smooth } from './paint';
import { group, place, type Frame, type HeadSpec, type Jaw, type Place } from './frame';
import type { Drawable, LimbOpts, Parts } from './parts';
import type { Measure } from './measure';
import type { ExprName } from './expressions';
import type { Knot } from './paint';
import type { Panda } from './panda';

const { sin, cos, PI } = Math;
export type PoseId = string;

/** 포즈가 읽을 수 있는 살아 있는 값들 */
export interface PoseKit {
  panda: Panda; parts: Parts; p: Measure; t: number;
  /** 옆모습 몸통 반길이 L, 두께 T */
  L: number; T: number;
  /** 숨 0~1 */
  breath(rate?: number): number;
  jaw(eating: boolean): Jaw;
  /** 씹는 중 0~1, 한 입 베어 무는 중 0~1 */
  chew: number; bite: number;
  /** 스프링 값: 발 꼼지락, 다리 */
  wig: number; leg: number;
  /** 반응이 들어 올린 팔 0~1 (만세) */
  lift: number;
  /** 반응이 주는 좌우 흔들림 */
  rock: number;
  /** 좋아서 발 구르기 0~1 */
  joy: number;
  /** 걸음 진행(한 바퀴 = 1), 뛰는 정도 0~1 */
  stride: number; run: number;
  /** 손에 쥔 먹이 그림 */
  held: Drawable;
  limb(slot: string, name: string, spine: Knot[], seed: number, x?: number, y?: number, rot?: number, opts?: LimbOpts): Place;
}
export interface PoseDef {
  id: PoseId;
  /** side: 왼쪽을 보게 그리면 방향에 따라 알아서 뒤집힌다 */
  view: 'front' | 'side';
  frame(k: PoseKit): Frame;
  /** 이 포즈일 때의 표정(없으면 그때 기분) */
  expr?: ExprName;
  /** 이 나이에 할 수 있는 포즈인지 */
  fits?(age: number): boolean;
  /** 톡 눌렀을 때 몸 전체가 뛰거나 도는 반응을 해도 되는지. 누운 포즈는 false */
  lively?: boolean;
  /** 처음 화면에 꼭 필요한 포즈인지(로딩 때 먼저 굽는다) */
  early?: boolean;
}
const registry = new Map<PoseId, PoseDef>();
export const definePose = (d: PoseDef) => { registry.set(d.id, d); return d; };
export const getPose = (id: PoseId) => registry.get(id);
export const allPoses = () => [...registry.values()];

// ---------- 머리 놓기 ----------
export const headAt = (x: number, y: number, rot = 0, h: Partial<HeadSpec> = {}): Place => ({
  ...place('head', { draw() {} }, x, y, rot), free: true,
  head: { yaw: 0, pitch: 0, sq: 1, jaw: { x: 0, y: 0, open: 0 }, back: false, bite: null, ...h },
});

// ---------- 앉은 자세 뼈대 ----------
/** 두 마디 팔. 각도는 아래로 늘어뜨린 것이 0, 바깥쪽이 +(라디안). up 위팔, fore 아래팔, long 아래팔 늘이기 */
export interface Arm {
  up: number; fore: number; long?: number; /** 머리 앞에 그린다 */ over?: boolean;
  /** 두 마디 대신 한 덩어리 팔: rest 배 위에 내린 팔, hold 입가로 올린 팔. dx·dy(바깥쪽·아래쪽)와 rot 으로 움직인다 */
  shape?: 'rest' | 'hold'; dx?: number; dy?: number; rot?: number;
}
export const restArm = (rot = 0, dx = 0, dy = 0): Arm => ({ ...REST, shape: 'rest', rot, dx, dy });
export const holdArm = (dx = 0, dy = 0, rot = 0): Arm => ({ ...REST, shape: 'hold', rot, dx, dy, over: true });
export const REST: Arm = { up: 0.46, fore: -0.94 };
/** 만세. 아기는 팔이 짧아 머리에 가리므로 조금 늘여 볼 옆에 보이게 한다 */
export const raised = (p: Measure, up = 2.35, fore = 2.75): Arm => { const kid = clamp((0.92 - p.armS) / 0.5); return { up: lerp(up, 1.75, kid), fore: lerp(fore, fore - 0.05, kid), long: 1 + kid * 0.75, over: kid > 0.4 }; };
export interface SitPose {
  armL?: Arm | null; armR?: Arm | null;
  /** 머리 위치·각도 더하기 */
  hx?: number; hy?: number; hrot?: number; yaw?: number; pitch?: number; jaw?: Jaw;
  /** 상체 기울기(라디안) */
  lean?: number;
  /** 발 들기(0~1), 발목 돌리기 */
  feet?: number; footL?: number; footR?: number;
  /** 팔과 머리 사이(mid), 맨 앞(front)에 더 그릴 것 */
  mid?: Place[]; front?: Place[];
}
export const mixArm = (a: Arm, b: Arm, t: number): Arm => ({ up: lerp(a.up, b.up, t), fore: lerp(a.fore, b.fore, t), long: lerp(a.long ?? 1, b.long ?? 1, t), over: t > 0.5 ? b.over : a.over });
/** 손을 어깨 기준 (x 바깥쪽, y 아래쪽) 지점에 댄다. 위팔 각도를 정하면 아래팔이 알아서 간다 */
export function reach(parts: Parts, x: number, y: number, up = 0.5, over = false): Arm {
  const U = parts.armU, F = parts.armF, dx = x - U * sin(up), dy = y - U * cos(up);
  return { up, fore: Math.atan2(dx, dy), long: clamp(Math.hypot(dx, dy) / F, 0.8, 2.1), over };
}
/** 앉은 자세 한 장면. defineSitPose 가 쓴다 */
export function sitFrame(k: PoseKit, s: SitPose): Frame {
  const { p, parts, t } = k, b = k.breath(), sway = sin(t * 0.7) * 0.012 + (s.lean ?? 0), up = -b * p.bodyH * 0.02, hx = sway * -p.headY;
  const legs: Place[] = [], arms: Place[] = [], over: Place[] = [];
  for (const q of [-1, 1]) {
    const n = q < 0 ? 'L' : 'R', wig = k.wig * (q < 0 ? 1 : -0.6) + sin(t * 1.1 + q) * 0.02 + (q < 0 ? s.footL ?? 0 : s.footR ?? 0), f = ((s.feet ?? 0) + k.joy * Math.max(0, sin(t * 21 + (q < 0 ? 0 : PI))) * 0.62) * p.footR;
    legs.push(place('leg' + n, parts.leg(q), q * p.footX * 0.9, p.footY - f * 0.5), place('sole' + n, parts.sole(q), q * p.footX * 1.05, p.footY + 1 - f, q * 0.24 + wig));
  }
  for (const q of [-1, 1]) {
    const n = q < 0 ? 'L' : 'R', a0 = q < 0 ? s.armL : s.armR; if (a0 === null) continue;
    if (a0?.shape) { (a0.over ? over : arms).push(place((a0.shape === 'hold' ? 'hand' : 'arm') + n, a0.shape === 'hold' ? parts.holdArm() : parts.restArm(), q * (p.shX + (a0.dx ?? 0)) + hx * 0.7, p.shY + up + (a0.dy ?? 0), -q * (a0.rot ?? 0), q, 1)); continue; }
    const rest = a0 ? 0 : 1 - smooth(0.07, 0.12, k.lift);
    if (rest > 0) (rest < 1 && k.lift > 0.1 ? over : arms).push({ ...place('arm' + n, parts.restArm(), q * p.shX + hx * 0.7, p.shY + up, -q * ((q < 0 ? sin(t * 0.9) : sin(t * 0.8 + 1)) * 0.02 + b * 0.02 + k.lift * 1.2), q, 1), alpha: rest });
    if (rest === 1) continue;
    const idle = (q < 0 ? sin(t * 0.9) : sin(t * 0.8 + 1)) * 0.02 + b * 0.02, fl = sin(t * 19) * 0.16 * k.lift, a = mixArm(a0 ?? REST, raised(p), clamp(k.lift, -0.1, 1.1)), ul = 1 + ((a.long ?? 1) - 1) * 0.6;
    const x = q * (p.shX - 5 * p.armS) + hx * 0.7, y = p.shY + up - 3 * p.armS, u = a.up - idle * 0.5, e = a.fore - idle - fl * q, U = parts.armU * ul, list = a.over ? over : arms;
    list.push(place('uarm' + n, parts.upperArm(), x, y, -q * u, q, ul), place('hand' + n, parts.foreArm(), x + q * U * sin(u), y + U * cos(u), -q * e, q, a.long ?? 1));
  }
  return {
    shade: [0, p.footX + p.footR * 1.5, 20],
    places: [place('body', parts.body(), 0, 0, sway, 1 + b * 0.012, 1 + b * 0.02), ...legs, ...arms, ...(s.mid ?? []),
      headAt(hx + (s.hx ?? 0), p.headY + up * 1.15 + (s.hy ?? 0), sway * 1.5 + (s.hrot ?? 0), { yaw: s.yaw ?? 0, pitch: s.pitch ?? 0, ...(s.jaw ? { jaw: s.jaw } : {}) }), ...over, ...(s.front ?? [])],
  };
}
/** 앉은 채로 팔·머리·발만 바꾸는 포즈. 대부분의 새 포즈는 이것으로 충분하다 */
export const defineSitPose = (d: Omit<PoseDef, 'view' | 'frame'> & { sit(k: PoseKit): SitPose }) => definePose({ ...d, view: 'front', lively: d.lively ?? true, frame: (k) => sitFrame(k, d.sit(k)) });

export { group, place, PI };
