// 마당 물건과 노는 포즈: 물장구, 꽃 냄새, 울타리 너머 까꿍
import { clamp, lerp } from '../paint';
import { defineSitPose, mixArm, place, raised, restArm, type Arm } from '../pose';
import { cue } from './play-cue';

const { sin, abs, max } = Math;
/** 물장구: 두 앞발로 물을 번갈아 첨벙. cue.u 세기 0~1(0이면 살살 손만 담근다), cue.w 1이면 머리에 연잎을 얹는다(toy) */
defineSitPose({ id: 'play-splash', sit: ({ panda, p, t }) => {
  const c = cue(panda), low: Arm = { up: 0.8, fore: 0.15, long: 1.2, over: true }, hit = (ph: number): Arm => { const s = max(0, sin(t * 9 + ph)); return { ...mixArm(low, raised(p, 1.9, 2.3), (0.12 + s * 0.88) * c.u), over: true }; };
  return { armL: hit(0), armR: hit(Math.PI), feet: 0.55 + abs(sin(t * 4.5)) * 0.25 * c.u, footL: sin(t * 5) * 0.12, footR: sin(t * 5 + 1) * 0.12, hy: -abs(sin(t * 9)) * 4 * c.u, lean: sin(t * 9) * 0.035 * c.u, pitch: 0.1, front: c.w > 0 ? [place('crown', c.toy, 0, p.headY - p.crown * 0.94, sin(t * 1.3) * 0.05, clamp(c.w))] : [] };
} });
/** 꽃 냄새 맡기: 고개를 숙여 코를 킁킁. cue.u 숙인 정도 0~1, cue.v 숙인 쪽(-1~1), cue.w 1이면 머리에 꽃을 얹는다(toy) */
defineSitPose({ id: 'play-sniff', sit: ({ panda, p, t }) => {
  const c = cue(panda), u = c.u, s = sin(t * 13) * u, arm = restArm(-0.4 * u, -9 * p.armS * u);
  return { armL: arm, armR: arm, hx: c.v * u * 34, hy: u * p.bodyH * 0.2 + s * 1.5, hrot: c.v * u * 0.24, pitch: u * 0.95 + s * 0.08, lean: c.v * u * 0.07, front: c.w > 0 ? [place('crown', c.toy, c.v * u * 34 + 30, p.headY - p.crown * 0.86 + u * p.bodyH * 0.2, 0.3, clamp(c.w))] : [] };
} });
/** 울타리 너머로 내다보기: 두 앞발을 울타리에 척. cue.u 숨기 0~1(1이면 귀만 보인다), cue.w 울타리 높이(몸 좌표), cue.v 기웃거리는 쪽 */
defineSitPose({ id: 'play-peek', sit: ({ panda, p, parts, t }) => {
  const c = cue(panda), h = c.w || p.bodyH * 0.8, R = p.armR, hide = max(0, 40 - h - p.headY), paw = parts.limb('peekpaw', [[0, -R * 0.35, R * 0.98], [1, R * 0.35, R * 0.98]], 43, { paw: true });
  const put = (s: number) => place(s < 0 ? 'pawL' : 'pawR', paw, s * (p.shX * 0.72 + 26 * clamp(3 - panda.age)) + c.v * 6, -h + c.u * R * 0.5 - max(0, sin(t * 3 + s)) * 2, -s * 0.1);
  return { front: [put(-1), put(1)], hx: c.v * 20, hrot: c.v * 0.13 + sin(t * 1.4) * 0.02, hy: hide * c.u, pitch: lerp(0.05, 0.3, c.u), lean: c.v * 0.04 };
} });
