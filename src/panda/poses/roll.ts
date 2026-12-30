import { definePose, headAt, place, type PoseKit } from '../pose';
import { group } from '../frame';

const { sin } = Math;
const lyingLegs = (k: PoseKit) => {
  const { p, parts } = k, R = p.footR, a = p.armS;
  return {
    arm: (n: string, x: number, y: number, len: number, rot: number, far: number) => k.limb('hand' + n, 'rarm' + n, [[0, 14 * a, p.armR * 1.05], [-3, -len * 0.45, p.armR], [5, -len, p.armR * 0.98]], 80 + far, x, y, rot, { paw: true, light: far ? 0.6 : 1 }),
    leg: (n: string, x: number, y: number, len: number, rot: number, s: number, far: number) => group([
      k.limb('leg' + n, 'rleg' + n, [[0, 8, R * 1.06], [2, -len * 0.5, R], [3, -len, R * 0.94]], 84 + far, 0, 0, 0, { light: far ? 0.6 : 1 }),
      place('sole' + n, parts.sole(s), 4, -len - R * 0.1, -rot * 0.5 + s * 0.2)], { x, y, rot }),
  };
};

/** 발라당: 등을 대고 누워 네 발을 하늘로 */
definePose({
  id: 'roll', view: 'side',
  frame(k) {
    const { p, parts, t, L, T } = k, R = p.footR, a = p.armS, ph = t * 1.5, rock = sin(ph) * 0.13 + sin(ph * 0.5 + 1) * 0.04 + k.rock, b = k.breath(0.4), la = k.leg * 0.5, wa = k.wig * 0.4, { arm, leg } = lyingLegs(k);
    return {
      shade: [-L * 0.3 - 30, L * 1.3 + 66, 18],
      places: group([
        arm('L', L * 0.2, -T * 1.62, 62 * a + 8, 0.2 + sin(ph * 1.7) * 0.16 + wa, 1),
        ...leg('L', L * 0.52, -T * 1.62, R * 1.1, 0.08 + sin(ph * 1.7 + 2.2) * 0.15 + la, 1, 1),
        place('tail', parts.tail(), L * 0.98, -T * 0.42, 0.4 + sin(ph * 2) * 0.08),
        place('body', parts.side('roll'), 0, 0, 0, 1 + b * 0.006, 1 + b * 0.022),
        ...leg('R', L * 0.78, -T * 1.22, R * 1.35, 0.42 + sin(ph * 1.7 + 0.6) * 0.17 - la, -1, 0),
        arm('R', -L * 0.10, -T * 1.42, 74 * a + 14, 0.02 + sin(ph * 1.7 + 1.4) * 0.2 - wa, 0),
        headAt(-L * 0.92 - 58, -104, -0.80 - rock * 0.55 + sin(ph + 0.8) * 0.05, { yaw: 0.2, pitch: -0.1 }),
      ], { x: rock * T * 1.2, y: -Math.max(0, -rock - 0.05) * L * 1.7, rot: rock, py: -T }), // 머리가 땅속으로 들어가지 않게 살짝 든다
    };
  },
});

/** 공처럼 말기: 데굴데굴 구를 때. panda.spin 과 함께 쓴다 */
definePose({
  id: 'ball', view: 'side',
  frame(k) {
    const { p, parts, L, T } = k, R = p.footR, a = p.armS, { arm, leg } = lyingLegs(k);
    return {
      shade: [-L * 0.2, L * 1.25, 18],
      places: [
        arm('L', -L * 0.12, -T * 1.0, 60 * a + 6, -0.5, 1), ...leg('L', L * 0.42, -T * 1.35, R * 0.9, -0.45, 1, 1),
        place('body', parts.side('roll'), 0, 0, 0, 0.98, 1),
        headAt(-L * 0.62, -T * 1.28, -0.35, { pitch: 0.55, sq: 0.97 }),
        ...leg('R', L * 0.62, -T * 1.12, R * 1.0, -0.62, -1, 0), arm('R', L * 0.02, -T * 0.9, 56 * a + 8, -0.75, 0),
      ],
    };
  },
});
