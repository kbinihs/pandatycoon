// spacing.ts — 서로의 얼굴을 가리지 않게 자리를 고르는 셈. 그림을 모르는 순수한 규칙.
import type { Measure } from '../panda/measure';
import { clamp, lerp, smooth } from '../panda/paint';
import { SPACE } from '../game/tuning';
import { depth, GROUND, kidBoost, PANDA_SIZE, type Spot } from './layout';

/** 마을에 놓인 판다의 겉모습: 발밑(x, y), 머리(hx, hy, r), 몸통 타원(bx, by, bw, bh) */
export interface Figure { x: number; y: number; hx: number; hy: number; r: number; bx: number; by: number; bw: number; bh: number }
interface Body { m: Measure; age: number }
const size = (b: Body, y: number) => PANDA_SIZE * depth(y) * kidBoost(b.age) * b.m.scale;
/** 앉았을 때 */
export function seated(b: Body, s: Spot): Figure { const k = size(b, s.y), m = b.m; return { x: s.x, y: s.y, hx: s.x, hy: s.y + m.headY * k, r: 100 * k, bx: s.x, by: s.y - m.bodyH * 0.46 * k, bw: m.bodyW * 1.12 * k, bh: m.bodyH * 0.54 * k }; }
/** 걸을 때: 머리가 앞으로 나오고 낮다 */
export function walking(b: Body, s: Spot, dir: number): Figure { const k = size(b, s.y), m = b.m, L = m.bodyH * 0.57, T = m.bodyW * 0.62, g = m.bodyH * 0.42; return { x: s.x, y: s.y, hx: s.x + dir * (L * 0.86 + 50) * k, hy: s.y + Math.min(-g * 0.78 - T * 1.02 + 6, -m.headH - g * 0.5) * k, r: 100 * k, bx: s.x, by: s.y - (g * 0.4 + T) * k, bw: L * 1.05 * k, bh: (T + g * 0.4) * k }; }
/** 걷다가 앉을 때 머리가 뒤로 물러나는 거리 */
export const headLead = (b: Body, y: number) => (b.m.bodyH * 0.49 + 50) * size(b, y);

const FACE: [x: number, y: number, weight: number][] = [[-0.42, 0.08, 0.24], [0.42, 0.08, 0.24], [0, 0.42, 0.26], [0, -0.45, 0.06], [-0.72, 0.36, 0.1], [0.72, 0.36, 0.1]];
/** 뒤에 있는 판다의 얼굴이 앞 판다에게 가려지는 정도 0~1 */
export function cover(front: Figure, back: Figure): number {
  if (front.y < back.y || Math.abs(front.bx - back.hx) > front.bw + front.r + back.r) return 0; let sum = 0;
  for (const [u, v, w] of FACE) {
    const x = back.hx + u * back.r, y = back.hy + v * back.r, head = Math.hypot(x - front.hx, y - front.hy) / front.r, body = Math.hypot((x - front.bx) / front.bw, (y - front.by) / front.bh);
    const ear = Math.min(...[-1, 1].map((s) => Math.hypot(x - front.hx - s * front.r * 0.72, y - front.hy + front.r * 0.86) / (front.r * 0.36))); sum += w * (1 - smooth(0.94, 1.2, Math.min(head, body, ear)));
  }
  return sum;
}
/** 둘 사이에 가려지는 정도(앞뒤는 알아서) */
export const clash = (a: Figure, b: Figure) => (a.y >= b.y ? cover(a, b) : cover(b, a));

/** 여럿이 한자리에 모일 때의 자리. 큰 판다는 뒤, 작은 판다는 앞에, 얼굴이 모두 보이고 화면 안에 들게 조금씩 옮겨 가며 찾는다 */
export function arrange<T extends Body & { /** 멀리 못 가는 아기의 지금 자리. 그 언저리에 앉힌다 */ stay?: Spot }>(list: T[], { cx, half, fixed = [], rand }: { cx: number; half: number; fixed?: Figure[]; rand(): number }): Map<T, Spot> {
  const n = list.length, big = (b: Body) => b.age >= 2.4, rows = [list.filter(big), list.filter((b) => !big(b))], want = new Map<T, Spot>();
  rows.forEach((row, r) => row.forEach((b, i) => { const u = row.length > 1 ? i / (row.length - 1) - 0.5 : 0; want.set(b, { x: cx + u * half * (r ? 1.1 : 1.25), y: r ? GROUND.y1 - 12 - (i % 2) * 6 : 622 }); }));
  for (const b of list) if (b.stay) want.set(b, { x: clamp(b.stay.x, cx - half * 0.7, cx + half * 0.7), y: clamp(b.stay.y, 640, GROUND.y1 - 12) });
  const at = list.map((b) => ({ ...want.get(b)! })), figs = list.map((b, i) => seated(b, at[i]));
  const cost = (i: number, f: Figure, s: Spot) => { const w = want.get(list[i])!; let c = Math.abs(s.y - w.y) * 0.45 + Math.abs(s.x - w.x) * 0.12 + Math.max(0, Math.abs(f.hx - cx) + f.r * 1.05 - half) * 6; for (let j = 0; j < n + fixed.length; j++) if (j !== i) { const g = j < n ? figs[j] : fixed[j - n]; c += clash(f, g) * 900 + Math.max(0, (f.bw + g.bw) * 0.8 - Math.abs(f.bx - g.bx) - Math.abs(f.y - g.y) * 1.2) * 0.5; } return c; };
  for (let t = 0; t < 260 * n; t++) { const i = t % n, step = lerp(120, 10, t / (260 * n)), s = { x: at[i].x + (rand() - 0.5) * 2 * step, y: clamp(at[i].y + (rand() - 0.5) * 2 * step, GROUND.y0 + 12, GROUND.y1 - 4) }, f = seated(list[i], s); if (cost(i, f, s) < cost(i, figs[i], at[i])) { at[i] = s; figs[i] = f; } }
  return new Map(list.map((b, i) => [b, at[i]]));
}
/** 걸어가는 길을 앞이나 뒤로 얼마나 휘게 할지. 지나는 동안 서로의 얼굴을 가리지 않는 쪽을 고른다 */
export function detour(b: Body, from: Spot, to: Spot, others: Figure[]): number {
  if (!others.length || Math.abs(to.x - from.x) < 90) return 0; const dir = to.x < from.x ? -1 : 1; let best = 0, top = 1e9;
  for (const bend of SPACE.bends) { let c = Math.abs(bend) * 0.22; for (let i = 1; i <= 7; i++) { const s = along(from, to, bend, i / 8), f = walking(b, s, dir); for (const o of others) c += clash(f, o) * 60; } if (c < top) { top = c; best = bend; } }
  return best;
}
export const along = (a: Spot, b: Spot, bend: number, u: number): Spot => ({ x: lerp(a.x, b.x, u), y: clamp(lerp(a.y, b.y, u) + bend * 4 * u * (1 - u), GROUND.y0, GROUND.y1) });
