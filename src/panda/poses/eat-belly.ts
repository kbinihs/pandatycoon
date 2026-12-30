import { lerp } from '../paint';
import { definePose, headAt, place } from '../pose';
import { group } from '../frame';
import { CHEW, chewJaw, foodScale, morselOf } from './eat-morsel';

const { sin, cos, PI } = Math;
/** 누워서 배 위에 먹이를 올려놓고 먹기 (판돌의 버릇). bite 0이면 배 위, 1이면 입. v: 배 위에서 통 튀는 높이 */
definePose({
  id: 'eat-belly', view: 'side', fits: (age) => age > 1.8,
  frame(k) {
    const { p, t, parts, L } = k, m = morselOf(k), u = m.bite, T = p.bodyW * 0.62, R = p.footR, b = k.breath(0.24), rock = sin(t * 0.8) * 0.015 + k.rock, jaw = chewJaw(k, m, CHEW['eat-belly']), s = foodScale(k) * 1.05, H = m.h * s, w = sin(t * 12.9) * m.chew;
    const leg = (n: string, x: number, y: number, len: number, rot: number, q: number, far: number) => group([
      k.limb('leg' + n, 'lleg' + n, [[0, 8, R * 1.1], [2, -len * 0.5, R * 1.02], [3, -len, R * 0.95]], 86 + far, 0, 0, 0, { light: far ? 0.6 : 1 }),
      place('sole' + n, parts.sole(q), 4, -len - R * 0.1, -rot * 0.55 + q * 0.2 + k.wig * 0.4)], { x, y, rot });
    // 어깨를 중심으로 배 위와 입 사이를 오간다
    const sx = -L * 0.14, sy = -T * 1.12, hx = -L * 0.92 - 52, hy = -92, hr = -0.62 - rock * 0.5, my = p.noseY + p.mouthY + 3, mx = hx - sin(hr) * my, mz = hy + cos(hr) * my;
    const lift = m.v * 26, bx = L * 0.34, by = -T * (1.98 + b * 0.05) - (m.long ? 15 : m.h * 0.86) * s - lift, px = mx + 0.86 * H, py = mz - 0.5 * H, pol = (x: number, y: number) => [Math.hypot(x - sx, y - sy), Math.atan2(y - sy, x - sx)], [r0, a0] = pol(bx, by), [r1, a1r] = pol(px, py), a1 = a1r > 0 ? a1r - 2 * PI : a1r;
    const r = lerp(r0, r1, u) + sin(u * PI) * 14, a = lerp(a0, a1, u), fx = sx + cos(a) * r, fy = sy + sin(a) * r + w, turn = m.long ? lerp(-1.62 + sin(t * 1.5) * 0.04, -2.1, u) : lerp(sin(t * 1.5) * 0.07, -0.75, u);
    const food = place('held', m.mid, fx, fy, turn, s), reach = lerp(a0 + 0.12, a1 - 0.05, u) - 2.976, arm = k.limb('handR', 'larm', [[0, -6, p.armR * 1.05], [-26, 26, p.armR], [-62, 30, p.armR * 0.95], [-84, 14, p.armR * 0.92]], 88, sx, sy, reach + w * 0.01, { paw: true }); arm.sx = lerp(1.12, 1, u);
    return {
      shade: [-L * 0.25, L * 1.85, 20],
      places: group([
        ...leg('L', L * 0.62, -T * 1.45, R, 0.30 + sin(t * 1.3) * 0.05, 1, 1), place('tail', parts.tail(), L, -T * 0.4, 0.4),
        place('body', parts.side('roll'), 0, 0, 0, 1 + b * 0.006, 1 + b * 0.03), ...(u < 0.5 ? [food] : []), ...leg('R', L * 0.86, -T * 0.95, R * 1.15, 0.72 + sin(t * 1.3 + 1) * 0.06, -1, 0),
        headAt(hx, hy, hr + jaw.x * 0.002, { yaw: 0.12 + (1 - u) * 0.3, pitch: 0.1, jaw }), ...(u < 0.5 ? [] : [food]), arm,
      ], { x: rock * T * 0.3, rot: rock, py: -T }),
    };
  },
});
