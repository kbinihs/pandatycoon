// frame.ts — 포즈 한 장면을 "부위 배치 목록"이라는 데이터로 다룬다. 배치끼리는 섞을 수 있으므로 포즈 사이가 부드럽게 이어진다.
import { clamp, lerp, smooth } from './paint';
import type { Drawable } from './parts';

export interface Jaw { x: number; y: number; open: number }
export interface HeadSpec { yaw: number; pitch: number; sq: number; jaw: Jaw; back: boolean; bite: Bite | null }
/** 입에 문 먹이. 머리 좌표계에서 입 기준 위치 */
export interface Bite { x: number; y: number; rot: number; k: number; art: Drawable }
export interface Place {
  /** 부위의 자리 이름. 두 포즈에서 이름이 같으면 이어서 움직이고, 다르면 서서히 바뀐다 */
  slot: string;
  x: number; y: number; rot: number; sx: number; sy: number; alpha: number;
  art: Drawable;
  head?: HeadSpec;
  /** 좌우를 뒤집을 때 그림은 뒤집지 않는다(머리, 글자) */
  free?: boolean;
}
export interface Frame { places: Place[]; shade: [x: number, rx: number, ry: number] }

export const place = (slot: string, art: Drawable, x = 0, y = 0, rot = 0, sx = 1, sy = sx): Place => ({ slot, art, x, y, rot, sx, sy, alpha: 1 });

/** 여러 부위를 한 덩어리로 돌리고 옮긴다. (px, py)가 회전 중심 */
export function group(places: Place[], { x = 0, y = 0, rot = 0, px = 0, py = 0 }: { x?: number; y?: number; rot?: number; px?: number; py?: number }): Place[] {
  const c = Math.cos(rot), s = Math.sin(rot);
  for (const p of places) { const dx = p.x - px, dy = p.y - py; p.x = px + dx * c - dy * s + x; p.y = py + dx * s + dy * c + y; p.rot += rot; }
  return places;
}
/** 옆모습은 왼쪽을 보게 그린다. 오른쪽을 볼 때 뒤집는다. 머리 그림은 뒤집지 않아 무늬와 삐죽 머리가 늘 같은 쪽이다 */
export function mirror(f: Frame): Frame {
  for (const p of f.places) {
    p.x = -p.x; p.rot = -p.rot; if (!p.free) p.sx = -p.sx;
    if (p.head) p.head = { ...p.head, yaw: -p.head.yaw, jaw: { ...p.head.jaw, x: -p.head.jaw.x } };
  }
  f.shade[0] = -f.shade[0]; return f;
}
const angle = (a: number, b: number, t: number) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

/** 배치 원점에서 그림 한가운데까지 */
function center(p: Place): [number, number] {
  const a = p.art as Partial<{ x: number; y: number; w: number; h: number }>; if (a.x === undefined || a.y === undefined) return [0, 0];
  const u = (a.x + a.w! / 2) * p.sx, v = (a.y + a.h! / 2) * p.sy, c = Math.cos(p.rot), s = Math.sin(p.rot); return [u * c - v * s, u * s + v * c];
}

/** a에서 b로 w(0~1)만큼. 머리가 먼저 떠나고 몸과 팔다리가 따라간다 */
export function blend(a: Frame, b: Frame, w: number): Frame {
  if (w <= 0) return a; if (w >= 1) return b;
  const wh = smooth(0, 0.86, w), wb = smooth(0.08, 1, w), out: { p: Place; z: number }[] = [], used = new Set<string>();
  const na = a.places.length, nb = b.places.length;
  // 겹쳐 바꾸기: 둘 중 하나는 언제나 불투명해서 뒤가 비쳐 보이지 않는다
  const outA = clamp(2 - wb * 2.4), inB = clamp(wb * 2.4 - 0.2);
  b.places.forEach((q, j) => {
    const i = a.places.findIndex((o) => o.slot === q.slot), z1 = j / nb;
    if (i < 0) { out.push({ p: { ...q, alpha: q.alpha * inB, sx: q.sx * lerp(0.7, 1, wb), sy: q.sy * lerp(0.7, 1, wb) }, z: z1 }); return; }
    used.add(q.slot);
    const o = a.places[i], t = q.head ? wh : wb, z = lerp(i / na, z1, t), x = lerp(o.x, q.x, t), y = lerp(o.y, q.y, t);
    if (q.head && o.head) {
      const h = q.head, g = o.head, far = w > 0.5;
      out.push({ z, p: { ...q, x, y, rot: angle(o.rot, q.rot, t), sx: lerp(o.sx, q.sx, t), sy: lerp(o.sy, q.sy, t), head: { yaw: lerp(g.yaw, h.yaw, t), pitch: lerp(g.pitch, h.pitch, t), sq: lerp(g.sq, h.sq, t), back: far ? h.back : g.back, bite: far ? h.bite : g.bite, jaw: { x: lerp(g.jaw.x, h.jaw.x, t), y: lerp(g.jaw.y, h.jaw.y, t), open: lerp(g.jaw.open, h.jaw.open, t) } } } });
    } else if (o.art === q.art && o.sx * q.sx > 0) {
      out.push({ z, p: { ...q, x, y, rot: angle(o.rot, q.rot, t), sx: lerp(o.sx, q.sx, t), sy: lerp(o.sy, q.sy, t), alpha: lerp(o.alpha, q.alpha, t) } });
    } else {
      const [ax, ay] = center(o), [bx, by] = center(q), cx = lerp(o.x + ax, q.x + bx, t), cy = lerp(o.y + ay, q.y + by, t); // 그림이 다르면 그림의 한가운데끼리 이어 준다
      out.push({ z: z - 0.001, p: { ...o, x: cx - ax, y: cy - ay, alpha: o.alpha * outA } }, { z, p: { ...q, x: cx - bx, y: cy - by, alpha: q.alpha * inB } });
    }
  });
  a.places.forEach((o, i) => { if (!used.has(o.slot)) out.push({ p: { ...o, alpha: o.alpha * outA, sx: o.sx * lerp(1, 0.8, wb), sy: o.sy * lerp(1, 0.8, wb) }, z: i / na }); });
  out.sort((m, n) => m.z - n.z);
  return { places: out.map((o) => o.p), shade: [0, 1, 2].map((i) => lerp(a.shade[i], b.shade[i], wb)) as Frame['shade'] };
}
