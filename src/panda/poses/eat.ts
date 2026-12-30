import { definePose, headAt, place, sitFrame } from '../pose';
import { group } from '../frame';

const { sin, PI } = Math;
/** 앉아서 한 손에 쥐고 먹기. 먹이는 panda.held 로 바꾼다 */
definePose({
  id: 'eat', view: 'front', lively: true, early: true,
  frame(k) {
    const { p, t, chew: ca, bite: raise } = k, jaw = k.jaw(true), f = sitFrame(k, { armR: null, hy: raise * 3, hrot: 0.02 + raise * 0.05 + jaw.x * 0.0022, pitch: 0.12 - raise * 0.2, jaw });
    const b = k.breath(), hx = sin(t * 0.7) * 0.012 * -p.headY, up = -b * p.bodyH * 0.02, bs = 0.62 + 0.42 * p.armS;
    // 손의 위치는 입에서 거꾸로 셈하므로 어느 나이·체형이든 먹이가 입에 닿는다
    const [gx, gy] = k.parts.grip, w = sin(t * 2 * PI * 2.05);
    const food = place('held', k.held, gx, gy, -1.62 + ca * 0.05 * sin(t * 2 * PI * 2.05 + 0.8), bs);
    const arm = place('handR', k.parts.holdArm());
    f.places.push(...group([food, arm], { x: p.shX + hx * 0.7 + (1 - raise) * 7, y: p.shY + up + (1 - raise) * 9, rot: 0.10 * (1 - raise) + w * 0.014 * ca }));
    return f;
  },
});

/** 누워서 배 위에 먹이를 쌓아 두고 먹기 (판돌의 버릇) */
definePose({
  id: 'lounge', view: 'side', fits: (age) => age > 1.8,
  frame(k) {
    const { p, t, parts, L, chew: ca, bite: raise } = k, T = p.bodyW * 0.62, R = p.footR, b = k.breath(0.24), rock = sin(t * 0.8) * 0.015 + k.rock, jaw = k.jaw(true);
    const leg = (n: string, x: number, y: number, len: number, rot: number, s: number, far: number) => group([
      k.limb('leg' + n, 'lleg' + n, [[0, 8, R * 1.1], [2, -len * 0.5, R * 1.02], [3, -len, R * 0.95]], 86 + far, 0, 0, 0, { light: far ? 0.6 : 1 }),
      place('sole' + n, parts.sole(s), 4, -len - R * 0.1, -rot * 0.55 + s * 0.2 + k.wig * 0.4)], { x, y, rot });
    const pile = ([[L * 0.42, 6, 1.35], [L * 0.16, 2, 1.75], [L * 0.30, -9, 1.5]] as const).map(([x, y, a], i) => place('pile' + i, k.held, x, -T * (2.0 + b * 0.05) + y, a - PI, 0.82));
    return {
      shade: [-L * 0.25, L * 1.85, 20],
      places: group([
        ...leg('L', L * 0.62, -T * 1.45, R, 0.30 + sin(t * 1.3) * 0.05, 1, 1),
        place('tail', parts.tail(), L, -T * 0.4, 0.4),
        place('body', parts.side('roll'), 0, 0, 0, 1 + b * 0.006, 1 + b * 0.03), ...pile,
        ...leg('R', L * 0.86, -T * 0.95, R * 1.15, 0.72 + sin(t * 1.3 + 1) * 0.06, -1, 0),
        headAt(-L * 0.92 - 52, -92, -0.62 - rock * 0.5 + jaw.x * 0.002, { yaw: 0.12, pitch: 0.1, jaw, bite: { x: 5 + 46 * 0.85 + (1 - raise) * 5, y: 3, rot: -1.72 + ca * 0.05 * sin(t * 12.9), k: 0.85, art: k.held } }),
        k.limb('handR', 'larm', [[0, -6, p.armR * 1.05], [-26, 26, p.armR], [-62, 30, p.armR * 0.95], [-84, 14, p.armR * 0.92]], 88, -L * 0.14, -T * 1.12, (1 - raise) * 0.08 + ca * sin(t * 12.9) * 0.012, { paw: true }),
      ], { x: rock * T * 0.3, rot: rock, py: -T }),
    };
  },
});
