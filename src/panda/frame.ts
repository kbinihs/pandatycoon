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

interface Box { x: number; y: number; w: number; h: number }
const boxOf = (p: Place): Box | null => { const a = p.art as Partial<Box>; return a.w && a.h && a.x !== undefined && a.y !== undefined ? (a as Box) : null; };
/** 배치 원점에서 그림 한가운데까지 */
function center(p: Place, b: Box | null = boxOf(p)): [number, number] {
  if (!b) return [0, 0]; const u = (b.x + b.w / 2) * p.sx, v = (b.y + b.h / 2) * p.sy, c = Math.cos(p.rot), s = Math.sin(p.rot); return [u * c - v * s, u * s + v * c];
}
/** 그림의 한가운데를 (cx, cy)에 두고 크기를 w×h로 맞춘다 */
function fit(p: Place, cx: number, cy: number, w: number, h: number, rot: number, alpha: number): Place {
  const b = boxOf(p), q = { ...p, rot, alpha }; if (b) { q.sx = (Math.sign(p.sx) * w) / b.w; q.sy = (Math.sign(p.sy) * h) / b.h; } const [dx, dy] = center(q, b); q.x = cx - dx; q.y = cy - dy; return q;
}
/** 자리 이름이 달라도 이어 줄 만한 짝: 내린 팔(arm)과 뻗은 손(hand) */
const kin = (slot: string) => (slot.startsWith('arm') ? 'hand' + slot.slice(3) : slot.startsWith('hand') ? 'arm' + slot.slice(4) : '');
/** 그림이 바뀌는 순간의 앞뒤 폭. 짧아야 겹쳐 보이지 않는다 */
const SWAP = 0.05;

/** a에서 b로 w(0~1)만큼. 머리가 먼저 떠나고 몸과 팔다리가 따라간다.
 *  그림이 다른 부위는 비치게 겹치지 않는다. 앞 그림이 다음 그림의 크기와 자리로 모양을 맞춰 가다가, 꼭 같아진 가운데에서 갈아 끼운다. */
export function blend(a: Frame, b: Frame, w: number): Frame {
  if (w <= 0) return a; if (w >= 1) return b;
  const wh = smooth(0, 0.86, w), wb = smooth(0.06, 1, w), out: { p: Place; z: number }[] = [], used = new Set<Place>();
  const na = a.places.length, nb = b.places.length, hubA = a.places.find((p) => p.slot === 'body'), hubB = b.places.find((p) => p.slot === 'body');
  const find = (slot: string) => a.places.find((o) => o.slot === slot && !used.has(o)), pairs = new Map<Place, Place>();
  for (const q of b.places) { const o = find(q.slot); if (o) { pairs.set(q, o); used.add(o); } }
  for (const q of b.places) if (!pairs.has(q)) { const k = kin(q.slot), o = k ? find(k) : undefined; if (o && !b.places.some((r) => r.slot === k)) { pairs.set(q, o); used.add(o); } }
  /** 몸 가운데. 짝이 없는 부위는 여기로 접혀 들어가거나 여기서 뻗어 나온다 */
  const hub = (t: number): [number, number] => { const m = hubA ? center(hubA) : [0, -60], n = hubB ? center(hubB) : [0, -60]; return [lerp((hubA?.x ?? 0) + m[0], (hubB?.x ?? 0) + n[0], t), lerp((hubA?.y ?? 0) + m[1], (hubB?.y ?? 0) + n[1], t)]; };
  const tuck = (p: Place, k: number, t: number): Place => { const [hx, hy] = hub(t), g = lerp(0.55, 1, k); return { ...p, x: lerp(hx, p.x, g), y: lerp(hy, p.y, g), sx: p.sx * k, sy: p.sy * k }; };
  b.places.forEach((q, j) => {
    const o = pairs.get(q), z1 = j / nb;
    if (!o) { const k = smooth(0.36, 0.92, wb); if (k > 0.02) out.push({ p: tuck(q, k, wb), z: z1 }); return; }
    const t = q.head ? wh : wb, z = lerp(a.places.indexOf(o) / na, z1, t), x = lerp(o.x, q.x, t), y = lerp(o.y, q.y, t), rot = angle(o.rot, q.rot, t);
    if (q.head && o.head) {
      const h = q.head, g = o.head, far = w > 0.5;
      out.push({ z, p: { ...q, x, y, rot, sx: lerp(o.sx, q.sx, t), sy: lerp(o.sy, q.sy, t), head: { yaw: lerp(g.yaw, h.yaw, t), pitch: lerp(g.pitch, h.pitch, t), sq: lerp(g.sq, h.sq, t), back: far ? h.back : g.back, bite: far ? h.bite : g.bite, jaw: { x: lerp(g.jaw.x, h.jaw.x, t), y: lerp(g.jaw.y, h.jaw.y, t), open: lerp(g.jaw.open, h.jaw.open, t) } } } });
    } else if (o.art === q.art && o.sx * q.sx > 0) {
      out.push({ z, p: { ...q, x, y, rot, sx: lerp(o.sx, q.sx, t), sy: lerp(o.sy, q.sy, t), alpha: lerp(o.alpha, q.alpha, t) } });
    } else {
      const [ax, ay] = center(o), [bx, by] = center(q), cx = lerp(o.x + ax, q.x + bx, t), cy = lerp(o.y + ay, q.y + by, t), m = boxOf(o) ?? boxOf(q), n = boxOf(q) ?? m;
      const turn = o.art === q.art ? 1 - 0.42 * Math.sin(Math.PI * t) : 1; // 돌아설 때는 몸이 잠깐 좁아졌다가 반대쪽을 본다
      const W = m && n ? lerp(m.w * Math.abs(o.sx), n.w * Math.abs(q.sx), t) * turn : 0, H = m && n ? lerp(m.h * Math.abs(o.sy), n.h * Math.abs(q.sy), t) : 0, inB = clamp((t - 0.5 + SWAP) / (SWAP * 2));
      if (inB < 1) out.push({ z: z - 0.001, p: fit(o, cx, cy, W, H, rot, o.alpha) }); if (inB > 0) out.push({ z, p: fit(q, cx, cy, W, H, rot, q.alpha * inB) });
    }
  });
  a.places.forEach((o, i) => { if (used.has(o)) return; const k = 1 - smooth(0.05, 0.6, wb); if (k > 0.02) out.push({ p: tuck(o, k, wb), z: i / na }); });
  out.sort((m, n) => m.z - n.z);
  return { places: out.map((o) => o.p), shade: [0, 1, 2].map((i) => lerp(a.shade[i], b.shade[i], wb)) as Frame['shade'] };
}
/** 옆모습을 오른쪽으로 뒤집은 장면에서 왼팔·오른팔 이름을 바꾼다. 앉은 모습과 이어질 때 팔다리가 엇갈리지 않는다 */
export function swapSides(f: Frame): Frame { for (const p of f.places) if (/[LR]$/.test(p.slot)) p.slot = p.slot.slice(0, -1) + (p.slot.endsWith('L') ? 'R' : 'L'); return f; }
/** 넘어가던 도중의 장면을 굳힌다. 갈아 끼우는 중이던 부위는 나중 것 하나만 남긴다 */
export function freeze(f: Frame): Frame {
  const last = new Map<string, Place>(); for (const p of f.places) if (p.alpha > 0.5 || !last.has(p.slot)) last.set(p.slot, p);
  return { shade: [...f.shade], places: f.places.filter((p) => last.get(p.slot) === p).map((p): Place => ({ ...p, alpha: 1, head: p.head && { ...p.head, jaw: { ...p.head.jaw } } })) };
}
