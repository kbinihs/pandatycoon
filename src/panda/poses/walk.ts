import { clamp, lerp, smooth } from '../paint';
import { definePose, headAt, place } from '../pose';

const { sin, PI } = Math;
/** 어슬렁어슬렁: 안짱걸음 + 엉덩이 씰룩. stride 는 실제로 움직인 거리로 돌아가므로 발이 미끄러지지 않는다 */
export const SWING = 0.34;
definePose({
  id: 'walk', view: 'side', early: true, lively: true,
  frame(k) {
    const { p, parts, L } = k, T = p.bodyW * 0.62, lg = p.bodyH * 0.42, ar = p.armR * 1.04, f = k.stride, run = k.run, top = -lg * 0.78, b = sin(f * 4 * PI) * 0.5 + 0.5;
    const bound = run * Math.max(0, sin(f * 2 * PI)) * lg * 0.32, swing = SWING * (1 + run * 0.35);
    const leg = (slot: string, x: number, ph: number, key: string, big: number, far: number) => {
      const u = (((f + ph) % 1) + 1) % 1, st = 0.62 - run * 0.1, v = clamp((u - st) / (1 - st)), a = u < st ? lerp(-1, 1, u / st) : lerp(1, -1, smooth(0, 1, v)), up = u < st ? 0 : sin(v * PI);
      return k.limb(slot, 'w' + key, [[0, big ? -lg * 0.1 : -lg * 0.2, ar * (big ? 1.32 : 1.12)], [1, lg * 0.32, ar * 1.04], [-4, lg * 0.78 - ar * 0.95, ar]], 95 + big * 2 + far, x, top - up * lg * (0.16 + run * 0.12) + (far ? -5 : 0) - bound * 0.8, -a * swing + up * 0.14, { light: far ? 0.55 : 1, paw: !far });
    };
    const roll = sin(f * 2 * PI) * (0.028 + run * 0.05), by = top + T * 0.42 - b * 3 - bound;
    return {
      shade: [-L * 0.1, L * 1.55 * (1 - bound / lg * 0.3), 17],
      places: [
        leg('handR', -L * 0.72, 0.75, 'fF', 0, 1), leg('legL', L * 0.40, 0.25, 'hF', 1, 1),
        place('tail', parts.tail(), L * 1.02, by - T * 1.38, roll + sin(f * 2 * PI + 1) * 0.22),
        place('body', parts.side('walk'), 0, by, roll),
        leg('handL', -L * 0.38, 0.25, 'fN', 0, 0), leg('legR', L * 0.66, 0.0, 'hN', 1, 0),
        headAt(-L * 0.86 - 50, Math.min(top - T * 1.02 + 6, -p.headH - lg * 0.5) - sin(f * 4 * PI - 0.7) * (3.2 + run * 3) - bound * 1.15, sin(f * 2 * PI + 0.5) * 0.045 - 0.03, { yaw: -0.55, pitch: 0.1 }),
      ],
    };
  },
});
