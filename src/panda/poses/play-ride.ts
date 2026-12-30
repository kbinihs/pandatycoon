// 놀이기구 포즈: 그네, 사다리 오르기, 미끄럼틀, 해먹
import { lerp, smooth } from '../paint';
import { definePose, defineSitPose, headAt, mixArm, place, raised, restArm, type Arm } from '../pose';
import { group } from '../frame';
import { cue } from './play-cue';

const { sin, max, PI } = Math;
/** 그네: 두 줄을 잡고 발을 구른다. cue.u 발 차기(-1 접기 ~ 1 뻗기), cue.v 1이면 겁나서 꼭 붙잡고 움츠린다 */
defineSitPose({ id: 'play-swing', sit: ({ panda, p, t }) => {
  const c = cue(panda), tight = c.v, grip: Arm = { ...raised(p, lerp(1.35, 1.1, tight), lerp(2.95, 3.1, tight)), over: true }, kick = max(0, c.u);
  return { armL: grip, armR: grip, feet: 0.08 + kick * 0.75, footL: -kick * 0.2 + sin(t * 3) * 0.04, footR: kick * 0.2 + sin(t * 3 + 1) * 0.04, hy: tight * 12 - kick * 3, pitch: tight * 0.4 - kick * 0.25, hrot: c.u * 0.03 };
} });
/** 사다리 오르기(뒷모습): 팔을 번갈아 뻗고 엉덩이를 씰룩인다. cue.u 오른 칸 수 */
definePose({ id: 'play-climb', view: 'front', lively: false, frame(k) {
  const { p, parts } = k, ph = cue(k.panda).u * PI, s1 = sin(ph), sway = s1 * 0.075, w = p.bodyW, hx = sway * -p.headY, foot = parts.limb('bfoot', [[0, 0, p.footR], [0, 4, p.footR]], 97);
  const arms = [-1, 1].flatMap((s) => { const a = raised(p, 2.0 + s * s1 * 0.4, 2.85 + s * s1 * 0.2), l = a.long ?? 1, ul = 1 + (l - 1) * 0.6, x = s * (p.shX - 5 * p.armS) + hx * 0.7, y = p.shY, U = parts.armU * ul, n = s < 0 ? 'L' : 'R'; return [place('uarm' + n, parts.upperArm(), x, y, -s * a.up, s, ul), place('hand' + n, parts.foreArm(), x + s * U * sin(a.up), y + U * Math.cos(a.up), -s * a.fore, s, l * (1 + s * s1 * 0.18))]; });
  return { shade: [0, p.footX + p.footR, 20], places: [
    ...[-1, 1].map((s) => place(s < 0 ? 'legL' : 'legR', foot, s * w * 0.72, p.footY + 4 + max(0, -s * s1) * -p.footR * 0.9, s * 0.4, 0.72, 1)), ...arms,
    place('body', parts.bodyBack(), 0, 0, sway), place('tail', parts.tail(), sway * 40, -p.bodyH * 0.13, s1 * 0.35),
    headAt(hx, p.headY + 6, sway * 0.6, { back: true }),
  ] };
} });
/** 미끄럼틀 타기: 발을 앞으로 들고 뒤로 젖힌다. cue.u 팔(0 옆을 짚음 → 1 만세), cue.v 1이면 눈 꼭 감고 웅크린다 */
defineSitPose({ id: 'play-slide', sit: ({ panda, p, t }) => {
  const c = cue(panda), brace: Arm = { up: 0.78, fore: 0.02, long: 1.1 }, a = mixArm(brace, raised(p, 2.3 + sin(t * 13) * 0.08, 2.8 + sin(t * 13 + 1) * 0.16), smooth(0, 1, c.u)), arm: Arm = c.v > 0.5 ? restArm(-0.42, -10 * p.armS) : { ...a, over: c.u > 0.5 };
  return { armL: arm, armR: arm, feet: 0.85, footL: sin(t * 15) * 0.05 - 0.1, footR: 0.1 - sin(t * 15) * 0.05, hy: -4 + c.v * 14, pitch: -0.2 + c.v * 0.7 };
} });
/** 해먹에 눕기: 천이 몸 아래를 가리므로 머리·배·발만 또렷하면 된다. cue.u 1이면 폭 웅크려 귀와 눈만 보인다, cue.v 발 까딱이기, cue.w 1이면 팔을 아래로 툭 늘어뜨린다(0이면 배 위) */
definePose({ id: 'play-nap', view: 'side', frame(k) {
  const { p, parts, t, L, T } = k, c = cue(k.panda), b = k.breath(0.2), R = p.footR, a = p.armS, cu = c.u, foot = sin(t * 4.2) * 0.22 * c.v, rock = k.rock;
  const leg = (n: string, x: number, y: number, rot: number, s: number, far: number) => group([k.limb('leg' + n, 'nleg' + n, [[0, 10, R * 1.05], [2, -R * 0.8, R], [3, -R * 1.5, R * 0.94]], 86 + far, 0, 0, 0, { light: far ? 0.6 : 1 }), place('sole' + n, parts.sole(s), 4, -R * 1.6, -rot * 0.6 + s * 0.2 + foot * s)], { x, y, rot });
  return { shade: [0, L * 1.2, 14], places: group([
    ...leg('L', L * 0.52, -T * 1.42 + cu * T * 0.5, 0.42 + foot * 0.4, 1, 1),
    place('body', parts.side('roll'), L * 0.05, 0, 0.05, 0.86, (0.9 - cu * 0.12) * (1 + b * 0.04)),
    ...leg('R', L * 0.74, -T * 1.12 + cu * T * 0.5, 0.62 - foot * 0.4, -1, 0),
    k.limb('handR', 'narm', [[0, -6, p.armR * 1.05], [18 * a, 10 * a, p.armR], [50 * a, 12 * a, p.armR * 0.96], [70 * a, 2, p.armR * 0.92]], 88, -L * 0.16, -T * 1.36 - b * 4, lerp(0.16, 1.5, c.w), { paw: true }),
    headAt(-L * 0.62 - 28 * a, -T * 1.12 - 58 + cu * 26 - b * 2, -0.42 + cu * 0.2 + sin(t * 0.9) * 0.015, { yaw: 0.1, pitch: 0.15 + cu * 0.3 }),
  ], { rot: rock, py: -T }) };
} });
