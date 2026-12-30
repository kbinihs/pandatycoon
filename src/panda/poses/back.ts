import { definePose, headAt, place } from '../pose';

/** 뒷모습: 동그란 등, V/U 무늬, 흰 꼬리 */
definePose({
  id: 'back', view: 'front', lively: true,
  frame(k) {
    const { p, parts, t } = k, b = k.breath(), sway = Math.sin(t * 0.7) * 0.014, w = p.bodyW;
    const foot = parts.limb('bfoot', [[0, 0, p.footR], [0, 4, p.footR]], 97);
    return {
      shade: [0, p.footX + p.footR, 20],
      places: [
        ...[-1, 1].map((s) => place(s < 0 ? 'legL' : 'legR', foot, s * w * 0.92, p.footY + 4, s * 0.5, 0.72, 1)),
        ...[-1, 1].map((s) => place(s < 0 ? 'armL' : 'armR', parts.limb('barm', () => { const a = p.armS, R = p.armR; return [[-6 * a, -4, R], [17 * a, 30 * a, R * 1.05], [6 * a, 62 * a, R], [-26 * a, 76 * a, R * 0.98]]; }, 41, { paw: true }), s * (p.shX + 4), p.shY - b * 3, s * Math.sin(t * 0.9 + s) * 0.02, s, 1)),
        place('body', parts.bodyBack(), 0, 0, sway, 1 + b * 0.012, 1 + b * 0.02),
        place('tail', parts.tail(), 0, -p.bodyH * 0.13, Math.sin(t * 2.3) * 0.07 + k.wig * 0.2),
        headAt(sway * -p.headY, p.headY + 6 - b * 4, sway * 1.5, { back: true }),
      ],
    };
  },
});
