// parts.ts — 판다 부위를 한 번씩 굽는 곳. 구운 그림(Sprite)은 이름으로 보관하고, 매 프레임에는 변형해서 그리기만 한다.
import { bake, ellipse, furry, limb, puff, resample, spline, sym, wetFill, clamp, lerp, mixc, css, type Ctx, type Knot, type Pt } from './paint';
import { measure, palette, type Measure, type Palette } from './measure';
import type { DNA } from './dna';

const { sin, cos, PI, abs, max, min } = Math;
export interface Drawable { draw(ctx: Ctx): void }
const EMPTY: Drawable = { draw() {} };
export type SideKind = 'roll' | 'loaf' | 'walk';
export interface LimbOpts { paw?: boolean; light?: number; /** 마디가 겹쳐도 이음매가 안 보이게 명암을 줄인다 */ joint?: boolean }

export class Parts {
  /** 나눠 굽기: 남은 시간(ms). null이면 필요할 때 바로 굽는다. */
  static budget: number | null = null;
  static miss = 0;
  private made = new Map<string, Drawable>();
  readonly m: Measure; readonly C: Palette;
  constructor(readonly dna: DNA, readonly age: number, readonly res: number) { this.m = measure(dna, age); this.C = palette(dna, age); }

  /** 이름으로 찾고, 없으면 굽는다. 새 포즈가 자기만의 부위를 쓸 때도 이 함수를 쓴다. */
  get(name: string, make: () => Drawable): Drawable {
    const c = this.made.get(name); if (c) return c;
    if (Parts.budget !== null) {
      if (Parts.budget <= 0) { Parts.miss++; return EMPTY; }
      const t = performance.now(), s = make(); this.made.set(name, s); Parts.budget -= performance.now() - t; return s;
    }
    const s = make(); this.made.set(name, s); return s;
  }
  get count() { return this.made.size; }
  get bytes() { let n = 0; for (const s of this.made.values()) { const c = (s as { c?: HTMLCanvasElement }).c; if (c) n += c.width * c.height * 4; } return n; }
  /** iOS는 캔버스 메모리를 늦게 돌려주므로 크기를 0으로 줄여 바로 놓아준다 */
  dispose() { for (const s of this.made.values()) { const c = (s as { c?: HTMLCanvasElement }).c; if (c) c.width = c.height = 0; } this.made.clear(); }

  fur(poly: Pt[], len: number, amp: ((x: number, y: number) => number) | null = null, seed = 1) { return furry(poly, { len: len * this.dna.fluff, width: 13, seed: this.dna.seed * 13 + seed, amp }); }

  // ----- 머리 -----
  private headShape() {
    const p = this.m, d = this.dna, yg = clamp(2 - this.age), w = 100 * (1 + 0.075 * d.faceWide + 0.045 * yg), c = min(1, d.cheek + 0.3 * yg), hb = p.headH * (1 - 0.05 * d.faceWide), ht = p.crown * (1 - 0.05 * d.faceWide);
    const low = 34 + 8 * clamp(2 - this.age);
    return spline(sym([[0, -ht], [w * 0.44, -ht * 0.925], [w * 0.81, -ht * 0.56], [w * 0.975, -2], [w * (0.985 + 0.06 * c), low], [w * (0.785 + 0.05 * c), low + 31], [w * 0.45, hb * 0.98], [0, hb]]));
  }
  head() {
    return this.get('head', () => {
      const p = this.m, d = this.dna, C = this.C, base = this.headShape(), shapes = [this.fur(base, 3.2, (x, y) => (y > 14 && abs(x) > 60 ? 1.25 + d.cheek * 0.8 : 0.8), 1)];
      if (d.tuft > 0.15) { // 정수리 머리털: 길이가 다른 세 가닥이 한쪽으로 휜다
        const T = d.tuft, y0 = -p.crown + 12;
        for (const [x, h, l, w] of [[-9, 0.72, -13, 8], [9, 0.62, 21, 8], [0, 1, 10, 10]]) { const H = 14 + 34 * T * h, L = l * (0.5 + 0.6 * T); shapes.push(spline([[x - w, y0], [x - w * 0.75 + L * 0.1, y0 - H * 0.5], [x + L * 0.62 - 2, y0 - H * 0.88], [x + L * 1.15, y0 - H], [x + L * 0.75 + w * 0.3, y0 - H * 0.72], [x + w * 0.85 + L * 0.2, y0 - H * 0.38], [x + w, y0], [x, y0 + 6]], 2)); }
      }
      const crown = d.tuft > 0.15;
      return bake({ shapes, base: C.white, res: this.res, vol: 0.75, line: 0.42, lineSkip: crown ? (x, y) => y < 0 && abs(x) < 17 : null, seed: d.seed, strokes: 0.8, flow: (x, y) => Math.atan2(y + 20 + 40, x),
        paint: (g) => { puff(g, 0, p.noseY + 5, 70, 44, [255, 250, 243], 0.8); if (d.tint > 0.4) { puff(g, 0, -p.crown, 90, 46, [214, 172, 132], 0.34 * d.tint); puff(g, 0, 96, 120, 60, [214, 172, 132], 0.25 * d.tint); } },
        tone: (g) => { g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1.7; for (const t of shapes.slice(1)) for (let i = 1; i < t.length; i++) if (t[i][1] < -p.crown - 1 && t[i - 1][1] < -p.crown - 1) { g.beginPath(); g.moveTo(t[i - 1][0], t[i - 1][1]); g.lineTo(t[i][0], t[i][1]); g.stroke(); } puff(g, 0, 16, 26, 50, [0, 0, 0], 0.05); puff(g, 0, -38, 60, 30, [255, 255, 255], 0.3); } });
    });
  }
  ear(s: number) {
    return this.get('ear' + s, () => {
      const R = this.m.earR, C = this.C, sh = spline(([[-R * 0.95, R * 0.35], [-R * 0.92, -R * 0.35], [-R * 0.42, -R * 0.93], [R * 0.32, -R * 0.96], [R * 0.9, -R * 0.42], [R * 0.95, R * 0.3], [R * 0.5, R * 0.9], [-R * 0.5, R * 0.9]] as Pt[]).map(([x, y]): Pt => [x * s, y]));
      return bake({ shapes: [this.fur(sh, 3, null, 5 + s)], base: C.ink, res: this.res, vol: 0.9, seed: this.dna.seed + s, paint: (g) => puff(g, 1 * s, R * 0.18, R * 0.62, R * 0.66, mixc(C.ink, [176, 136, 128], 0.55), 0.75) });
    });
  }
  earBack(s: number) { return this.get('earb' + s, () => { const R = this.m.earR; return bake({ shapes: [this.fur(spline(ellipse(0, 0, R * 0.96, R * 0.96)), 3, null, 7 + s)], base: this.C.ink, res: this.res, vol: 0.9, seed: this.dna.seed + 4 + s }); }); }
  /** 눈무늬의 반너비, 위아래 길이, 기울기 */
  get patchSize() { const p = this.m, d = this.dna, k = d.patchSize, sh = d.patchShape, young = clamp(2 - this.age); return { rx: p.patchW * k * (1.06 - 0.12 * sh), up: p.patchL * k * 0.66, dn: p.patchL * k * (0.72 + 0.52 * sh * (1 - 0.35 * young)), rot: d.patchTilt * PI / 180 }; }
  /** 눈무늬. 한쪽만 굽고 반대쪽은 거울상 → 좌우 농도가 항상 같다 */
  patch() {
    return this.get('patch', () => {
      const sh = this.dna.patchShape, C = this.C, f = this.patchSize;
      const tip = lerp(0.86, 0.66, sh), pts: Pt[] = [[0, -f.up], [f.rx * 0.74, -f.up * 0.66], [f.rx, 0], [f.rx * (0.98 - 0.12 * sh), f.dn * 0.55], [f.rx * tip * 0.62, f.dn * 0.93], [0, f.dn], [-f.rx * tip * 0.72, f.dn * 0.86], [-f.rx * 0.95, f.dn * 0.42], [-f.rx * 0.98, -f.up * 0.1], [-f.rx * 0.7, -f.up * 0.72]];
      const c = cos(-f.rot), n = sin(-f.rot), poly = spline(pts.map(([x, y]): Pt => [x * c - y * n, x * n + y * c]));
      return bake({ shapes: [this.fur(poly.map((q): Pt => [q[0] * 1.07, q[1] * 1.06]), 3, null, 10)], base: C.ink, res: this.res, vol: 0.2, wash: 0.7, feather: 3, seed: this.dna.seed + 6, strokeLen: 7, tone: (g) => puff(g, 0, 2, f.rx * 0.9, f.up, [255, 255, 255], 0.16) });
    });
  }
  muzzle() {
    return this.get('muzzle', () => {
      const p = this.m, m = this.dna.muzzle, w = p.muzW * (0.92 + 0.16 * m), h = p.muzH * (0.9 + 0.3 * m);
      return bake({ shapes: [spline(ellipse(0, 0, w * 1.2, h * 1.25))], base: mixc(this.C.white, [255, 252, 247], 0.4), res: this.res, vol: 0.5 + 0.8 * m, feather: 13, seed: this.dna.seed + 8, strokes: 0.4, strokeLen: 6, tone: (g) => { puff(g, 0, h * 1.05, w * 0.9, h * 0.34, [0, 0, 0], 0.2 + 0.2 * m); } });
    });
  }
  nose() {
    return this.get('nose', () => {
      const w = this.m.noseW, sh = spline(sym([[0, -w * 0.52], [w * 0.62, -w * 0.56], [w * 1.02, -w * 0.16], [w * 0.62, w * 0.42], [0, w * 0.72]]), 1.2);
      return bake({ shapes: [furry(sh, { len: 0.5, seed: 3, wob: 0.5 })], base: mixc(this.C.ink, [52, 40, 42], 0.62), res: this.res * 1.5, vol: 0.5, strokes: 0, seed: this.dna.seed + 2, paint: (g) => { puff(g, -w * 0.28, -w * 0.26, w * 0.46, w * 0.2, [240, 222, 218], 0.85, -0.15); } });
    });
  }

  // ----- 몸 -----
  private bodyShape() {
    const p = this.m, w = p.bodyW, h = p.bodyH, sh = p.shX;
    return spline(sym([[0, -h], [sh * 0.62, -h * 0.965], [sh * 1.02, -h * 0.79], [w * 0.95, -h * 0.5], [w * 1.0, -h * 0.26], [w * 0.80, -h * 0.045], [w * 0.36, 2], [0, 3]]));
  }
  body() {
    return this.get('body', () => {
      const p = this.m, C = this.C, d = this.dna, base = this.bodyShape();
      const Y = p.yokeY, w = p.bodyW * 1.2, yoke = this.fur(spline([[-w, -p.bodyH - 20], [w, -p.bodyH - 20], [w, Y + 34], [p.bodyW * 0.72, Y + 14], [p.bodyW * 0.36, Y + 3], [0, Y], [-p.bodyW * 0.36, Y + 3], [-p.bodyW * 0.72, Y + 14], [-w, Y + 34]]), 3, null, 21);
      return bake({ shapes: [this.fur(base, 3)], base: C.white, res: this.res, vol: 1, line: 0.4, seed: d.seed + 30, flow: (x) => Math.atan2(1.4, x / p.bodyW * 0.8),
        paint: (g) => { if (d.tint > 0.4) puff(g, 0, -10, p.bodyW, 60, [214, 172, 132], 0.35 * d.tint); wetFill(g, yoke, C.ink, { seed: d.seed }); },
        tone: (g) => { puff(g, 0, p.headY + p.headH + 6, 92, 40, [0, 0, 0], 0.55); puff(g, -p.bodyW * 0.18, -p.bodyH * 0.34, p.bodyW * 0.62, p.bodyH * 0.24, [255, 255, 255], 0.45); puff(g, 0, 10, p.bodyW * 1.3, p.bodyH * 0.35, [0, 0, 0], 0.3); } });
    });
  }
  bodyBack() {
    return this.get('bodyback', () => {
      const p = this.m, d = this.dna, C = this.C, w = p.bodyW, q = (d.back + 1) / 2, ea = lerp(1.05, 2.8, q), eb = lerp(1, 0.52, q), wd = lerp(0.92, 0.66, q), D = p.bodyH * lerp(0.40, 0.36, q) * lerp(0.84, 1, clamp((this.age - 1) / 2)), Y = p.yokeY - p.bodyH * 0.05;
      const pts: Pt[] = [[-w * 1.2, -p.bodyH - 30], [w * 1.2, -p.bodyH - 30], [w * 1.2, Y]]; // V: 뾰족한 역삼각 / U: 둥근 턱받이
      for (let i = 16; i >= -16; i--) { const u = i / 16; pts.push([u * w * wd, Y + D * Math.pow(max(0, 1 - Math.pow(abs(u), ea)), eb)]); } pts.push([-w * 1.2, Y]);
      return bake({ shapes: [this.fur(this.bodyShape(), 3)], base: C.white, res: this.res, vol: 1, line: 0.4, seed: d.seed + 33, paint: (g) => { if (d.tint > 0.4) puff(g, 0, 0, w, 70, [214, 172, 132], 0.35 * d.tint); wetFill(g, resample(pts, 3), C.ink, { seed: d.seed + 2 }); }, tone: (g) => { puff(g, 0, p.headY + p.headH + 4, 92, 34, [0, 0, 0], 0.45); puff(g, 0, 10, w * 1.3, p.bodyH * 0.35, [0, 0, 0], 0.25); } });
    });
  }
  /** 옆모습 몸통: 어깨 띠가 등을 넘어간다. roll 누움 / loaf 엎드림 / walk 네 발 */
  side(kind: SideKind) {
    return this.get('side' + kind, () => {
      const p = this.m, C = this.C, d = this.dna, L = p.bodyH * 0.57, T = p.bodyW * (kind === 'loaf' ? 0.62 : 0.66);
      const shape: Record<SideKind, Pt[]> = { roll: [[-1, -0.8], [-0.72, -1.6], [-0.05, -2.02], [0.6, -1.92], [1, -1.15], [0.86, -0.28], [0.1, 0], [-0.75, -0.06]],
        loaf: [[-1, -0.55], [-0.66, -1.35], [-0.02, -1.68], [0.6, -1.66], [1.04, -0.98], [1.04, -0.2], [0.5, 0], [-0.85, 0]],
        walk: [[-1.02, -1.05], [-0.72, -1.9], [-0.05, -1.86], [0.55, -2.0], [1.02, -1.3], [0.98, -0.5], [0.4, -0.02], [-0.45, 0.04], [-0.95, -0.4]] };
      const pts = shape[kind].map(([x, y]): Pt => [x * L, y * T]);
      const e = { roll: [-0.02, -0.2], loaf: [0.12, -0.1], walk: [0.0, -0.3] }[kind], k = d.back * 0.05;
      const yoke = spline([[-L * 1.4, -T * 2.4], [(e[0] - k) * L, -T * 2.4], [(e[0] + 0.06) * L, -T * 1.5], [(e[0] + 0.02) * L, -T * 0.9], [e[1] * L, -T * 0.3], [(e[1] - 0.05) * L, T * 0.3], [-L * 1.4, T * 0.3]]);
      return bake({ shapes: [this.fur(spline(pts), 3)], base: C.white, res: this.res, vol: 1, line: 0.4, seed: d.seed + 31, flow: () => (kind === 'roll' ? -0.4 : 0.5),
        paint: (g) => { if (d.tint > 0.4) puff(g, L * 0.5, 0, L, T * 0.8, [214, 172, 132], 0.35 * d.tint); wetFill(g, yoke, C.ink, { seed: d.seed + 1, dir: 0.3 }); },
        tone: (g) => { puff(g, L * 0.25, -T * 1.35, L * 0.6, T * 0.5, [255, 255, 255], 0.4); puff(g, 0, T * 0.1, L * 1.3, T * 0.7, [0, 0, 0], 0.3); if (kind !== 'roll') puff(g, -L * 0.75, -T * 0.9, L * 0.7, T * 0.9, [0, 0, 0], 0.4); } });
    });
  }
  /** 굵기가 변하는 검은 팔다리. spine = [x, y, 반지름][] */
  limb(name: string, spine: Knot[] | (() => Knot[]), seed: number, { paw = false, light = 1, joint = false }: LimbOpts = {}) {
    return this.get(name, () => {
      const S = limb(typeof spine === 'function' ? spine() : spine), hull = tube(S), end = S[S.length - 1], e2 = S[S.length - 6], a = Math.atan2(end[1] - e2[1], end[0] - e2[0]);
      const shapes = [this.fur(resample(hull, 2.2), 3, null, seed), ...S.filter((_, i) => i % 3 === 0 || i === S.length - 1).map((q) => ellipse(q[0], q[1], q[2] * 0.98, q[2] * 0.98))];
      return bake({ shapes, base: this.C.ink, res: this.res, vol: joint ? 0.3 : 0.85 * light, rim: joint ? 0.1 : 1, seed: this.dna.seed + seed, flow: () => a, tone: (g) => {
        if (paw) for (const o of [-0.42, 0, 0.42]) { const r = end[2]; g.strokeStyle = 'rgba(0,0,0,0.42)'; g.lineWidth = r * 0.085; g.lineCap = 'round'; g.beginPath(); const b = a + o * 1.15; g.moveTo(end[0] + cos(b) * r * 0.62, end[1] + sin(b) * r * 0.62); g.lineTo(end[0] + cos(b) * r * 1.0, end[1] + sin(b) * r * 1.0); g.stroke(); } } });
    });
  }
  /** 두 마디 팔의 길이. 위팔 U, 아래팔 F */
  get armU() { return 53 * this.m.armS; }
  get armF() { return 54 * this.m.armS; }
  /** 편히 내린 팔은 한 덩어리 그림이 제일 부드럽다 */
  restArm() { const k = this.m.armS, R = this.m.armR; return this.limb('arest', [[-6 * k, -4, R], [17 * k, 30 * k, R * 1.05], [6 * k, 62 * k, R], [-26 * k, 76 * k, R * 0.98]], 41, { paw: true }); }
  /** 손을 입가로 올린 팔(먹기, 입 가리기). 끝점은 grip */
  get grip(): [number, number] { const p = this.m; return [11 + 45 * (0.62 + 0.42 * p.armS) - p.shX, p.headY + p.noseY + p.mouthY + 2 - p.shY]; }
  holdArm() { const k = this.m.armS, R = this.m.armR, [gx, gy] = this.grip; return this.limb('hold', [[2 * k, 34 * k, R * 1.02], [17 * k, 10 * k, R * 1.03], [17 * k * 0.45 + gx * 0.55, 6 * k * 0.38 + gy * 0.62, R * 0.95], [gx, gy, R * 0.94]], 41, { paw: true }); }
  upperArm() { const R = this.m.armR, U = this.armU; return this.limb('uarm', [[0, 0, R], [0, U * 0.55, R * 1.05], [0, U, R * 1.04]], 41, { joint: true }); }
  foreArm() { const R = this.m.armR, F = this.armF; return this.limb('farm', [[0, 0, R * 1.04], [0, F * 0.5, R * 1.02], [0, F, R * 0.98]], 42, { paw: true, joint: true }); }
  /** 뒷발바닥: 발가락 5개 + 가로로 긴 패드 */
  sole(s: number) {
    return this.get('sole' + s, () => {
      const R = this.m.footR, C = this.C, sh = spline([[0, -R * 1.12], [R * 0.66, -R * 0.98], [R * 0.98, -R * 0.32], [R * 0.88, R * 0.5], [R * 0.42, R * 0.98], [-R * 0.42, R * 0.98], [-R * 0.88, R * 0.5], [-R * 0.98, -R * 0.32], [-R * 0.66, -R * 0.98]]);
      return bake({ shapes: [this.fur(sh, 3, null, 60 + s)], base: C.ink, res: this.res, vol: 0.9, seed: this.dna.seed + 60 + s, flow: (x, y) => Math.atan2(y, x), paint: (g) => {
        const pad = (x: number, y: number, rx: number, ry: number, rot = 0) => { g.fillStyle = css(C.pad); fillPoly(g, furry(spline(ellipse(x, y, rx, ry, rot), 1.6), { len: 0.8, width: 5, seed: 4, wob: 0.7 })); puff(g, x - rx * 0.2, y - ry * 0.35, rx * 0.6, ry * 0.5, [255, 225, 215], 0.6, rot); };
        pad(0, R * 0.14, R * 0.58, R * 0.33); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.47; pad(sin(a) * R * 0.70, -cos(a) * R * 0.70 + R * 0.06, R * 0.145, R * 0.185, a); }
      } });
    });
  }
  leg(s: number) { const p = this.m, R = p.footR; return this.limb('leg' + s, [[s * p.footX * -0.16, -R * 0.16, R * 0.9], [0, -R * 0.1, R * 0.98], [s * p.footX * 0.09, 0, R * 0.96]], 50 + s); }
  tail() { return this.get('tail', () => { const R = 24 * (this.m.bodyH / 200) * this.m.scale ** 0.3; return bake({ shapes: [this.fur(spline([[-R * 0.8, R * 0.3], [-R * 0.5, -R * 0.7], [R * 0.4, -R * 0.75], [R * 1.05, -R * 0.1], [R * 0.75, R * 0.75], [-R * 0.3, R * 0.85]]), 4, null, 70)], base: this.C.white, res: this.res, line: 0.42, seed: this.dna.seed + 70 }); }); }
  /** 손에 쥔 대나무(기본 먹이). 다른 먹이는 panda.held 로 넣는다 */
  bamboo() {
    return this.get('bamboo', () => {
      const st = resample([[-4.5, -46], [4.5, -47], [5, 74], [-5, 74]], 2), leaf = (x: number, y: number, a: number, L: number) => { const c = cos(a), s = sin(a); return spline(([[0, 0], [L * 0.35, -L * 0.13], [L * 0.75, -L * 0.09], [L, 0], [L * 0.7, L * 0.08], [L * 0.3, L * 0.1]] as Pt[]).map(([u, v]): Pt => [x + u * c - v * s, y + u * s + v * c]), 1.5); };
      const shapes = [furry(st, { len: 0.3, seed: 2, wob: 0.8 }), leaf(3, 34, 0.55, 40), leaf(-3, 48, 2.5, 38), leaf(2, 66, 1.25, 44), leaf(0, 70, 2.0, 34)];
      return bake({ shapes, base: [150, 184, 108], res: this.res, vol: 0.5, wash: 1.6, strokes: 0.5, seed: 5, line: 0, paint: (g) => { g.fillStyle = 'rgba(200,214,140,0.8)'; g.fillRect(-5, -47, 10, 120); g.fillStyle = 'rgba(96,132,70,0.75)'; for (const y of [-16, 22, 56]) g.fillRect(-6, y, 12, 2.4); } });
    });
  }
}

export function fillPoly(g: Ctx, poly: Pt[]) { g.beginPath(); poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); }
export function tube(S: Knot[]): Pt[] {
  const L: Pt[] = [], R: Pt[] = [], n = S.length; let a = 0;
  for (let i = 0; i < n; i++) { const A = S[max(0, i - 1)], B = S[min(n - 1, i + 1)]; a = Math.atan2(B[1] - A[1], B[0] - A[0]); const [x, y, r] = S[i]; L.push([x + sin(a) * r, y - cos(a) * r]); R.push([x - sin(a) * r, y + cos(a) * r]); }
  const cap = (q: Knot, a0: number) => Array.from({ length: 9 }, (_, i): Pt => { const b = a0 + ((i + 1) / 10) * PI; return [q[0] + cos(b) * q[2], q[1] + sin(b) * q[2]]; });
  const s0 = Math.atan2(S[1][1] - S[0][1], S[1][0] - S[0][0]);
  return [...L, ...cap(S[n - 1], a - PI / 2), ...R.reverse(), ...cap(S[0], s0 + PI / 2)];
}
export const limbHull = (sp: Knot[]) => resample(tube(limb(sp)), 7);

// ---------- 부드러운 점 ----------
// 매 프레임 그라디언트를 새로 만들지 않도록, 번진 점 하나를 색별로 구워 두고 늘려 쓴다.
const dots = new Map<string, HTMLCanvasElement>();
export function dab(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: [number, number, number], a: number, hard = 0) {
  if (a <= 0.004) return;
  const key = color.join() + hard; let c = dots.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d')!; puff(g, 48, 48, 48, 48, color, 1, 0, hard); dots.set(key, c); }
  const old = ctx.globalAlpha; ctx.globalAlpha = old * min(1, a); ctx.drawImage(c, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = old;
}
export const shadow = (ctx: Ctx, x: number, y: number, rx: number, ry: number, a = 0.3) => dab(ctx, x, y, rx * 1.12, ry * 1.5, [112, 124, 92], a * 1.3, 0.25);
