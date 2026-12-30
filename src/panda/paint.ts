// paint.ts — 수채화 "굽기" 엔진.
// 부위 하나 = 윤곽(폴리라인) + 색(albedo) + 톤(붓결/그늘). 픽셀 단위로 물감 농도를 계산해
// 오프스크린 스프라이트로 한 번만 굽고, 매 프레임에는 drawImage 변환만 한다.

export type Pt = [number, number];
export type RGB = [number, number, number];
export type Ctx = CanvasRenderingContext2D;

export function rng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mixc = (a: RGB, b: RGB, t: number) => a.map((v, i) => lerp(v, b[i], t)) as RGB;
export const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// ---------- 타일형 노이즈 ----------
const N = 256;
function tileNoise(seed: number, cells: number, octaves: number) {
  const out = new Float32Array(N * N);
  let amp = 1, tot = 0;
  for (let o = 0; o < octaves; o++) {
    const c = cells << o, r = rng(seed + o * 17), g = new Float32Array(c * c);
    for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = (x / N) * c, fy = (y / N) * c, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const x1 = (ix + 1) % c, y1 = (iy + 1) % c;
      out[y * N + x] += amp * lerp(lerp(g[iy * c + ix], g[iy * c + x1], tx), lerp(g[y1 * c + ix], g[y1 * c + x1], tx), ty);
    }
    tot += amp; amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] = (out[i] / tot) * 1.7;
  return out;
}
const WASH = tileNoise(3, 4, 4);    // 물감이 번진 큰 얼룩
const GRAIN = tileNoise(11, 72, 2); // 종이 결
function samp(T: Float32Array, x: number, y: number) {
  x = ((x % N) + N) % N; y = ((y % N) + N) % N;
  const ix = x | 0, iy = y | 0, fx = x - ix, fy = y - iy, x1 = (ix + 1) & 255, y1 = (iy + 1) & 255;
  return (T[iy * N + ix] * (1 - fx) + T[iy * N + x1] * fx) * (1 - fy) + (T[y1 * N + ix] * (1 - fx) + T[y1 * N + x1] * fx) * fy;
}

// ---------- 윤곽 ----------
export const sym = (half: Pt[]): Pt[] => {            // 오른쪽 절반(위->아래) => 닫힌 좌우대칭
  const l = half.filter((p) => Math.abs(p[0]) > 0.01).map((p): Pt => [-p[0], p[1]]).reverse();
  return half.concat(l);
};
export function spline(pts: Pt[], step = 2.2): Pt[] { // 닫힌 Catmull-Rom => 등간격 폴리라인
  const n = pts.length, raw: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let k = 0; k < 14; k++) {
      const t = k / 14, t2 = t * t, t3 = t2 * t;
      raw.push(([0, 1] as const).map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3)) as Pt);
    }
  }
  return resample(raw, step);
}
export function resample(raw: Pt[], step: number): Pt[] {
  const n = raw.length; let per = 0; const L = [0];
  for (let i = 0; i < n; i++) { const a = raw[i], b = raw[(i + 1) % n]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(per); }
  const m = Math.max(12, Math.round(per / step)), out: Pt[] = []; let j = 0;
  for (let i = 0; i < m; i++) {
    const s = (i / m) * per; while (L[j + 1] < s) j++;
    const a = raw[j], b = raw[(j + 1) % n], t = (s - L[j]) / (L[j + 1] - L[j] || 1);
    out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
  }
  return out;
}
export const ellipse = (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 28): Pt[] => Array.from({ length: n }, (_, i): Pt => {
  const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot);
  return [cx + x * c - y * s, cy + x * s + y * c];
});
// 굵기가 변하는 팔다리: spine = [[x,y,r],...]
export type Knot = [number, number, number];
export function limb(spine: Knot[]): Knot[] {
  const S: Knot[] = [], n = spine.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = spine[Math.max(0, i - 1)], p1 = spine[i], p2 = spine[i + 1], p3 = spine[Math.min(n - 1, i + 2)];
    for (let k = 0; k < 10; k++) {
      const t = k / 10, t2 = t * t, t3 = t2 * t;
      S.push(([0, 1, 2] as const).map((d) => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3)) as Knot);
    }
  }
  S.push([...spine[n - 1]]);
  return S;
}

// 윤곽 바깥으로 털 뭉치를 세운다. 털끝은 중력 방향으로 눕는다.
export interface FurOpts { len?: number; width?: number; seed?: number; amp?: ((x: number, y: number) => number) | null; wob?: number }
export function furry(poly: Pt[], { len = 2.5, width = 13, seed = 1, amp = null, wob = 1 }: FurOpts = {}): Pt[] {
  const r = rng(seed), n = poly.length, out: Pt[] = [];
  let i = 0; const disp = new Float32Array(n), shift = new Float32Array(n), ph = r() * 200;
  const step = Math.hypot(poly[1][0] - poly[0][0], poly[1][1] - poly[0][1]) || 2;
  while (i < n) {
    let w = Math.max(4, Math.round((width * (0.55 + r() * 1.1)) / step)); if (n - i - w < 4) w = n - i;
    const mid = poly[Math.min(n - 1, i + (w >> 1))], a = poly[i], b = poly[Math.min(n - 1, i + w)];
    const k0 = amp ? amp(mid[0], mid[1]) : 1;
    // 털이 서는 곳은 몰려 있고 나머지는 매끈하다 (톱니 방지)
    const gate = 0.22 + 0.95 * smooth(-0.1, 0.55, samp(WASH, mid[0] * 0.8 + ph, mid[1] * 0.8 + ph) + (k0 - 1) * 0.45);
    const down = Math.max(-1, Math.min(1, (b[1] - a[1]) / (w * step) * 1.6)) || 0.2, h = len * (0.4 + r() * 0.9) * k0 * gate;
    for (let k = 0; k < w; k++) {
      let t = (k + 0.5) / w; if (down < 0) t = 1 - t;
      const pk = 0.5 + 0.2 * Math.abs(down), u = t < pk ? t / pk : 1 - (t - pk) / (1 - pk), p = u * u * (2.2 - 1.2 * u);
      disp[i + k] = h * (p - 0.4); shift[i + k] = down * h * p * 0.6;
    }
    i += w;
  }
  for (i = 0; i < n; i++) {
    const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const d = disp[i] + samp(WASH, poly[i][0] * 0.7 + ph, poly[i][1] * 0.7) * wob * 1.3;
    out.push([poly[i][0] + ty * d + tx * shift[i], poly[i][1] - tx * d + ty * shift[i]]);
  }
  return out;
}
// 무늬 경계: 젖은 물감처럼 번지고, 잔털 몇 올이 넘어간다
export function wetFill(g: Ctx, poly: Pt[], color: RGB, { soft = 10, hair = 15, seed = 1, dir = PI2 / 4, density = 0.9 } = {}) {
  const r = rng(seed), px = g.getTransform().a;
  g.save(); g.fillStyle = css(color); g.shadowColor = css(color); g.shadowBlur = soft * px; trace(g, poly); g.fill(); g.shadowBlur = 0;
  g.lineCap = 'round';
  for (const p of poly) if (r() < density) { const a = dir + (r() - 0.5) * 0.9 + p[0] * -0.002, L = hair * (0.4 + r() * 0.8); g.strokeStyle = css(color, 0.03 + r() * 0.09); g.lineWidth = 2 + r() * 3.5; const x = p[0] - Math.cos(a) * 3, y = p[1] - Math.sin(a) * 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + 1, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  g.restore();
}
const PI2 = Math.PI * 2;
export function trace(ctx: Ctx, poly: Pt[]) {
  ctx.beginPath();
  const n = poly.length, m = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s = m(poly[n - 1], poly[0]); ctx.moveTo(s[0], s[1]);
  for (let i = 0; i < n; i++) { const e = m(poly[i], poly[(i + 1) % n]); ctx.quadraticCurveTo(poly[i][0], poly[i][1], e[0], e[1]); }
  ctx.closePath();
}

// ---------- 흐림(그늘 계산용) ----------
function boxBlur(src: Float32Array, w: number, h: number, r: number) {
  let a = src; const b = new Float32Array(w * h); r = Math.max(1, Math.round(r)); const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 3; pass++) {
    const c = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x < w; x++) { if (x + r < w) s += a[o + x + r]; if (x - r - 1 >= 0) s -= a[o + x - r - 1]; if (x >= 0) b[o + x] = s * k; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) c[y * w + x] = s * k; } }
    a = c;
  }
  return a;
}
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const LN = new Float32Array(256); for (let i = 0; i < 256; i++) LN[i] = Math.log(Math.max(i, 3) / 255);

export class Sprite {
  constructor(public c: HTMLCanvasElement, public x: number, public y: number, public w: number, public h: number) {}
  draw(ctx: Ctx) { ctx.drawImage(this.c, this.x, this.y, this.w, this.h); }
}
export const stats = { sprites: 0, px: 0, ms: 0 };

export interface BakeOpts {
  shapes: Pt[][]; base: RGB; paint?: ((g: Ctx) => void) | null; tone?: ((g: Ctx) => void) | null; res?: number; vol?: number; wash?: number; rim?: number;
  feather?: number; line?: number; edge?: number; lineSkip?: ((x: number, y: number) => boolean) | null; lineColor?: RGB; strokes?: number; strokeLen?: number;
  flow?: ((x: number, y: number) => number) | null; seed?: number; shadowTint?: RGB; rimTint?: RGB; light?: Pt;
}
/** 부위 굽기
 * shapes: 폴리라인 배열(합집합) / base: [r,g,b] / paint(ctx): 무늬 / tone(ctx): 128회색 기준 명암
 * vol: 덩어리감, wash: 얼룩, rim: 가장자리 물감 고임, feather: 가장자리 번짐(단위), line: 연필선 농도 */
export function bake({ shapes, base, paint, tone, res = 1.5, vol = 1, wash = 1, rim = 1, feather = 0, line = 0, edge = 2.6, lineSkip = null, lineColor = [112, 88, 80],
  strokes = 1, strokeLen = 11, flow = null, seed = 1, shadowTint = [0.80, 0.735, 0.765], rimTint = [0.84, 0.75, 0.70], light = [-0.42, -0.9] }: BakeOpts): Sprite {
  const t0 = performance.now();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const s of shapes) for (const p of s) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const pad = 4; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
  const W = Math.ceil((x1 - x0) * res), H = Math.ceil((y1 - y0) * res), n = W * H;
  const layer = (bg?: string): [HTMLCanvasElement, Ctx] => { const c = mk(W, H), g = c.getContext('2d', { willReadFrequently: true })!; if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); } g.setTransform(res, 0, 0, res, -x0 * res, -y0 * res); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
  const [mc, mg] = layer(); mg.fillStyle = '#fff'; for (const s of shapes) { trace(mg, s); mg.fill(); }
  const [ac, ag] = layer(css(base)); paint && paint(ag);
  const [tc, tg] = layer('rgb(128,128,128)'); tone && tone(tg);
  // 붓결: 흐름을 따라 짧은 획
  if (strokes > 0) {
    const r = rng(seed + 99), cnt = Math.round(((x1 - x0) * (y1 - y0) / 95) * strokes), cx = (x0 + x1) / 2;
    for (let i = 0; i < cnt; i++) {
      const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), L = strokeLen * (0.5 + r());
      let a = flow ? flow(x, y) : Math.atan2(1, ((x - cx) / (x1 - x0)) * 2.2); a += (r() - 0.5) * 0.5;
      const dx = Math.cos(a) * L, dy = Math.sin(a) * L, bend = (r() - 0.5) * L * 0.35, up = r() < 0.5;
      tg.strokeStyle = up ? `rgba(255,255,255,${0.06 + r() * 0.12})` : `rgba(0,0,0,${0.04 + r() * 0.08})`; tg.lineWidth = 1 + r() * 2.4;
      tg.beginPath(); tg.moveTo(x, y); tg.quadraticCurveTo(x + dx / 2 - dy / L * bend, y + dy / 2 + dx / L * bend, x + dx, y + dy); tg.stroke();
    }
  }
  const M = mg.getImageData(0, 0, W, H), A = ag.getImageData(0, 0, W, H).data, T = tg.getImageData(0, 0, W, H).data, D = M.data; ac.width = ac.height = tc.width = tc.height = 0; // iOS 캔버스 메모리를 바로 돌려준다
  // 1/q 해상도 높이장
  const q = Math.max(2, Math.round(2.2 * res)), iw = Math.ceil(W / q) + 1, ih = Math.ceil(H / q) + 1, qp = Math.ceil(Math.min(iw, ih) * 0.42) + 2, qw = iw + qp * 2, qh = ih + qp * 2, Q = new Float32Array(qw * qh);
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) { const X = Math.min(W - 1, x * q), Y = Math.min(H - 1, y * q); Q[(y + qp) * qw + x + qp] = D[(Y * W + X) * 4 + 3] / 255; }
  const size = Math.min(iw, ih), b1 = boxBlur(Q, qw, qh, size * 0.05), b2 = boxBlur(Q, qw, qh, size * 0.15), S = new Float32Array(qw * qh);
  for (let y = 1; y < qh - 1; y++) for (let x = 1; x < qw - 1; x++) {
    const i = y * qw + x, gx = (b1[i + 1] - b1[i - 1]) * 0.3 * size * 0.05 + (b2[i + 1] - b2[i - 1]) * size * 0.2, gy = (b1[i + qw] - b1[i - qw]) * 0.3 * size * 0.05 + (b2[i + qw] - b2[i - qw]) * size * 0.2;
    S[i] = -(gx * light[0] + gy * light[1]) * 1.5; // +밝은 쪽 / -그늘
  }
  // 안쪽으로 향하는 기울기가 빛과 마주보면 밝다(윗면), 등지면 그늘(아랫면)
  const hw = Math.ceil(W / 2), hh = Math.ceil(H / 2), HM = new Float32Array(hw * hh);
  for (let y = 0; y < hh; y++) for (let x = 0; x < hw; x++) HM[y * hw + x] = D[(Math.min(H - 1, y * 2) * W + Math.min(W - 1, x * 2)) * 4 + 3] / 255;
  const RB = boxBlur(HM, hw, hh, (feather || edge) * res / 2);
  const lsr = Math.log(shadowTint[0]), lsg = Math.log(shadowTint[1]), lsb = Math.log(shadowTint[2]), lrr = Math.log(rimTint[0]), lrg = Math.log(rimTint[1]), lrb = Math.log(rimTint[2]);
  const ox = seed * 37.7, oy = seed * 71.3, wk = 1.15 / res, gk = 1.35 / res;
  for (let y = 0; y < H; y++) {
    const qy = y / q + qp, iy = qy | 0, fy = qy - iy;
    for (let x = 0; x < W; x++) {
      const i = y * W + x, p = i * 4, al = D[p + 3]; if (!al) continue;
      const qx = x / q + qp, ix = qx | 0, fx = qx - ix, k = iy * qw + ix;
      const s = (S[k] * (1 - fx) + S[k + 1] * fx) * (1 - fy) + (S[k + qw] * (1 - fx) + S[k + qw + 1] * fx) * fy;
      const rbv = RB[(y >> 1) * hw + (x >> 1)];
      const w = samp(WASH, x * wk + ox, y * wk + oy), g = samp(GRAIN, x * gk + ox, y * gk + oy);
      const t = (T[p] - 128) / 127, e = clamp((1 - rbv) * 2) * rim * (0.75 + 0.6 * w);
      const lit = s > 0 ? s : 0, shd = (s < 0 ? -s : 0) * vol;
      const lum = (A[p] + A[p + 1] + A[p + 2]) / 765, dark = 1 - lum;
      const d0 = Math.min(2.2, 1 + w * 0.30 * wash + g * 0.06 - t * 0.5 - lit * 0.36 * vol + (feather ? 0 : e * 0.28 * dark) + shd * 0.18), lo = 0.34 + 0.24 * dark, d = d0 > lo + 0.25 ? d0 : lo + 0.25 * Math.exp((d0 - lo - 0.25) / 0.25);
      const sk = clamp(shd * (1 + w * 0.35) * (0.55 + 0.45 * lum) * 1.25 + Math.max(0, -t) * 0.9 * lum + g * 0.035 * lum + Math.max(0, w) * 0.06 * lum, 0, 2.5), rk = feather ? 0 : e * 0.75 * lum;
      const hs = samp(WASH, y * wk * 0.8 + oy, x * wk * 0.8 + ox) * (0.025 + 0.085 * dark) * wash;
      D[p] = 255 * Math.exp(d * LN[A[p]] + sk * lsr + rk * lrr + hs);
      D[p + 1] = 255 * Math.exp(d * LN[A[p + 1]] + sk * lsg + rk * lrg);
      D[p + 2] = 255 * Math.exp(d * LN[A[p + 2]] + sk * lsb + rk * lrb - hs);
      D[p + 3] = feather ? al * smooth(0.45, 0.98, rbv) : al * smooth(0.30, 0.66, rbv);
    }
  }
  mg.setTransform(1, 0, 0, 1, 0, 0); mg.putImageData(M, 0, 0); mg.setTransform(res, 0, 0, res, -x0 * res, -y0 * res);
  if (line > 0) pencil(mg, shapes[0], { a: line, color: lineColor, seed, skip: lineSkip });
  stats.sprites++; stats.px += n; stats.ms += performance.now() - t0;
  // willReadFrequently 캔버스는 GPU에 오르지 않는다. 완성본은 보통 캔버스로 옮겨 매 프레임 그리기를 빠르게 한다.
  const done = mk(W, H); done.getContext('2d')!.drawImage(mc, 0, 0); mc.width = mc.height = 0;
  return new Sprite(done, x0, y0, W / res, H / res);
}
// 끊기고 굵기가 변하는 색연필 선
export function pencil(g: Ctx, poly: Pt[], { a = 0.4, color = [112, 88, 80], seed = 1, w = 1.5, skip = null }: { a?: number; color?: RGB; seed?: number; w?: number; skip?: ((x: number, y: number) => boolean) | null } = {}) {
  g.lineCap = 'butt'; g.lineJoin = 'round'; const n = poly.length, m = 5;
  for (let i = 0; i < n; i += m) {
    if (skip && skip(poly[i][0], poly[i][1])) continue;
    const v = samp(WASH, i * 1.7 + seed * 31, seed * 13), u = samp(GRAIN, i * 0.9 + seed * 5, 7);
    const al = a * clamp(0.62 + v * 0.75 + u * 0.25); if (al < 0.03) continue;
    g.strokeStyle = css(color, al); g.lineWidth = w * (0.75 + v * 0.45); g.beginPath(); for (let k = 0; k <= Math.min(m, n - i); k++) { const p = poly[(i + k) % n]; k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
  }
}
// 톤/무늬용 부드러운 얼룩
export function puff(g: Ctx, x: number, y: number, rx: number, ry: number, color: RGB, a: number, rot = 0, hard = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry);
  const gr = g.createRadialGradient(0, 0, hard, 0, 0, 1); for (let i = 0; i <= 8; i++) { const u = i / 8, k = (1 - u * u); gr.addColorStop(u, css(color, a * k * k)); }
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
}
export const wash = (x: number, y: number) => samp(WASH, x, y);
export const grain = (x: number, y: number) => samp(GRAIN, x, y);
