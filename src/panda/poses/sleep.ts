import { definePose, headAt, place } from '../pose';

/** 턱을 땅에 붙이고 늘어져 자기 */
definePose({
  id: 'sleep', view: 'side', expr: 'asleep',
  frame(k) {
    const { p, parts, L } = k, T = p.bodyW * 0.62, b = k.breath(0.19), R = p.footR, ar = p.armR, hx = -L * 0.86;
    return {
      shade: [0, L * 1.9, 20],
      places: [
        place('tail', parts.tail(), L * 1.02, -T * 1.02 * (1 + b * 0.03), 0.15),
        place('body', parts.side('loaf'), 0, 0, 0, 1 + b * 0.008, 1 + b * 0.045),
        k.limb('legR', 'sleg', [[-L * 0.4, -R * 0.4, R * 1.2], [0, -R * 0.1, R * 1.02], [L * 0.34, 0, R * 0.86]], 90, L * 0.96, -R * 0.86),
        place('soleR', parts.sole(1), L * 1.3 + R * 0.42, -R * 0.86, 1.15 + k.wig * 0.6, 0.92),
        k.limb('handL', 'sarmL', [[0, -ar * 0.44, ar], [-74, -ar * 0.29, ar], [-112, 0, ar * 0.95]], 92, hx, -ar * 0.86, 0, { paw: true }),
        headAt(hx, -p.headH * 0.86 - b * 2.5, -0.07 + b * 0.012, { sq: 0.94 }),
        k.limb('handR', 'sarmR', [[26, -ar * 0.39, ar * 1.02], [0, 0, ar], [-32, ar * 0.16, ar * 0.95]], 93, hx + 78, -ar * 0.86, 0, { paw: true }),
      ],
    };
  },
});
