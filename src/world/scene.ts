// scene.ts — 수채화 마을 마당. 큰 그림은 한 번만 굽고, 화면에 맞춘 결과를 다시 쓴다.
import { bake, css, lerp, puff, rng, spline, ellipse, clamp, type Ctx, type Pt, type RGB, type BakeOpts } from '../panda/paint';
import { box, brush, COLOR as C, leaf, prop } from './art';
import { PAINTED, SLOTS, SPOTS, WORLD } from './layout';

const canvas = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });
class Layer { // 마을 좌표 상자를 덮는 그림 한 장
  c: HTMLCanvasElement; g: Ctx;
  constructor(readonly x: number, readonly y: number, readonly w: number, readonly h: number, readonly res: number) { this.c = canvas(w * res, h * res); this.g = this.c.getContext('2d')!; this.g.scale(res, res); this.g.translate(-x, -y); this.g.lineCap = 'round'; }
  draw(ctx: Ctx) { ctx.drawImage(this.c, this.x, this.y, this.w, this.h); }
}
export interface Light { dusk: number; night: number }
const X0 = PAINTED.x0, X1 = PAINTED.x1, W = X1 - X0;

export class Scene {
  private sky!: { day: Layer; dusk?: Layer; night?: Layer }; private hills!: Layer; private ground!: Layer; private grove!: { draw(ctx: Ctx): void; layers: Layer[] }; private front!: Layer; private clouds: Layer[] = [];
  private roofColor: RGB = C.red; private house = new Map<string, Layer>(); private houseRes = 1.5; private dining!: Layer;
  private stars: [number, number, number, number][] = [];
  ready = false;

  /** 한 조각씩 굽는다. for (const _ of scene.build(res)) 사이마다 화면을 그릴 수 있다. res = 화면 배율 × 화소 배율 */
  *build(res: number): Generator<string> {
    const r = rng(3), gy = WORLD.horizon, B = PAINTED.bottom, soft = clamp(res * 0.4, 0.4, 0.8), air = soft * 0.7, fine = clamp(res, 1, 2);
    const wet = (g: Ctx, pts: Pt[], base: RGB, k: number, o: Partial<BakeOpts> = {}) => bake({ shapes: [spline(pts, 8)], base, res: k, vol: 0, wash: 1.3, rim: 0.7, strokes: 0.04, strokeLen: 30, flow: () => 0.1, rimTint: [0.93, 0.94, 0.88], ...o }).draw(g);
    const skyTop = -120, skyH = gy + 60 - skyTop, full: Pt[] = [[X0 - 20, skyTop - 20], [WORLD.w / 2, skyTop - 24], [X1 + 20, skyTop - 20], [X1 + 20, gy + 80], [WORLD.w / 2, gy + 84], [X0 - 20, gy + 80]];
    const sky = (base: RGB, paint: (q: Ctx) => void) => { const l = new Layer(X0, skyTop, W, skyH, air); wet(l.g, full, base, air, { seed: 1, paint }); return l; };
    const w = WORLD.w, day = sky([226, 238, 236], (q) => { puff(q, w * 0.25, 60, w * 0.55, 330, [196, 225, 234], 0.95); puff(q, w * 0.85, 190, w * 0.45, 300, [255, 228, 204], 0.9); puff(q, w * 0.4, gy, w * 0.6, 150, [255, 246, 222], 0.85); }); yield 'sky';
    this.sky = { day }; for (let i = 0; i < 70; i++) this.stars.push([lerp(X0, X1, r()), lerp(-60, gy - 130, r() ** 1.4), 0.7 + r() * 1.6, r() * 6]);

    // 멀고 가까운 언덕
    this.hills = new Layer(X0, 180, W, gy + 130 - 180, Math.min(fine, 1.25)); const hr = clamp(res * 0.5, 0.7, 0.95);
    wet(this.hills.g, [[X0 - 20, gy + 120], [X0 - 20, gy - 70], [60, gy - 118], [330, gy - 60], [600, gy - 128], [860, gy - 74], [1130, gy - 140], [X1 + 20, gy - 80], [X1 + 20, gy + 120]], [203, 222, 208], hr, { seed: 5 }); yield 'hill1';
    wet(this.hills.g, [[X0 - 20, gy + 130], [X0 - 20, gy - 20], [130, gy - 62], [420, gy - 14], [700, gy - 52], [1000, gy - 88], [X1 + 20, gy - 30], [X1 + 20, gy + 130]], [206, 222, 182], hr, { seed: 2 }); yield 'hill2';

    // 대나무 숲: 왼쪽 뒤가 울창하고 오른쪽 끝에도 조금
    const wood = [[X0, 330 - X0], [1040, X1 - 1040]].map(([x, wide]) => new Layer(x, -120, wide, gy + 100 + 120, Math.min(fine, 1.25))); this.grove = { layers: wood, draw: (q) => { for (const l of wood) l.draw(q); } }; // 숲이 있는 양쪽 끝만
    let g = wood[0].g; const stalk = (x: number, k: number, far: number) => {
      const top = gy - (330 + r() * 210) * k, bend = (r() - 0.5) * 46, col: RGB = [lerp(134, 170, far) + r() * 18, lerp(172, 196, far) + r() * 14, lerp(106, 146, far) + r() * 14]; let y = gy + 26 + (1 - far) * 26, px = x; const seg = (34 + r() * 12) * k, a = lerp(0.9, 0.5, far);
      while (y > top) { const ny = y - seg, nx = x + bend * ((gy - ny) / 500) ** 2; g.strokeStyle = css(col, a); g.lineWidth = 9 * k; g.beginPath(); g.moveTo(px, y - 1.5); g.lineTo(nx, ny + 1.5); g.stroke(); g.strokeStyle = `rgba(255,255,240,${0.22 * a})`; g.lineWidth = 2.4 * k; g.beginPath(); g.moveTo(px - 2 * k, y - 4); g.lineTo(nx - 2 * k, ny + 4); g.stroke();
        if (r() < 0.62) for (let i = 0; i < 4; i++) { const q = (r() < 0.5 ? 0.45 : 2.7) + (r() - 0.5) * 0.9, L = (24 + r() * 20) * k; g.fillStyle = css([128 + r() * 34, 172 + r() * 22, 104 + r() * 16], a * 0.75); g.beginPath(); g.ellipse(nx + Math.cos(q) * L * 0.6, ny + Math.sin(q) * L * 0.6, L * 0.55, 4 * k, q, 0, 7); g.fill(); } y = ny; px = nx; }
    };
    for (let i = 0; i < 11; i++) stalk(lerp(X0, 235, (i + r() * 0.8) / 11), 0.72 + r() * 0.2, 1); g = wood[1].g; for (let i = 0; i < 6; i++) stalk(lerp(1105, X1, (i + r() * 0.8) / 6), 0.72 + r() * 0.2, 1);
    g = wood[0].g; for (let i = 0; i < 6; i++) stalk(lerp(X0, 170, (i + r() * 0.7) / 6), 1 + r() * 0.3, 0); g = wood[1].g; for (let i = 0; i < 3; i++) stalk(lerp(1175, X1, (i + r() * 0.7) / 3), 1 + r() * 0.3, 0); yield 'grove';

    // 풀밭
    const gl = (this.ground = new Layer(X0, gy - 30, W, B - gy + 30, Math.min(fine, 1.6)));
    wet(gl.g, [[X0 - 30, B + 30], [X0 - 30, gy + 8], [170, gy - 14], [560, gy + 8], [900, gy - 12], [X1 + 30, gy + 6], [X1 + 30, B + 30], [w / 2, B + 40]], [198, 216, 162], 0.58, { seed: 3, paint: (q) => {
      puff(q, w / 2, B, w * 0.8, 260, [172, 198, 136], 0.8); puff(q, 640, 690, 330, 100, [222, 226, 178], 0.9); puff(q, 292, 628, 170, 58, [216, 206, 164], 0.75);
      for (const [x, y, a, b] of [[868, 566, 70, 26], [840, 596, 76, 26], [796, 628, 90, 28], [736, 662, 104, 30], [560, 668, 120, 26], [440, 648, 100, 24]] as const) puff(q, x, y, a, b, [226, 210, 168], 0.62); // 집에서 마당으로 난 오솔길
    } }); yield 'ground';
    const q = gl.g; for (const s of SLOTS) { puff(q, s.x, s.y - 4, 84 * s.k, 24 * s.k, [226, 210, 170], 0.85); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; q.save(); q.translate(s.x + Math.cos(a) * 74 * s.k, s.y - 4 + Math.sin(a) * 17 * s.k); q.scale(0.9 + (i % 4) * 0.12, 0.8); brush(q, 'peb' + (i % 3), () => ellipse(0, 0, 5.5 + (i % 3), 4), [222, 214, 200], { line: 0.25 }); q.restore(); } }
    // 언덕 앞 둥근 덤불
    for (const [i, x, y, k] of [[0, 300, 474, 0.9], [1, 362, 480, 1.15], [2, 432, 474, 0.8], [1, 668, 474, 0.85], [0, 722, 482, 1.1], [2, 1064, 486, 1.05], [0, 1122, 494, 0.8]] as const) { puff(q, x, y + 2, 52 * k, 9 * k, [120, 140, 100], 0.4); q.save(); q.translate(x, y); q.scale(k, k); brush(q, 'bush' + i, () => spline(Array.from({ length: 18 }, (_, j): Pt => { const a = (j / 18) * Math.PI * 2, b = 1 + 0.1 * Math.sin(a * 5 + i * 2); return [Math.cos(a) * 44 * b, -20 + Math.sin(a) * (Math.sin(a) > 0 ? 21 : 30) * b]; }), 2), i === 1 ? [168, 200, 140] : i ? [186, 208, 146] : [158, 192, 138], { line: 0.2, vol: 1, strokes: 0.9, strokeLen: 9 }); if (i < 2) for (const [u, v] of [[-20, -30], [4, -40], [22, -24], [-4, -18]]) { q.fillStyle = css(i ? [255, 244, 226] : [246, 196, 182], 0.95); q.beginPath(); q.arc(u, v, 3.4, 0, 7); q.fill(); } q.restore(); }
    this.meadow(q, r, gy + 26, WORLD.bottom + 20, 190, 40); yield 'grass';
    this.front = new Layer(X0, 790, W, 170, Math.min(fine, 1.4)); this.meadow(this.front.g, r, 846, WORLD.bottom + 44, 128, 30, 1.5); yield 'front';

    this.dining = new Layer(SPOTS.dining.x - 120, SPOTS.dining.y - 130, 240, 160, fine); this.paintDining(this.dining.g, fine); yield 'dining';
    this.houseRes = fine; this.houseLayer(); yield 'house';
    for (let i = 0; i < 3; i++) { const cl = new Layer(0, 0, 300, 120, soft), seed = 20 + i, n = 5; wet(cl.g, Array.from({ length: 22 }, (_, j): Pt => { const a = (j / 22) * Math.PI * 2, k = 1 + 0.16 * Math.sin(a * n + i * 2); return [150 + Math.cos(a) * 128 * k, 64 + Math.sin(a) * (Math.sin(a) > 0 ? 26 : 44) * k]; }), [255, 253, 246], soft, { seed, feather: 9, vol: 0.35 }); this.clouds.push(cl); }
    this.ready = true; yield 'done';
    // 해질녘과 밤하늘은 놀기 시작한 뒤에 굽는다
    this.sky.dusk = sky([250, 214, 190], (q) => { puff(q, w * 0.3, 0, w * 0.7, 300, [196, 186, 216], 0.95); puff(q, w * 0.72, gy - 40, w * 0.6, 270, [255, 186, 132], 0.95); puff(q, w * 0.72, gy - 30, w * 0.22, 130, [255, 232, 168], 0.95); }); yield 'dusk';
    this.sky.night = sky([74, 88, 130], (q) => { puff(q, w * 0.5, 0, w * 0.8, 300, [48, 58, 104], 0.95); puff(q, w * 0.4, gy, w * 0.8, 220, [128, 140, 176], 0.85); }); yield 'night';
    this.back = null; yield 'skies';
  }
  private meadow(g: Ctx, r: () => number, y0: number, y1: number, blades: number, flowers: number, size = 1) {
    const ok = (x: number, y: number) => !SLOTS.some((s) => Math.hypot((x - s.x) / 90, (y - s.y) / 30) < 1);
    for (let i = 0; i < blades; i++) { const x = lerp(X0, X1, r()), y = lerp(y0, y1, r()); if (!ok(x, y)) continue; const k = (0.6 + ((y - y0) / (y1 - y0)) * 0.9) * size; for (let j = 0; j < 4; j++) { const a = (j - 1.5) * 0.28 + (r() - 0.5) * 0.2, L = (8 + r() * 9) * k; g.strokeStyle = css([122 + r() * 30, 156 + r() * 24, 94], 0.35 + r() * 0.35); g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(x + j * 1.5, y); g.quadraticCurveTo(x + j * 1.5 + a * L * 0.3, y - L * 0.6, x + j * 1.5 + a * L, y - L); g.stroke(); } }
    for (let i = 0; i < flowers; i++) { const x = lerp(X0, X1, r()), y = lerp(y0 + 10, y1, r()); if (!ok(x, y)) continue; const k = (0.7 + ((y - y0) / (y1 - y0)) * 0.7) * size, col = ([[255, 250, 240], [250, 206, 190], [250, 226, 158]] as RGB[])[(r() * 3) | 0]; for (let j = 0; j < 5; j++) { const a = j * 1.257; g.fillStyle = css(col, 0.95); g.beginPath(); g.ellipse(x + Math.cos(a) * 2.9 * k, y + Math.sin(a) * 2.4 * k, 2.4 * k, 1.8 * k, a, 0, 7); g.fill(); } g.fillStyle = 'rgba(226,172,92,.95)'; g.beginPath(); g.arc(x, y, 1.5 * k, 0, 7); g.fill(); }
  }
  private paintDining(g: Ctx, res: number) { // 나무 그릇에 담긴 대나무와 납작한 돌상
    const { x, y } = SPOTS.dining, k = 1.5; puff(g, x, y + 4, 96, 16, [112, 124, 92], 0.4);
    g.save(); g.translate(x, y); g.scale(k, k);
    brush(g, 'dstone', () => spline([[-54, -8], [-30, -15], [6, -16], [40, -14], [55, -6], [48, 4], [10, 8], [-38, 6]], 2), [214, 206, 192], { vol: 0.9 });
    for (const [i, u, a] of [[0, -22, -0.5], [1, -12, -0.22], [2, -2, 0.05], [3, 8, 0.32], [4, 17, 0.55]] as const) { g.save(); g.translate(u, -16); g.rotate(a); brush(g, 'dbam' + (i % 2), () => box(-3.6, -46 - (i % 2) * 8, 7.2, 50 + (i % 2) * 8, 2.4), C.green, { flow: () => 1.57, paint: (q) => { q.fillStyle = 'rgba(96,132,70,.7)'; for (const v of [-34, -17]) q.fillRect(-5, v, 10, 1.8); } }); brush(g, 'dl1' + (i % 2), () => leaf(0, -44, -0.7 - (i % 2) * 0.5, 22), C.leaf, { line: 0 }); brush(g, 'dl2' + (i % 2), () => leaf(0, -40, 3.6 + (i % 2) * 0.4, 20), [162, 196, 120], { line: 0 }); g.restore(); }
    brush(g, 'dbowl', () => spline([[-36, -20], [0, -17], [36, -20], [32, -6], [20, 2], [0, 4], [-20, 2], [-32, -6]], 1.5), C.wood, { tone: (q) => { q.strokeStyle = 'rgba(0,0,0,.25)'; q.lineWidth = 1.2; q.beginPath(); q.moveTo(-33, -11); q.quadraticCurveTo(0, -6, 33, -11); q.stroke(); } });
    g.restore(); void res;
  }
  // ---------- 집 ----------
  static readonly HOUSE = { x: 900, y: 556, w: 330, h: 330 };
  setRoof(c: RGB) { this.roofColor = c; if (this.ready) this.houseLayer(); }
  private houseLayer(): Layer {
    const key = this.roofColor.join(), old = this.house.get(key); if (old) return old;
    const H = Scene.HOUSE, l = new Layer(H.x - H.w / 2, H.y - H.h + 14, H.w, H.h, this.houseRes), g = l.g, R = this.roofColor; puff(g, H.x, H.y + 1, 160, 20, [112, 124, 92], 0.45);
    g.translate(H.x, H.y); const line = 0.5;
    brush(g, 'h-chim', () => box(62, -262, 30, 60, 5), [214, 186, 158], { line });
    brush(g, 'h-wall', () => box(-112, -152, 224, 156, 14), C.cream, { line, vol: 0.8, res: this.houseRes, tone: (q) => puff(q, 0, -146, 130, 34, [0, 0, 0], 0.35) });
    for (const x of [-108, 96]) brush(g, 'h-post' + x, () => box(x, -150, 13, 154, 4), C.wood, { line, flow: () => 1.57 });
    // 지붕: 두툼한 이엉이 겹겹이
    brush(g, 'h-roof', () => spline([[-150, -138], [-128, -168], [-92, -212], [-46, -252], [0, -268], [46, -252], [92, -212], [128, -168], [150, -138], [122, -126], [62, -134], [0, -130], [-62, -134], [-122, -126]], 3), R, { line, vol: 0.9, strokes: 1.2, strokeLen: 20, flow: (x) => Math.PI / 2 + x * -0.004, tone: (q) => { q.lineWidth = 3; for (let i = 1; i < 5; i++) { const y = -262 + i * 27, w = 34 + i * 25; q.strokeStyle = 'rgba(0,0,0,.2)'; q.beginPath(); for (let j = 0; j <= i * 3 + 2; j++) { const x = lerp(-w, w, j / (i * 3 + 2)); j ? q.quadraticCurveTo(x - w / (i * 3 + 2), y + 15, x, y) : q.moveTo(x, y); } q.stroke(); } } });
    // 문과 창
    brush(g, 'h-frame', () => spline([[-46, 4], [-46, -66], [-28, -98], [0, -108], [28, -98], [46, -66], [46, 4], [0, 6]], 2), C.woodD, { line });
    brush(g, 'h-door', () => spline([[-36, 4], [-36, -62], [-22, -88], [0, -96], [22, -88], [36, -62], [36, 4], [0, 6]], 2), [104, 78, 72], { line: 0, paint: (q) => puff(q, 0, -30, 40, 60, [196, 142, 100], 0.6) });
    for (const x of [-76, 76]) { brush(g, 'h-wf' + x, () => ellipse(x, -72, 22, 22), C.woodD, { line }); brush(g, 'h-win' + x, () => ellipse(x, -72, 16.5, 16.5), C.blue, { line: 0, paint: (q) => puff(q, x - 5, -78, 9, 8, [250, 252, 250], 0.9) }); g.strokeStyle = css(C.woodD); g.lineWidth = 3; g.beginPath(); g.moveTo(x - 17, -72); g.lineTo(x + 17, -72); g.moveTo(x, -89); g.lineTo(x, -55); g.stroke(); }
    // 문 위 발바닥 표지, 화분
    brush(g, 'h-sign', () => ellipse(0, -130, 22, 17), C.cream, { line }); brush(g, 'h-paw', () => ellipse(0, -126, 8, 6), C.pink, { line: 0 }); for (const [i, x, y] of [[0, -9, -134], [1, -3, -138], [2, 4, -138], [3, 10, -134]] as const) brush(g, 'h-toe' + i, () => ellipse(x, y, 2.6, 3.2), C.pink, { line: 0 });
    for (const s of [-1, 1]) { g.save(); g.translate(s * 74, 2); prop(g, 'bowl', -22, -38, 0.42, 0, this.houseRes); for (const [i, a, L] of [[0, -2.2, 26], [1, -1.57, 32], [2, -0.95, 26]] as const) brush(g, 'h-pl' + i, () => leaf(0, -8, a, L), C.leaf, { line: 0 }); for (const [x, y] of [[-14, -30], [0, -40], [14, -28]]) { g.fillStyle = css(C.pink); g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill(); g.fillStyle = css(C.yellow); g.beginPath(); g.arc(x, y, 1.8, 0, 7); g.fill(); } g.restore(); }
    this.house.set(key, l); return l;
  }

  // ---------- 그리기 ----------
  private back: { key: string; c: HTMLCanvasElement } | null = null; private lastKey = '';
  /** 하늘. 화면(카메라)이 그대로면 앞서 그린 것을 붙인다. 화면이 움직이는 동안은 곧장 그린다(두 번 그리지 않게) */
  drawBack(ctx: Ctx, light: Light, t: number) {
    const m = ctx.getTransform(), key = [m.a, m.e, m.f, light.dusk, light.night, ctx.canvas.width, ctx.canvas.height].map((v) => v.toFixed(2)).join();
    const b = (this.back ??= { key: '', c: canvas(2, 2) });
    const paint = (g: Ctx) => { this.sky.day.draw(g); for (const [l, a] of [[this.sky.dusk, light.dusk], [this.sky.night, light.night]] as const) if (l && a > 0.01) { g.globalAlpha = a; l.draw(g); g.globalAlpha = 1; } this.hills.draw(g); this.grove.draw(g); this.ground.draw(g); };
    if (b.key !== key && this.lastKey !== key) { this.lastKey = key; paint(ctx); } else {
    if (b.key !== key) {
      if (b.c.width !== ctx.canvas.width || b.c.height !== ctx.canvas.height) { b.c.width = ctx.canvas.width; b.c.height = ctx.canvas.height; }
      const g = b.c.getContext('2d', { alpha: false })!; g.setTransform(m); paint(g); b.key = key;
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b.c, 0, 0); ctx.restore(); }
    if (light.night > 0.05) for (const [x, y, s, p] of this.stars) { ctx.fillStyle = `rgba(255,248,220,${light.night * (0.55 + 0.4 * Math.sin(t * 1.3 + p))})`; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 0.8 * (1 - light.night * 0.75); // 구름은 숲보다 위쪽 하늘에만 떠간다
    this.clouds.forEach((c, i) => { const span = 900, x = 250 + ((t * (3 + i * 1.3) + i * 330) % span), y = 60 + i * 58, k = 0.8 + i * 0.16, edge = Math.min(1, (x - 250) / 120, (250 + span - x) / 120); ctx.save(); ctx.globalAlpha *= Math.max(0, edge); ctx.translate(x - 100, y); ctx.scale(k, k); c.draw(ctx); ctx.restore(); }); ctx.globalAlpha = 1;
  }
  drawHouse(ctx: Ctx) { this.houseLayer().draw(ctx); }
  drawDining(ctx: Ctx) { this.dining.draw(ctx); }
  drawFront(ctx: Ctx) { this.front.draw(ctx); }
  /** 달이 드러난 정도 0~1. 쟁반이 열려 마을이 올라오면 언덕 아래로 지고, 판다 얼굴에 겹치면 숨는다 */ private moonUp = 1;
  /** 해질녘과 밤의 빛깔을 전체에 입히고 창에 불을 켠다 */
  drawLight(ctx: Ctx, light: Light, free: (x: number, y: number) => boolean, moon: { x: number; y: number; r: number }) {
    const { dusk, night } = light; if (dusk + night < 0.01) return; const c = ctx.canvas;
    const mul = (k: number) => Math.round(255 * (1 - dusk * [0, 0.13, 0.25][k]) * (1 - night * [0.46, 0.38, 0.16][k]));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${mul(0)},${mul(1)},${mul(2)})`; ctx.fillRect(0, 0, c.width, c.height); ctx.restore();
    const glow = clamp(dusk * 0.5 + night), H = Scene.HOUSE; if (glow > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const x of [-76, 76]) if (free(H.x + x, H.y - 72)) puff(ctx, H.x + x, H.y - 72, 46, 46, [255, 190, 96], 0.6 * glow, 0, 0.2); if (free(H.x, H.y - 50)) puff(ctx, H.x, H.y - 40, 70, 90, [255, 176, 92], 0.42 * glow); ctx.restore(); }
    if (light.night > 0.05) { // 달은 화면에 붙어 있고, 지붕 뒤로는 숨는다
      const { x, y, r } = moon, clear = y + r < 440 && [[0, 0], [-1.2, 0], [1.2, 0], [0, 1.2], [0, -1.2]].every(([u, v]) => free(x + u * r, y + v * r)); this.moonUp += ((clear ? 1 : 0) - this.moonUp) * 0.1; if (this.moonUp > 0.02) { ctx.save(); ctx.beginPath(); ctx.rect(x - 400, y - 400, 800, 800); [[-152, -138], [-128, -170], [-92, -214], [-46, -254], [0, -270], [46, -254], [62, -262], [92, -262], [92, -214], [128, -170], [152, -138], [152, 0], [-152, 0]].forEach(([u, v], i) => (i ? ctx.lineTo(H.x + u, H.y + v) : ctx.moveTo(H.x + u, H.y + v))); ctx.closePath(); ctx.clip('evenodd');
      ctx.globalAlpha = light.night * this.moonUp; puff(ctx, x, y, r * 3, r * 3, [255, 240, 196], 0.4); ctx.fillStyle = 'rgb(255,246,216)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); } }
  }
  get bytes() { let n = 0; for (const l of [this.sky?.day, this.sky?.dusk, this.sky?.night, this.hills, this.ground, ...(this.grove?.layers ?? []), this.front, this.dining, ...this.clouds, ...this.house.values()]) if (l) n += l.c.width * l.c.height * 4; if (this.back) n += this.back.c.width * this.back.c.height * 4; return n; }
}
