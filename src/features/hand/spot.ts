// spot.ts — "쓰다듬기 / 안아 주기" 버튼을 둘 자리. 고른 판다의 아래·옆·위 가운데 다른 판다의 얼굴과 화면의 다른 버튼을 가장 덜 가리는 곳. 그림을 모르는 순수한 규칙.
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Face { x: number; y: number; r: number; /** 고른 판다 자신 */ mine?: boolean }
/** 고른 판다: 몸 가운데 x, 몸의 반너비, 머리 꼭대기와 발 높이(화면 px) */
export interface Body { x: number; half: number; top: number; foot: number }
const hits = (b: Box, c: Box) => Math.min(b.x1, c.x1) - Math.max(b.x0, c.x0) > 0 && Math.min(b.y1, c.y1) - Math.max(b.y0, c.y0) > 0;
/** 얼굴이 네모에 얼마나 파묻혔는지 0~1 */
const buried = (f: Face, b: Box) => { const dx = Math.max(b.x0 - f.x, 0, f.x - b.x1), dy = Math.max(b.y0 - f.y, 0, f.y - b.y1); return Math.max(0, 1 - Math.hypot(dx, dy) / f.r); };
/** area: 버튼이 머물 수 있는 곳. 돌려주는 자리는 버튼 한 쌍의 가운데 아래 */
export function pairSpot(area: Box, size: { w: number; h: number }, me: Body, faces: Face[], taken: Box[]): { x: number; y: number } {
  const { w, h } = size, under = me.foot + 14 + h, mid = (me.top + me.foot) / 2 + h / 2, over = me.top - 44; // 위쪽은 쓰다듬는 손이 드나들 틈을 둔다
  const tries: [x: number, y: number, far: number][] = [[me.x, under, 0], [me.x - w * 0.4, under, 6], [me.x + w * 0.4, under, 6], [me.x, under + h * 0.8, 8], ...[0, 70, 130].flatMap((d): [number, number, number][] => [[me.x - me.half - w / 2 - 10 - d, mid, 12 + d * 0.15], [me.x + me.half + w / 2 + 10 + d, mid, 12 + d * 0.15]]), [me.x, over, 16], [me.x - w * 0.4, over, 20], [me.x + w * 0.4, over, 20]];
  let best = { x: me.x, y: under }, low = Infinity;
  for (const [tx, ty, far] of tries) {
    const x = Math.max(area.x0 + w / 2, Math.min(area.x1 - w / 2, tx)), y = Math.max(area.y0 + h, Math.min(area.y1, ty)), b = { x0: x - w / 2, x1: x + w / 2, y0: y - h, y1: y };
    const cost = far + Math.hypot(x - tx, y - ty) * 0.05 + faces.reduce((s, f) => s + buried(f, b) * (f.mine ? 170 : 100), 0) + taken.filter((t) => hits(t, b)).length * 300; if (cost < low - 0.01) { low = cost; best = { x, y }; }
  } return best;
}
