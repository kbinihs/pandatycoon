// 앉아서 먹는 여러 모습. 씹고 베어 무는 박자는 대본이 먹이(Morsel)로 준다.
import { bake, ellipse, lerp, spline } from '../paint';
import { definePose, defineSitPose, holdArm, place, raised, restArm, sitFrame, type PoseKit } from '../pose';
import { group, type Frame, type Place } from '../frame';
import { CHEW, chewJaw, foodScale, jawTurn, morselOf } from './eat-morsel';

const { sin, cos, abs, max } = Math;
/** 머리보다 앞, 손보다 뒤에 끼워 넣는다 */
const underHands = (f: Frame, ...add: Place[]) => { const h = f.places.findIndex((p) => p.slot === 'head'), i = f.places.findIndex((p, n) => n > h && p.slot.startsWith('hand')); f.places.splice(i < 0 ? f.places.length : i, 0, ...add); return f; };
const mouthY = (k: PoseKit) => k.p.headY + k.p.noseY + k.p.mouthY + 4;

/** 한 손에 얌전히 쥐고 먹기. v: 킁킁 맡는 정도 */
definePose({
  id: 'eat-one', view: 'front', lively: true,
  frame(k) {
    const { p, t } = k, m = morselOf(k), up = m.bite, jaw = chewJaw(k, m), sniff = m.v * sin(t * 22), f = sitFrame(k, { armR: null, hy: up * 3 + sniff * 1.6, hx: m.v * 7, hrot: 0.02 + up * 0.05 + jaw.x * 0.0022 + m.v * 0.06, pitch: 0.12 - up * 0.2 + m.v * 0.12, yaw: m.v * 0.3, jaw });
    const b = k.breath(), hx = sin(t * 0.7) * 0.012 * -p.headY, y = -b * p.bodyH * 0.02, [gx, gy] = k.parts.grip, w = sin(t * 12.9), down = 1 - up;
    f.places.push(...group([place('held', m, gx, gy, -1.62 + m.chew * 0.05 * w, foodScale(k)), place('handR', k.parts.holdArm())], { x: p.shX + hx * 0.7 + down * 9, y: p.shY + y + down * 16, rot: 0.14 * down + w * 0.014 * m.chew })); return f;
  },
});
/** 껍질을 한 가닥씩 벗기기: 왼손에 세워 쥐고 오른손으로 죽 내린다. v: 내린 정도 0~1 */
definePose({
  id: 'eat-peel', view: 'front', lively: true,
  frame(k) {
    const { p } = k, m = morselOf(k), s = foodScale(k), v = m.v, y0 = p.headY + p.headH + 40 + m.h * s * 0.6, f = sitFrame(k, { armL: restArm(-0.42, -30 * p.armS, y0 + m.h * s * (m.long && m.h > 50 ? 0.1 : 0.62) - p.shY - 74 * p.armS), armR: holdArm(-30 * p.armS + v * 8, lerp(56, 104, v) * p.armS, lerp(0, 0.3, v)), hy: 7, pitch: 0.95, hrot: -0.05 + v * 0.04 });
    const stick = place('held', m.mid, -5, y0, m.long ? 0.1 : 0, s * 1.18), h = f.places.findIndex((q) => q.slot === 'handL' || q.slot === 'armL'); f.places.splice(h < 0 ? f.places.length : h, 0, stick); return f;
  },
});
/** 두 손으로 꼭 쥐고 먹기(아이들). 우유는 고개를 들고 꼴깍꼴깍 */
definePose({
  id: 'eat-two', view: 'front', lively: true,
  frame(k) {
    const { t } = k, m = morselOf(k), up = m.bite, s = foodScale(k), g = k.parts.grip[0] + k.p.shX, jaw = chewJaw(k, m, CHEW['eat-two']), H = m.h * s, low = (1 - up) * 34, wob = sin(t * 16) * m.chew;
    const dx = -(g - (m.long ? 15 : 27) * s) + 6, dy = H * 0.86 + low + wob, f = sitFrame(k, { armL: holdArm(dx, dy, 0.05), armR: holdArm(dx, dy + 2, 0.05), hy: up * 2 - m.v * 4, pitch: 0.18 - up * 0.1 - m.v * 0.55, hrot: jaw.x * 0.003, jaw, feet: 0.06 + m.v * 0.12, footL: sin(t * 5) * 0.16 * m.v, footR: sin(t * 5 + 1.6) * 0.16 * m.v });
    return underHands(f, place('held', m.mid, 0, mouthY(k) + H - 3 + low - m.v * 5 + wob, 0, s));
  },
});
/** 땅에 놓인 먹이를 몸을 숙여 킁킁. v: 숙인 정도 */
definePose({
  id: 'eat-sniff', view: 'front', lively: true,
  frame(k) {
    const { p, t } = k, m = morselOf(k), v = m.v, s = foodScale(k), nose = sin(t * 21) * v, f = sitFrame(k, { armL: restArm(-0.12 * v, 2, 5 * v), armR: restArm(-0.12 * v, 2, 5 * v), hy: v * 20 + nose * 1.7, hx: sin(t * 2.4) * 6 * v, hrot: sin(t * 2.4) * 0.05 * v, pitch: 0.3 + v * 0.8 });
    f.places.push(place('held', m.mid, 0, p.footY + 34 - m.h * s * 0.7, m.long ? 0.5 : 0, s)); return f;
  },
});
/** 고개를 홱 돌리고 손을 멀리: "이건 좀…" */
definePose({
  id: 'eat-no', view: 'front', lively: true,
  frame(k) {
    const { p, t, parts } = k, m = morselOf(k), s = foodScale(k), a = { up: 1.0 + sin(t * 1.6) * 0.03, fore: 1.72 + sin(t * 1.6) * 0.05, long: lerp(1.5, 1.1, p.armS) }, f = sitFrame(k, { armR: { ...a, over: true }, hx: -9, hrot: -0.1, yaw: -0.5, pitch: 0.05 }), U = parts.armU * (1 + (a.long - 1) * 0.6), F = parts.armF * a.long;
    return underHands(f, place('held', m.mid, p.shX - 5 * p.armS + U * sin(a.up) + F * sin(a.fore), p.shY - 3 * p.armS + U * cos(a.up) + F * cos(a.fore) - m.h * s * 0.45, m.long ? 0.35 : 0.1, s));
  },
});
/** 통째로 넣고 볼이 빵빵. 두 손으로 볼을 감싼다 */
definePose({
  id: 'eat-cheeks', view: 'front', lively: true, fits: (age) => age < 2.9,
  frame(k) {
    const { p, t, parts } = k, m = morselOf(k), jaw = chewJaw(k, m, CHEW['eat-cheeks'], 1.5), c = m.v, side = sin(jawTurn(t, CHEW['eat-cheeks']) * Math.PI) * 0.14 * m.chew, bulge = parts.get('bulge', () => bake({ shapes: [parts.fur(spline(ellipse(0, 0, 38, 33)), 3, null, 71)], base: parts.C.white, res: parts.res, vol: 0.5, line: 0.42, seed: 9 }));
    const cheek = (q: number) => place('cheek' + q, bulge, q * (62 + 22 * c), p.headY + 34 + jaw.y * 0.6, q * 0.25, (0.85 + 0.3 * c) * (1 + side * q), 0.95 + 0.3 * c), hand = holdArm(26 + 6 * c, 26 + jaw.y * 0.8, 0.1);
    return sitFrame(k, { armL: hand, armR: hand, mid: [cheek(-1), cheek(1)], jaw: { ...jaw, open: 0 }, hy: abs(sin(t * 9)) * -3 * m.chew, pitch: -0.05, feet: 0.1 + abs(sin(t * 9)) * 0.1 * m.chew });
  },
});
/** 앗, 떨어뜨렸다: 몸을 기울여 옆을 내려다보며 손을 뻗는다. v: -1 왼쪽, 1 오른쪽 */
definePose({
  id: 'eat-oops', view: 'front', lively: true,
  frame(k) { const { p, t } = k, d = morselOf(k).v < 0 ? -1 : 1, far = { up: 0.75, fore: 0.62 + sin(t * 7) * 0.09, long: lerp(1.7, 1.15, p.armS) }, near = restArm(0.1, 0, 0); return sitFrame(k, { armL: d < 0 ? far : near, armR: d > 0 ? far : near, lean: 0.11 * d, hx: d * 9, hy: 8, hrot: 0.12 * d, yaw: d * 0.75, pitch: 0.95 }); },
});
/** 배불러요: 고개를 젓고 배를 통통 */
defineSitPose({ id: 'eat-full', expr: 'tender', sit: ({ t, p }) => { const no = sin(t * 5.2); return { armL: restArm(0.28 - abs(sin(t * 6)) * 0.3, -4 * p.armS), armR: restArm(0.28 - abs(sin(t * 6 + 1.5)) * 0.3, -4 * p.armS), yaw: no * 1.0, hrot: no * 0.05, hx: no * 5, pitch: -0.5, lean: -no * 0.008 }; } });
/** 떨어진 먹이를 두 손 번쩍 들어 "찾았다!" */
defineSitPose({ id: 'eat-found', sit: (k) => { const { t, p } = k, m = morselOf(k), s = foodScale(k); return { front: [place('held', m.mid, 0, p.headY - p.crown - m.h * s * 0.8 - max(0, sin(t * 8)) * 5, m.long ? 1.3 : 0, s)], armL: raised(p, 2.4, 2.9), armR: raised(p, 2.4, 2.9), hy: max(0, sin(t * 8)) * -5, feet: 0.15 }; } });
