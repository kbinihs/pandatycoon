// 공놀이 포즈: 치기, 끌어안기, 누워서 배 위에 올리기, 비눗방울 잡기
import { clamp, lerp, smooth } from '../paint';
import { definePose, defineSitPose, headAt, mixArm, place, raised, REST, restArm, holdArm, type Arm, type PoseKit } from '../pose';
import { group } from '../frame';
import { cue } from './play-cue';

const { sin, abs } = Math;
/** 두 앞발로 통 치기. cue.u 0 들어 올리기 → 1 내려치기, cue.v 공이 있는 쪽(-1 왼쪽, 1 오른쪽) */
defineSitPose({ id: 'play-bat', sit: ({ panda, p }) => {
  const c = cue(panda), up = smooth(0, 0.4, c.u), hit = smooth(0.42, 0.6, c.u), back = smooth(0.8, 1, c.u);
  const high = mixArm(REST, raised(p, 2.2, 2.7), up), low: Arm = { up: 0.95, fore: 0.35, long: 1.35, over: true }, a = mixArm(mixArm({ ...high, over: up > 0.4 }, low, hit), REST, back * 0.4), k = clamp(1 + c.v), q = clamp(1 - c.v);
  return { armL: q > 0.4 ? { ...a, over: up > 0.3 } : REST, armR: k > 0.4 ? { ...a, over: up > 0.3 } : REST, lean: c.v * (hit * (1 - back) * 0.13 - up * (1 - hit) * 0.07), hy: -5 * up * (1 - hit) + 9 * hit * (1 - back), pitch: -0.25 * up + 0.65 * hit * (1 - back), yaw: c.v * 0.3, feet: hit * (1 - back) * 0.35 };
} });
/** 공 끌어안기. cue.w 공의 반지름(몸 좌표) */
defineSitPose({ id: 'play-hug', sit: ({ panda, p, t, breath }) => {
  const c = cue(panda), r = c.w || 40, y = -Math.min(p.bodyH * 0.5, r * 1.15 + p.bodyH * 0.12), w = sin(t * 2.2), arm: Arm = { ...restArm(-0.5 - r / 260, -13 * p.armS, y - p.shY - 58 * p.armS), over: true };
  return { armL: arm, armR: arm, mid: [place('toy', c.toy, w * 1.5, y - breath() * 2, w * 0.08)], hy: 5, hrot: w * 0.05, pitch: 0.35, feet: 0.22, footL: w * 0.08, footR: -w * 0.08 };
} });
/** 등을 대고 누워 공 갖고 놀기. cue.u 공이 떠 있는 높이, cue.v 1이면 꼭 껴안고 0이면 배 위에 올려 둔다, cue.w 공의 반지름 */
definePose({ id: 'play-lie', view: 'side', frame(k: PoseKit) {
  const { p, parts, t, L, T } = k, c = cue(k.panda), r = c.w || 40, R = p.footR, a = p.armS, b = k.breath(0.4), hug = c.v, ph = t * 1.7, rock = sin(ph) * (0.03 + hug * 0.07) + k.rock, bx = lerp(L * 0.26, L * 0.02, hug), by = -T * (1.98 + b * 0.05) - r * (0.94 - hug * 0.1) - c.u, near = clamp(1 - c.u / (r * 1.6));
  const arm = (n: string, x: number, y: number, len: number, rot: number, far: number) => k.limb('hand' + n, 'parm' + n, [[0, 14 * a, p.armR * 1.05], [-3, -len * 0.45, p.armR], [5, -len, p.armR * 0.98]], 80 + far, x, y, rot, { paw: true, light: far ? 0.6 : 1 });
  const leg = (n: string, x: number, y: number, len: number, rot: number, s: number, far: number) => group([k.limb('leg' + n, 'pleg' + n, [[0, 8, R * 1.06], [2, -len * 0.5, R], [3, -len, R * 0.94]], 84 + far, 0, 0, 0, { light: far ? 0.6 : 1 }), place('sole' + n, parts.sole(s), 4, -len - R * 0.1, -rot * 0.5 + s * 0.2)], { x, y, rot });
  const wave = sin(t * 5) * 0.1 * (1 - near), toy = place('toy', c.toy, bx, by, sin(ph) * 0.12);
  return { shade: [-L * 0.3 - 30, L * 1.3 + 66, 18], places: group([
    arm('L', lerp(-L * 0.02, -L * 0.12, hug), -T * 1.7, 58 * a + r * 0.35 + 8, lerp(0.12, 0.42, near) + wave, 1),
    ...leg('L', L * 0.6, -T * 1.55, R * 1.05, 0.12 + sin(ph + 2) * 0.1 - hug * 0.25, 1, 1),
    place('tail', parts.tail(), L * 0.98, -T * 0.42, 0.4), place('body', parts.side('roll'), 0, 0, 0, 1 + b * 0.006, 1 + b * 0.025), toy,
    ...leg('R', L * 0.86, -T * 1.12, R * 1.25, lerp(0.46, 0.08, hug) + sin(ph + 0.6) * 0.1, -1, 0),
    arm('R', lerp(-L * 0.24, -L * 0.3, hug), -T * 1.5, 66 * a + r * 0.4 + 10, lerp(0.0, 0.5, near) - wave, 0),
    headAt(-L * 0.92 - 56, -104, -0.72 - rock * 0.5, { yaw: 0.35, pitch: -0.25 }),
  ], { x: rock * T, y: -Math.max(0, -rock - 0.05) * L * 1.7, rot: rock, py: -T }) };
} });
/** 비눗방울 잡기: 위를 보며 두 앞발을 번갈아 휘적휘적. cue.v 방울이 있는 쪽(-1~1), cue.u 1이면 짝! 하고 두 손을 모은다 */
defineSitPose({ id: 'play-catch', sit: ({ panda, p, t }) => {
  const c = cue(panda), w = sin(t * 7.5), f = c.u, one = (s: number): Arm => { return f > 0.5 ? holdArm(-22, -6 + sin(t * 22) * 3) : { ...raised(p, 2.15 + s * w * 0.28, 2.7 + s * w * 0.36), over: true }; };
  return { armL: one(1), armR: one(-1), hx: c.v * 9, hrot: c.v * 0.12, lean: c.v * 0.06, hy: -7 - abs(w) * 3, pitch: -0.62, yaw: c.v * 0.4, feet: 0.16 + abs(w) * 0.12 };
} });
