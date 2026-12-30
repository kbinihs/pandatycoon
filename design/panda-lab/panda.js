// panda.js — DNA + 나이 + 포즈 + 표정 => 살아있는 판다.
import { bake, spline, sym, ellipse, limb, furry, resample, puff, rng, lerp, clamp, smooth, mixc, css, pencil, wetFill } from './paint.js';

const { sin, cos, PI, abs, max, min } = Math;
export const STAGES = { newborn: 0, baby: 1, child: 2, adult: 3 };

// ---------- 나이별 비율 (머리 반폭 = 100 기준, 1~3 사이는 연속 보간) ----------
const G = {           // baby  child adult
  scale:  [0.60, 0.76, 1.0],
  bodyW:  [84, 104, 127], bodyH: [118, 180, 232], headY: [-162, -219, -264],
  shX:    [64, 80, 97], shY: [-76, -124, -164], armR: [17.5, 22, 28], armS: [0.42, 0.68, 0.92],
  footX:  [68, 90, 112], footY: [-23, -29, -36], footR: [25, 31, 39], yokeY: [-58, -96, -132],
  headH:  [90, 87, 84], crown: [86, 82, 80],
  eyeX:   [43, 41, 39], eyeY: [20, 12, 5], patchW: [31, 29, 27.5], patchL: [38, 38, 38.5], eyeR: [13, 11.2, 9.6],
  noseY:  [41, 36, 31], noseW: [9.5, 11.5, 13.5], muzW: [33, 38, 43], muzH: [21, 26, 31], mouthY: [11, 13, 15],
  earA:   [47, 45, 43], earR: [31, 32, 34],
};
const at = (k, age) => { const t = clamp(age, 1, 3) - 1, a = G[k]; return t < 1 ? lerp(a[0], a[1], t) : lerp(a[1], a[2], t - 1); };

// ---------- 표정 ----------
//  open 눈뜸, smile 눈웃음, lid 윗눈꺼풀 기울기(-처짐 +삐침), pupil 눈 크기, mouth 입꼬리, gape 입벌림, puff 볼, ear 귀, tilt 고개, lx/ly 시선
export const EXPR = {
  calm:    { open: 1, smile: 0, lid: 0, pupil: 1, mouth: 0.55, gape: 0, puff: 0, ear: 0, tilt: 0, lx: 0, ly: 0, blush: 0.75, yaw: 0, pitch: 0 },
  happy:   { open: 1, smile: 1, lid: 0, pupil: 1, mouth: 1, gape: 0.85, puff: 0.35, ear: 0.25, tilt: -5, lx: 0, ly: 0, blush: 1.5, yaw: 0, pitch: -0.25 },
  sleepy:  { open: 0.3, smile: 0, lid: -0.5, pupil: 1.06, mouth: 0, gape: 0.75, puff: 0.2, ear: -1.1, tilt: 6, lx: 0, ly: 0.4, blush: 1.1, yaw: 0, pitch: 0.95 },
  curious: { open: 1.12, smile: 0, lid: 0, pupil: 1.16, mouth: 0.3, gape: 0.3, puff: 0, ear: 0.6, tilt: 13, lx: 0.45, ly: -0.35, blush: 0.7, yaw: 0.35, pitch: -0.3 },
  sulky:   { open: 0.93, smile: 0, lid: 0.34, pupil: 1.1, mouth: -0.75, gape: 0, puff: 1.5, ear: -0.8, tilt: -7, lx: -0.9, ly: 0.35, blush: 1.7, yaw: -0.75, pitch: 0.35 },
  surprised: { open: 1.15, smile: 0, lid: 0, pupil: 1.24, mouth: 0, gape: 0.5, puff: 0, ear: 1.1, tilt: 0, lx: 0, ly: 0, blush: 0.8, yaw: 0, pitch: -0.35 },
  composed: { open: 0.92, smile: 0, lid: -0.12, pupil: 1.02, mouth: 0.35, gape: 0, puff: 0, ear: -0.15, tilt: 3, lx: 0, ly: 0, blush: 0.8, yaw: 0, pitch: 0.12 },
  shy:     { open: 0.95, smile: 0, lid: -0.15, pupil: 1.12, mouth: 1, gape: 0, puff: 0.35, ear: 0.2, tilt: 7, lx: 0, ly: 0.1, blush: 2, yaw: 0.1, pitch: 0.3 },
  cheery:  { open: 1.04, smile: 0, lid: 0, pupil: 1.1, mouth: 1, gape: 0.62, puff: 0.3, ear: 0.4, tilt: -4, lx: 0, ly: 0, blush: 1.2, yaw: 0, pitch: -0.15 },
  tender:  { open: 0, smile: 0, lid: 0, pupil: 1.05, mouth: 0.95, gape: 0, puff: 0.2, ear: 0, tilt: 8, lx: 0, ly: 0.7, blush: 1.5, yaw: -0.1, pitch: 0.95 },
  asleep:  { open: 0, smile: 0, lid: 0, pupil: 1, mouth: 0.35, gape: 0, puff: 0.2, ear: -0.3, tilt: 0, lx: 0, ly: 0, blush: 0.9, yaw: 0, pitch: 0.2 },
};

class Spring {
  constructor(v = 0, f = 3, z = 0.6) { this.v = this.t = v; this.d = 0; this.f = f; this.z = z; }
  step(dt) { const w = this.f * 2 * PI; for (let n = 2, h = dt / n; n--;) { this.d += (w * w * (this.t - this.v) - 2 * this.z * w * this.d) * h; this.v += this.d * h; } return this.v; }
}

// ---------- 색 ----------
function palette(d, age) {
  const t = d.tint, whites = t < 0.5 ? mixc([255, 253, 250], [255, 246, 229], t * 2) : mixc([255, 246, 229], [247, 228, 205], (t - 0.5) * 2);
  const young = clamp(2 - age);
  let ink = mixc([76, 73, 82], [94, 74, 66], d.ink); ink = mixc(ink, [112, 96, 96], young * 0.18);
  return { white: whites, ink, pad: mixc([176, 136, 130], [226, 160, 154], young), blush: [240, 142, 128], tongue: [236, 128, 128] };
}

// ---------- 부위 굽기 ----------
const POOL = new WeakMap();
const pool = (dna, key) => { let m = POOL.get(dna); if (!m) POOL.set(dna, (m = {})); return (m[key] ??= {}); };
const EMPTY = { draw() {} };
let _sc; const scratch = () => (_sc ??= Object.assign(document.createElement('canvas'), { width: 2, height: 2 }).getContext('2d'));

export class Panda {
  static budget = null; static miss = 0;
  constructor(dna, { age = 3, pose = 'sit', expr, arms = 'rest', seed = dna.seed, res = 1.5, still = false, shared = true } = {}) {
    expr ??= dna.mood || 'calm';
    Object.assign(this, { dna, age, pose, res, arms, r: rng(seed * 7 + 3), t: rng(seed)() * 20, parts: shared ? pool(dna, `${age}|${res.toFixed(2)}`) : {}, still });
    this.mood = expr; this.X = null; this.B = { y: 0, sq: 0, roll: 0, lean: 0, arm: 0, rock: 0 }; this.pop = 0; this.gaze = null;
    this.P = {}; for (const k in G) this.P[k] = at(k, age);
    const p = this.P, d = dna;
    const grown = clamp((age - 1) / 2), bd = d.build * grown, tall = 1 + 0.05 * bd; // 체형 차이는 자랄수록 드러난다
    p.scale *= 1 + (d.size - 1) * (0.35 + 0.65 * grown); for (const k of ['bodyH', 'headY', 'shY', 'yokeY']) p[k] *= tall;
    p.bodyW *= 1 + d.chub * 0.11 + bd * 0.05; p.shX *= 1 + d.chub * 0.07 + bd * 0.12; p.armR *= 1 + bd * 0.09; p.footR *= 1 + bd * 0.06; p.footX *= 1 + d.chub * 0.05; p.armR *= 1 + d.chub * 0.06;
    p.eyeR *= d.eyeSize; p.noseW *= d.nose; p.earR *= d.earSize;
    this.C = palette(d, age);
    this.S = { yaw: new Spring(0, 1.1, 0.8), pitch: new Spring(0, 1.1, 0.8), tilt: new Spring(0, 1.0, 0.65), lx: new Spring(0, 3.2, 0.9), ly: new Spring(0, 3.2, 0.9), earL: new Spring(0, 5, 0.28), earR: new Spring(0, 5, 0.28), arm: new Spring(0, 1.5, 0.75), wig: new Spring(0, 1.6, 0.5), leg: new Spring(0, 2, 0.4), up: new Spring(0, 2.6, 0.55) };
    this.E = {}; for (const k in EXPR.calm) this.E[k] = new Spring(EXPR[expr][k] ?? 0, 2.6, 0.85);
    this.expr = expr; this.E.puff.f = 1.8; this.next = { blink: 1 + this.r() * 3, look: 0.5 + this.r() * 2, ear: 1 + this.r() * 4, bite: 0, foot: 1 + this.r() * 3 };
    this.blink = 0; this.blinkT = -1; this.chew = 0; this.chewOn = 1; this.stalk = 0; this.look = [0, 0, 0];
  }
  setExpression(e) { this.expr = e; for (const k in this.E) this.E[k].t = EXPR[e][k] ?? 0; }

  part(name, fn) {
    const c = this.parts; if (c[name]) return c[name];
    if (Panda.budget === null) return (c[name] = fn());
    if (Panda.budget <= 0) { Panda.miss++; return EMPTY; }
    const t = performance.now(); c[name] = fn(); Panda.budget -= performance.now() - t; return c[name];
  }
  // 분할 굽기: ms 예산만큼 굽고, 다 구웠으면 true. 매 프레임 불러서 화면을 멈추지 않게 한다.
  warm(ms = 8) { Panda.budget = ms; Panda.miss = 0; try { this.draw(scratch(), 0, 0, 1); } finally { Panda.budget = null; } return (this.ready = Panda.miss === 0); }
  lookAt(x, y) { this.gaze = { x: clamp(x, -1, 1), y: clamp(y, -1, 1), t: 2.6 }; }

  fur(poly, len, amp, seed = 1) { return furry(poly, { len: len * this.dna.fluff, width: 13, seed: this.dna.seed * 13 + seed, amp }); }

  // ----- 머리 -----
  headShape() {
    const p = this.P, d = this.dna, yg = clamp(2 - this.age), w = 100 * (1 + 0.075 * d.faceWide + 0.045 * yg), c = min(1, d.cheek + 0.3 * yg), hb = p.headH * (1 - 0.05 * d.faceWide), ht = p.crown * (1 - 0.05 * d.faceWide);
    const low = 34 + 8 * clamp(2 - this.age);
    return spline(sym([[0, -ht], [w * 0.44, -ht * 0.925], [w * 0.81, -ht * 0.56], [w * 0.975, -2], [w * (0.985 + 0.06 * c), low], [w * (0.785 + 0.05 * c), low + 31], [w * 0.45, hb * 0.98], [0, hb]]));
  }
  head() {
    return this.part('head', () => {
      const p = this.P, d = this.dna, C = this.C, base = this.headShape(), shapes = [this.fur(base, 3.2, (x, y) => (y > 14 && abs(x) > 60 ? 1.25 + d.cheek * 0.8 : 0.8), 1)];
      if (d.tuft > 0.15) { // 정수리 머리털: 붓으로 툭 찍은 몇 가닥
        const T = d.tuft, y0 = -p.crown + 12;   // 길이가 다른 세 가닥이 한쪽으로 휜다
        for (const [x, h, l, w] of [[-9, 0.72, -13, 8], [9, 0.62, 21, 8], [0, 1, 10, 10]]) { const H = 14 + 34 * T * h, L = l * (0.5 + 0.6 * T); shapes.push(spline([[x - w, y0], [x - w * 0.75 + L * 0.1, y0 - H * 0.5], [x + L * 0.62 - 2, y0 - H * 0.88], [x + L * 1.15, y0 - H], [x + L * 0.75 + w * 0.3, y0 - H * 0.72], [x + w * 0.85 + L * 0.2, y0 - H * 0.38], [x + w, y0], [x, y0 + 6]], 2)); }
      }
      const crown = d.tuft > 0.15;
      return bake({ shapes, base: C.white, res: this.res, vol: 0.75, line: 0.42, lineSkip: crown ? (x, y) => y < 0 && abs(x) < 17 : null, seed: d.seed, strokes: 0.8, flow: (x, y) => Math.atan2(y + 20 + 40, x) ,
        paint: (g) => { puff(g, 0, p.noseY + 5, 70, 44, [255, 250, 243], 0.8); if (d.tint > 0.4) { puff(g, 0, -p.crown, 90, 46, [214, 172, 132], 0.34 * d.tint); puff(g, 0, 96, 120, 60, [214, 172, 132], 0.25 * d.tint); } },
        tone: (g) => { g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1.7; for (const t of shapes.slice(1)) for (let i = 1; i < t.length; i++) if (t[i][1] < -p.crown - 1 && t[i - 1][1] < -p.crown - 1) { g.beginPath(); g.moveTo(t[i - 1][0], t[i - 1][1]); g.lineTo(t[i][0], t[i][1]); g.stroke(); } puff(g, 0, 16, 26, 50, [0, 0, 0], 0.05); puff(g, 0, -38, 60, 30, [255, 255, 255], 0.3); } });
    });
  }
  ear(side) {
    return this.part('ear' + side, () => {
      const R = this.P.earR, s = side, C = this.C, sh = spline([[-R * 0.95, R * 0.35], [-R * 0.92, -R * 0.35], [-R * 0.42, -R * 0.93], [R * 0.32, -R * 0.96], [R * 0.9, -R * 0.42], [R * 0.95, R * 0.3], [R * 0.5, R * 0.9], [-R * 0.5, R * 0.9]].map(([x, y]) => [x * s, y]));
      return bake({ shapes: [this.fur(sh, 3, null, 5 + s)], base: C.ink, res: this.res, vol: 0.9, seed: this.dna.seed + s, paint: (g) => puff(g, 1 * s, R * 0.18, R * 0.62, R * 0.66, mixc(C.ink, [176, 136, 128], 0.55), 0.75) });
    });
  }
  // 눈무늬: 원점 = 눈 위치. 바깥 아래로 흐른다.
  patchFrame() {
    const p = this.P, d = this.dna, k = d.patchSize, sh = d.patchShape; const young = clamp(2 - this.age);
    return { rx: p.patchW * k * (1.06 - 0.12 * sh), up: p.patchL * k * 0.66, dn: p.patchL * k * (0.72 + 0.52 * sh * (1 - 0.35 * young)), rot: d.patchTilt * PI / 180 };
  }
  patch() { // 한쪽만 굽고 반대쪽은 거울상 → 좌우 농도가 항상 같다
    return this.part('patch', () => {
      const f = this.patchFrame(), s = 1, sh = this.dna.patchShape, C = this.C;
      const tip = lerp(0.86, 0.66, sh), pts = [[0, -f.up], [f.rx * 0.74, -f.up * 0.66], [f.rx, 0], [f.rx * (0.98 - 0.12 * sh), f.dn * 0.55], [f.rx * tip * 0.62, f.dn * 0.93], [0, f.dn], [-f.rx * tip * 0.72, f.dn * 0.86], [-f.rx * 0.95, f.dn * 0.42], [-f.rx * 0.98, -f.up * 0.1], [-f.rx * 0.7, -f.up * 0.72]];
      const c = cos(-f.rot * s), n = sin(-f.rot * s), poly = spline(pts.map(([x, y]) => [(x * s) * c - y * n, (x * s) * n + y * c]));
      return bake({ shapes: [this.fur(poly.map((q) => [q[0] * 1.07, q[1] * 1.06]), 3, null, 9 + s)], base: C.ink, res: this.res, vol: 0.2, wash: 0.7, feather: 3, seed: this.dna.seed + 6, strokeLen: 7, tone: (g) => puff(g, 0, 2, f.rx * 0.9, f.up, [255, 255, 255], 0.16) });
    });
  }
  muzzle() {
    return this.part('muzzle', () => {
      const p = this.P, m = this.dna.muzzle, w = p.muzW * (0.92 + 0.16 * m), h = p.muzH * (0.9 + 0.3 * m);
      return bake({ shapes: [spline(ellipse(0, 0, w * 1.2, h * 1.25))], base: mixc(this.C.white, [255, 252, 247], 0.4), res: this.res, vol: 0.5 + 0.8 * m, feather: 13, seed: this.dna.seed + 8, strokes: 0.4, strokeLen: 6, tone: (g) => { puff(g, 0, h * 1.05, w * 0.9, h * 0.34, [0, 0, 0], 0.2 + 0.2 * m); } });
    });
  }
  nose() {
    return this.part('nose', () => {
      const w = this.P.noseW, sh = spline(sym([[0, -w * 0.52], [w * 0.62, -w * 0.56], [w * 1.02, -w * 0.16], [w * 0.62, w * 0.42], [0, w * 0.72]]), 1.2);
      return bake({ shapes: [furry(sh, { len: 0.5, seed: 3, wob: 0.5 })], base: mixc(this.C.ink, [52, 40, 42], 0.62), res: this.res * 1.5, vol: 0.5, strokes: 0, seed: this.dna.seed + 2, paint: (g) => { puff(g, -w * 0.28, -w * 0.26, w * 0.46, w * 0.2, [240, 222, 218], 0.85, -0.15); } });
    });
  }
  eye(g, s, E) {
    const p = this.P, dk = [40, 28, 29], R = p.eyeR * E.pupil, bl = 1 - this.blink;
    const open = clamp(E.open, 0, 1.15) * bl, sm = clamp(E.smile);
    g.lineCap = g.lineJoin = 'round';
    const arc = (a, dir) => { // 감은 눈 / 눈웃음: 먹선 + 밝은 아랫선
      const w = R * 1.12, h = R * 0.72 * dir, stroke = (oy, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(-w, oy + (dir < 0 ? R * 0.28 : -R * 0.08)); g.quadraticCurveTo(0, oy + h * 1.9 + (dir < 0 ? R * 0.28 : -R * 0.08), w, oy + (dir < 0 ? R * 0.28 : -R * 0.08)); g.stroke(); };
      stroke(R * 0.2, R * 0.5, `rgba(255,226,208,${0.30 * a})`); stroke(0, R * 0.4, css(dk, a));
    };
    if (sm > 0.5) return arc(1, -1);
    if (open < 0.14 || this.blink > 0.42) return arc(1, 1);
    g.save();
    // 부드러운 눈가 (어두운 무늬 위에서 눈이 떠 보이게)
    puff(g, 0, R * 0.2, R * 1.75, R * 1.7 * min(1, open + 0.2), [255, 226, 210], 0.34, 0, 0.45);
    g.beginPath(); const top = -R * 1.05 * (2 * min(1, open) - 1), slope = (E.lid - (E.lid < 0.2 ? 0.55 * this.blink : 0)) * R * 0.62 * -s; // 깜빡일 때 바깥쪽이 먼저 내려와야 순해 보인다
    g.moveTo(-R * 1.6, top - slope); g.quadraticCurveTo(0, top - (open > 0.95 ? R * 1.2 : R * 0.62 * (1 - max(0, 1 - open / 0.7) * 3.4)), R * 1.6, top + slope); g.lineTo(R * 1.6, R * 2); g.lineTo(-R * 1.6, R * 2); g.closePath(); g.clip();
    const rx = R, ry = R * 1.08 * (E.open > 1 ? 1.04 : 1);
    g.fillStyle = css(dk); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
    // 아래쪽 밤색 홍채 빛
    const gr = g.createRadialGradient(0, R * 0.75, 0, 0, R * 0.55, R * 0.95); gr.addColorStop(0, 'rgba(158,100,72,0.95)'); gr.addColorStop(1, 'rgba(120,70,52,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, rx * 0.92, ry * 0.92, 0, 0, 7); g.fill();
    const lx = E.lx * R * 0.28, ly = E.ly * R * 0.24, tw = 1 + 0.05 * sin(this.t * 2.1);
    g.fillStyle = 'rgba(255,253,248,0.97)'; g.beginPath(); g.ellipse(-R * 0.30 + lx, -R * 0.36 + ly, R * 0.35 * tw, R * 0.40 * tw, -0.3, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,240,226,0.8)'; g.beginPath(); g.arc(R * 0.36 + lx, R * 0.38 + ly, R * 0.15, 0, 7); g.fill();
    g.restore();
    if (open < 0.9) { if (open < 0.7) { const k = 1 - open / 0.7; g.fillStyle = css(mixc(this.C.ink, [196, 160, 148], 0.42), 0.35 + 0.6 * min(1, k * 2.5)); g.beginPath(); g.moveTo(-R * 1.12, top - slope * 0.7 + R * 0.02); g.bezierCurveTo(-R * 1.05, top - R * 1.0 - R * 0.35, R * 1.05, top - R * 1.0 - R * 0.35, R * 1.12, top + slope * 0.7 + R * 0.02); g.quadraticCurveTo(0, top - R * 0.62 * (1 - k * 3.4), -R * 1.12, top - slope * 0.7 + R * 0.02); g.fill(); }
      g.strokeStyle = css(dk, 0.95); g.lineWidth = R * 0.3; g.beginPath(); const xx = R * 1.12; g.moveTo(-xx, top - slope * 0.7 + R * 0.02); g.quadraticCurveTo(0, top - R * 0.62 * (1 - max(0, 1 - open / 0.7) * 3.4), xx, top + slope * 0.7 + R * 0.02); g.stroke(); }
  }
  mouth(g, E, jaw) {
    const p = this.P, w = p.muzW * 0.36, dk = [92, 62, 60], gape = clamp(E.gape + jaw.open), m = E.mouth;
    g.lineCap = g.lineJoin = 'round';
    const y = p.mouthY + jaw.y, up = p.noseW * 0.62;
    if (gape > 0.2 && m < 0.12) { // 동그란 입: 하품·깜짝
      const rw = w * (0.34 + 0.22 * gape), rh = p.muzH * 0.42 * gape + 2, cy = y + rh * 0.75; g.strokeStyle = css(dk, 0.82); g.lineWidth = 2.5; g.beginPath(); g.moveTo(jaw.x * 0.3, up); g.lineTo(0, y); g.stroke();
      g.fillStyle = css([122, 58, 62], 0.95); g.beginPath(); g.ellipse(0, cy, rw, rh, 0, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = css(this.C.tongue); g.beginPath(); g.ellipse(0, cy + rh * 0.7, rw * 0.75, rh * 0.6, 0, 0, 7); g.fill(); g.restore(); return;
    }
    if (gape > 0.08) {
      const ww = w * (0.45 + 0.42 * clamp(m)) , hh = p.muzH * 0.78 * gape;
      g.fillStyle = css([122, 58, 62], 0.95); g.beginPath(); g.moveTo(-ww, y + 0.5); g.quadraticCurveTo(-ww * 0.4, y + 2.6, 0, y); g.quadraticCurveTo(ww * 0.4, y + 2.6, ww, y + 0.5); g.bezierCurveTo(ww * 0.95, y + hh * 1.1, ww * 0.4, y + hh * 1.32, 0, y + hh * 1.32); g.bezierCurveTo(-ww * 0.4, y + hh * 1.32, -ww * 0.95, y + hh * 1.1, -ww, y + 0.5); g.fill();
      g.save(); g.clip(); g.fillStyle = css(this.C.tongue); g.beginPath(); g.ellipse(0, y + hh * 1.22, ww * 0.72, hh * 0.62, 0, 0, 7); g.fill(); g.restore();
    }
    g.strokeStyle = css(dk, 0.82); g.lineWidth = 2.5; g.beginPath(); g.moveTo(jaw.x * 0.3, up); g.lineTo(jaw.x * 0.5, y); g.stroke();
    g.lineWidth = 2.7; const c = m * 5.4;
    g.beginPath(); g.moveTo(-w + jaw.x, y - c * 0.35); g.quadraticCurveTo(-w * 0.55 + jaw.x, y + c, jaw.x * 0.5, y); g.quadraticCurveTo(w * 0.55 + jaw.x, y + c, w + jaw.x, y - c * 0.35); g.stroke();
  }
  drawHead(ctx, { x, y, rot = 0, sq = 1, yaw = 0, pitch = 0, jaw = { x: 0, y: 0, open: 0 }, behind = null }) {
    const p = this.P, d = this.dna, E = this.Ev, yw = clamp(E.yaw + this.S.yaw.v + yaw, -1.2, 1.2), pt = clamp(E.pitch + this.S.pitch.v + pitch, -1, 1.45), puffK = E.puff;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot + (E.tilt + this.S.tilt.v) * PI / 180); ctx.scale(1 / sq, sq);
    for (const s of [-1, 1]) { // 귀: 고개 반대쪽으로 살짝 시차
      const a = p.earA * d.earGap * PI / 180, ww = 100 * (1 + 0.075 * d.faceWide), er = (s < 0 ? this.S.earL : this.S.earR).v;
      ctx.save(); ctx.translate(sin(a) * ww * 1.0 * s - yw * 9, -cos(a) * p.crown * 1.2 + pt * 7 - E.ear * 2.5); ctx.rotate(s * (0.42 - E.ear * 0.16 + er)); ctx.scale(1 - abs(yw) * 0.06 + s * yw * 0.05, 1 - pt * 0.06 + min(0, E.ear) * 0.1); this.ear(s).draw(ctx); ctx.restore();
    }
    ctx.save(); ctx.scale(1 + puffK * 0.035 + jaw.y * 0.0028, 1 - puffK * 0.012 - jaw.y * 0.0018); this.head().draw(ctx); ctx.restore();
    const fx = yw * 15, fy = pt * 9, mx = fx * 1.28 + jaw.x * 0.4, my = p.noseY + fy * 1.2;
    ctx.save(); ctx.translate(mx, my + p.muzH * 0.42 + jaw.y * 0.5); this.muzzle().draw(ctx); ctx.restore();
    for (const s of [-1, 1])
      puff(ctx, s * (p.eyeX + 27) * (1 + 0.04 * d.faceWide) + fx * 0.8, p.noseY + 12 + fy * 0.8 - E.smile * 3, 21 + puffK * 5, 14 + puffK * 4, this.C.blush, 0.34 * E.blush * (0.45 + d.blush * 0.75));
    for (const s of [-1, 1]) {
      const far = 1 - 0.13 * max(0, s * yw), ex = s * p.eyeX * (1 + 0.05 * d.faceWide) * (1 - 0.08 * s * yw) + fx, ey = p.eyeY + fy;
      ctx.save(); ctx.translate(ex, ey); ctx.scale(far, 1); ctx.save(); ctx.scale(s, 1); this.patch().draw(ctx); ctx.restore();
      ctx.translate(-s * 2.2 + E.lx * p.eyeR * 0.36, -1 + E.ly * p.eyeR * 0.3); this.eye(ctx, s, E); ctx.restore();
    }
    ctx.save(); ctx.translate(mx - jaw.x * 0.2, my); this.mouth(ctx, E, jaw); ctx.translate(0, jaw.y * -0.12); this.nose().draw(ctx); ctx.restore();
    behind && behind(ctx, mx, my);
    ctx.restore();
  }

  // ----- 몸 -----
  bodyShape() {
    const p = this.P, w = p.bodyW, h = p.bodyH, sh = p.shX;
    return spline(sym([[0, -h], [sh * 0.62, -h * 0.965], [sh * 1.02, -h * 0.79], [w * 0.95, -h * 0.5], [w * 1.0, -h * 0.26], [w * 0.80, -h * 0.045], [w * 0.36, 2], [0, 3]]));
  }
  body() {
    return this.part('body', () => {
      const p = this.P, C = this.C, d = this.dna, base = this.bodyShape();
      const Y = p.yokeY, w = p.bodyW * 1.2, yoke = this.fur(spline([[-w, -p.bodyH - 20], [w, -p.bodyH - 20], [w, Y + 34], [p.bodyW * 0.72, Y + 14], [p.bodyW * 0.36, Y + 3], [0, Y], [-p.bodyW * 0.36, Y + 3], [-p.bodyW * 0.72, Y + 14], [-w, Y + 34]]), 3, null, 21);
      return bake({ shapes: [this.fur(base, 3)], base: C.white, res: this.res, vol: 1, line: 0.4, seed: d.seed + 30, flow: (x, y) => Math.atan2(1.4, x / p.bodyW * 0.8),
        paint: (g) => { if (d.tint > 0.4) puff(g, 0, -10, p.bodyW, 60, [214, 172, 132], 0.35 * d.tint); wetFill(g, yoke, C.ink, { seed: d.seed }); },
        tone: (g) => { puff(g, 0, p.headY + p.headH + 6, 92, 40, [0, 0, 0], 0.55); puff(g, -p.bodyW * 0.18, -p.bodyH * 0.34, p.bodyW * 0.62, p.bodyH * 0.24, [255, 255, 255], 0.45); puff(g, 0, 10, p.bodyW * 1.3, p.bodyH * 0.35, [0, 0, 0], 0.3); } });
    });
  }
  // 대나무를 쥔 앞발 위치(어깨 기준): 입 좌표에서 역산하므로 어느 나이·체형이든 끝이 입에 닿는다
  gripAt() { const p = this.P, bs = 0.62 + 0.42 * p.armS; return [11 + 45 * bs - p.shX, p.headY + p.noseY + p.mouthY + 2 - p.shY]; }
  armSprite(kind, s) {
    return this.part('arm' + kind + s, () => {
      const p = this.P, R = p.armR, k = p.armS, [hx, hy] = this.gripAt(), spine = { hold: [[2 * k, 34 * k, R * 1.02], [17 * k, 10 * k, R * 1.03], [lerp(17 * k, hx, 0.55), lerp(6 * k, hy, 0.62), R * 0.95], [hx, hy, R * 0.94]], cradle: [[-2 * k, 14 * k, R], [20 * k, 62 * k, R * 1.03], [4 * k, 104 * k, R * 0.96], [-40 * k, 114 * k, R * 0.9]], rest: [[-6 * k, -4, R], [17 * k, 30 * k, R * 1.05], [6 * k, 62 * k, R], [-26 * k, 76 * k, R * 0.98]] }[kind].map(([x, y, r]) => [x * s, y, r]);
      return this.limbSprite(spine, 40 + s, { paw: true });
    });
  }
  limbSprite(spine, seed, { paw = false, light = 1 } = {}) {
    const S = limb(spine), hull = tube(S), end = S[S.length - 1], e2 = S[S.length - 6], a = Math.atan2(end[1] - e2[1], end[0] - e2[0]);
    const shapes = [this.fur(resample(hull, 2.2), 3, null, seed), ...S.filter((_, i) => i % 3 === 0 || i === S.length - 1).map((q) => ellipse(q[0], q[1], q[2] * 0.98, q[2] * 0.98))];
    return bake({ shapes, base: this.C.ink, res: this.res, vol: 0.85 * light, seed: this.dna.seed + seed, flow: () => a, tone: (g) => {
      if (paw) for (const o of [-0.42, 0, 0.42]) { const r = end[2]; g.strokeStyle = 'rgba(0,0,0,0.42)'; g.lineWidth = r * 0.085; g.lineCap = 'round'; g.beginPath(); const b = a + o * 1.15; g.moveTo(end[0] + cos(b) * r * 0.62, end[1] + sin(b) * r * 0.62); g.lineTo(end[0] + cos(b) * r * 1.0, end[1] + sin(b) * r * 1.0); g.stroke(); } } });
  }
  // 뒷발바닥: 발가락 5개 + 가로로 긴 패드
  sole(s, key = 'sole') {
    return this.part(key + s, () => {
      const R = this.P.footR, C = this.C, sh = spline([[0, -R * 1.12], [R * 0.66, -R * 0.98], [R * 0.98, -R * 0.32], [R * 0.88, R * 0.5], [R * 0.42, R * 0.98], [-R * 0.42, R * 0.98], [-R * 0.88, R * 0.5], [-R * 0.98, -R * 0.32], [-R * 0.66, -R * 0.98]]);
      return bake({ shapes: [this.fur(sh, 3, null, 60 + s)], base: C.ink, res: this.res, vol: 0.9, seed: this.dna.seed + 60 + s, flow: (x, y) => Math.atan2(y, x), paint: (g) => {
        const pad = (x, y, rx, ry, rot = 0) => { g.fillStyle = css(C.pad); g.save(); g.filter = 'none'; fillPoly(g, furry(spline(ellipse(x, y, rx, ry, rot), 1.6), { len: 0.8, width: 5, seed: 4, wob: 0.7 })); g.restore(); puff(g, x - rx * 0.2, y - ry * 0.35, rx * 0.6, ry * 0.5, [255, 225, 215], 0.6, rot); };
        pad(0, R * 0.14, R * 0.58, R * 0.33); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.47; pad(sin(a) * R * 0.70, -cos(a) * R * 0.70 + R * 0.06, R * 0.145, R * 0.185, a); }
      } });
    });
  }
  leg(s) { return this.part('leg' + s, () => { const p = this.P, R = p.footR; return this.limbSprite([[s * p.footX * 0.74, p.footY - R * 0.16, R * 0.9], [s * p.footX * 0.9, p.footY - R * 0.1, R * 0.98], [s * p.footX * 0.99, p.footY, R * 0.96]], 50 + s); }); }
  tail(k = 1) { return this.part('tail', () => { const R = 24 * k * this.P.scale ** 0.3; return bake({ shapes: [this.fur(spline([[-R * 0.8, R * 0.3], [-R * 0.5, -R * 0.7], [R * 0.4, -R * 0.75], [R * 1.05, -R * 0.1], [R * 0.75, R * 0.75], [-R * 0.3, R * 0.85]]), 4, null, 70)], base: this.C.white, res: this.res, line: 0.42, seed: this.dna.seed + 70 }); }); }

  // ---------- 시간 ----------
  update(dt) {
    dt = min(dt, 0.05); const t = (this.t += dt), n = this.next, r = this.r, S = this.S;
    if (this.blinkT < 0 && t > (n.blinkAt ??= t + n.blink)) { this.blinkT = 0; n.blinkAt = t + (r() < 0.18 ? 0.32 : 2 + r() * 3.6); }
    if (this.blinkT >= 0) { this.blinkT += dt; const b = this.blinkT; this.blink = b < 0.07 ? b / 0.07 : b < 0.11 ? 1 : max(0, 1 - (b - 0.11) / 0.16); if (b > 0.28) { this.blinkT = -1; this.blink = 0; } }
    if (!this.still && t > (n.lookAt ??= t + n.look)) { const big = r() < 0.55; S.yaw.t = big ? (r() - 0.5) * 0.7 : 0; S.pitch.t = big ? (r() - 0.5) * 0.4 : 0; S.tilt.t = (r() - 0.5) * 7; S.lx.t = S.yaw.t * 1.4; S.ly.t = S.pitch.t; n.lookAt = t + 1.6 + r() * 3.4; }
    if (t > (n.earAt ??= t + n.ear)) { const e = r() < 0.5 ? S.earL : S.earR; e.d += (r() < 0.5 ? -1 : 1) * 7; if (r() < 0.3) n.earAt = t + 0.22; else n.earAt = t + 2 + r() * 5; }
    if (t > (n.footAt ??= t + n.foot)) { S.wig.d += (r() - 0.5) * 9; S.leg.d += (r() - 0.5) * 6; n.footAt = t + 1.4 + r() * 3; }
    if (this.expr === 'sleepy') { const u = (t * 0.16) % 1, nod = smooth(0.35, 0.8, u) * (1 - smooth(0.84, 0.9, u)); this.E.open.t = 0.34 - nod * 0.3; this.E.pitch.t = 0.8 + nod * 0.55; } // 꾸벅… 화들짝
    // 씹기: 우물우물 N번 → 꿀꺽 쉬고 → 한 입 더
    this.chewT = (this.chewT ?? r() * 3) + dt; if (this.chewT > (this.chewLen ??= 3.4 + r() * 1.6)) { this.chewT = 0; this.chewLen = 3.4 + r() * 1.8; }
    const bite = smooth(0, 0.35, this.chewT) * (1 - smooth(0.45, 0.95, this.chewT)); this.S.arm.t = bite; // 대나무를 입으로 쑥
    this.chewAmt = smooth(0.7, 1.0, this.chewT) * (1 - smooth(this.chewLen - 0.7, this.chewLen - 0.35, this.chewT)); this.biting = bite;
    if (this.gaze) { const q = this.gaze; S.lx.t = q.x * 1.15; S.ly.t = q.y * 1.1; S.yaw.t = q.x * 0.55; S.pitch.t = q.y * 0.4; q.t -= dt; if (q.t <= 0) { this.gaze = null; n.lookAt = t + 0.3; } else n.lookAt = t + 1; }
    this.act(dt);
    for (const k in S) S[k].step(dt); for (const k in this.E) this.E[k].step(dt);
  }

  // ---------- 톡! 판다마다 다른 반응 ----------
  // 귀·눈은 즉시, 몸은 0.4~0.8초 뒤. 세기·방향·횟수·변주를 매번 새로 뽑는다.
  tap(kind = this.dna.react || 'hop') {
    const r = this.r, S = this.S, a = 6 + r() * 5; S.earL.d += -a; S.earR.d += a * (0.6 + r() * 0.7); this.pop = 1; S.wig.d += (r() - 0.5) * 8; if (r() < 0.35 && this.blinkT < 0) this.blinkT = 0;
    if (this.X && this.X.t < this.X.d + 0.9) return this.X.kind; // 이미 반응 중이면 귀·눈만
    const quick = kind === 'wiggle'; let v; do v = (r() * 3) | 0; while (v === this.lastV); this.lastV = v;
    this.X = { kind, t: 0, d: quick ? 0.4 + r() * 0.08 : 0.42 + r() * 0.36, dir: this.roomDir || (r() < 0.5 ? -1 : 1), amp: 0.8 + r() * 0.4, n: 2 + ((r() * 3) | 0), v, f: 0.9 + r() * 0.25, st: -1 };
    return kind;
  }
  act(dt) {
    this.pop *= Math.exp(-dt * 3.2); const B = this.B, X = this.X; B.y = B.sq = B.roll = B.lean = B.rock = 0; let arm = 0;
    if (X) {
      X.t += dt; const u = X.t - X.d, on = (i, e) => { if (X.st < i) { X.st = i; this.setExpression(e); } }, bump = (x, w) => (x > 0 && x < w ? sin((x / w) * PI) : 0), lie = this.pose === 'roll' || this.pose === 'lounge'; let end = 2.4;
      if (u > 0) {
        if (X.kind === 'startle') { // 엄마: 깜짝! → 휴, 미소
          on(0, 'surprised'); B.y = bump(u, 0.26) * 17 * X.amp + (X.v === 1 ? bump(u - 0.3, 0.2) * 7 : 0); B.sq = bump(u - 0.26, 0.2) * 0.05 - bump(u, 0.2) * 0.03; B.lean = X.dir * 0.05 * bump(u, 0.8) * X.amp; arm = X.v === 2 ? 0.25 : bump(u, 0.7) * 0.55; if (u > 0.85) on(1, X.v === 0 ? 'happy' : X.v === 1 ? 'shy' : 'cheery'); end = 2.9;
        } else if (X.kind === 'flop') { // 아빠: 느긋하게 발라당
          on(0, 'cheery'); const hold = 1.0 + 0.5 * X.amp, rise = 1.0 / X.f, k = smooth(0, rise, u) * (1 - smooth(rise + hold, rise + hold + 1.1, u)); end = rise + hold + 1.4;
          if (lie) B.rock = sin(u * 3.1 * X.f) * 0.26 * X.amp * X.dir * smooth(0, 0.5, u) * (1 - smooth(end - 1, end - 0.2, u));
          else { B.roll = X.dir * k * (X.v === 0 ? 1.18 : X.v === 1 ? 0.8 : 1.0) * X.amp ** 0.5 + (k > 0.5 ? sin(u * 5.2) * 0.07 * k : 0) - (X.v === 1 ? X.dir * 0.35 * bump(u - rise - hold - 0.9, 0.5) : 0); arm = k * 0.5; }
          if (u > rise * 0.8) on(1, 'happy');
        } else if (X.kind === 'hop') { // 첫째: 반가워 방방
          on(0, X.v === 1 ? 'cheery' : 'happy'); const T = 0.38 * X.f, i = Math.floor(u / T), x = (u - i * T) / T, dur = (X.n + 1) * T; if (i <= X.n) { const h = (1 - i * 0.12) * X.amp; B.y = sin(x * PI) * 34 * h; B.sq = (x < 0.12 ? 0.12 : x > 0.9 ? 0.1 : -0.05) * h; B.lean = (X.v === 0 ? (i % 2 ? 1 : -1) * 0.07 : X.v === 2 ? X.dir * 0.05 : 0) * sin(x * PI); } arm = u < dur ? 1 : 0; end = dur + 1.1;
        } else if (X.kind === 'wonder') { // 신중이 쌍둥이: 눈이 동그래졌다가 살짝 웃음
          on(0, 'surprised'); B.lean = -X.dir * 0.035 * smooth(0, 0.15, u) * (1 - smooth(0.9, 1.5, u)); B.sq = -0.02 * smooth(0, 0.12, u) * (1 - smooth(0.9, 1.3, u)); this.S.tilt.t = X.dir * (X.v === 0 ? 11 : 5) * X.amp; if (u > 0.95 + 0.25 * X.amp) on(1, X.v === 2 ? 'cheery' : 'shy'); if (X.v === 1) arm = 0.16 * smooth(1.2, 1.6, u) * (1 - smooth(2.4, 2.8, u)); end = 3.2;
        } else if (X.kind === 'wiggle') { // 씩씩이 쌍둥이: 바로 신나서 흔들흔들
          on(0, 'happy'); const k = smooth(0, 0.12, u) * (1 - smooth(1.4, 1.9, u)); B.lean = sin(u * 2 * PI * 2.7 * X.f) * 0.13 * X.amp * k; B.y = abs(sin(u * 2 * PI * 2.7 * X.f)) * (X.v === 1 ? 16 : 6) * k; B.sq = X.v === 2 ? sin(u * 30) * 0.03 * k : 0; arm = k * (X.v === 0 ? 1 : 0.75); end = 2.1;
        }
      }
      if (u > end) { this.X = null; this.setExpression(this.mood); }
    }
    this.S.up.t = arm; B.arm = clamp(this.S.up.v, -0.1, 1.15);
  }
  jaw(eating) {
    if (!eating) return { x: 0, y: 0, open: 0 };
    const f = this.t * 2 * PI * 2.05, a = this.chewAmt ?? 0; // 옆니로 갈 듯 타원 궤적
    return { x: cos(f) * 4.2 * a, y: (0.5 + 0.5 * sin(f)) * 6 * a, open: (this.biting ?? 0) * 0.55 };
  }

  draw(ctx, x, y, scale = 1) {
    this.Ev = {}; for (const k in this.E) this.Ev[k] = this.E[k].v; const V = this.Ev; V.lx += this.S.lx.v; V.ly += this.S.ly.v; V.pupil += this.pop * 0.14; V.open = V.open > 0.6 ? V.open + this.pop * 0.12 : V.open; V.ear += this.pop * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale * this.P.scale, scale * this.P.scale);
    ctx.imageSmoothingQuality = 'high';
    this.base = ctx.getTransform(); const B = this.B, R = this.P.bodyW * 0.95;
    if (B.roll) { ctx.translate(R * B.roll * 0.85, -R); ctx.rotate(B.roll); ctx.translate(0, R); }
    if (B.y || B.sq || B.lean) { ctx.translate(0, -B.y); ctx.rotate(B.lean); ctx.scale(1 + B.sq * 0.6, 1 - B.sq); }
    this[this.age < 0.5 ? 'poseNewborn' : 'pose_' + this.pose](ctx); ctx.restore();
  }
  shade(ctx, x, y, rx, ry) { // 그림자는 땅에 남는다
    const B = this.B, k = 1 - min(0.35, B.y / 160); ctx.save(); ctx.setTransform(this.base); shadow(ctx, x + this.P.bodyW * B.roll * 0.8, y, rx * k, ry * k, 0.3 * k); ctx.restore();
  }
  breath(rate = 0.27) { const p = (this.t * rate) % 1; return p < 0.42 ? smooth(0, 0.42, p) : 1 - smooth(0.42, 0.95, p); }

  pose_sit(ctx) {
    const p = this.P, b = this.breath(), eating = this.arms === 'eat', jaw = this.jaw(eating), S = this.S, sway = sin(this.t * 0.7) * 0.012;
    this.shade(ctx, 0, 2, p.footX + p.footR * 1.5, 20);
    ctx.save(); ctx.rotate(sway);
    ctx.save(); ctx.scale(1 + b * 0.012, 1 + b * 0.02); this.body().draw(ctx); ctx.restore();
    ctx.restore();
    for (const s of [-1, 1]) { const wig = S.wig.v * (s < 0 ? 1 : -0.6) + sin(this.t * 1.1 + s) * 0.02; this.leg(s).draw(ctx); ctx.save(); ctx.translate(s * p.footX * 1.05, p.footY + 1); ctx.rotate(s * 0.24 + wig); this.sole(s).draw(ctx); ctx.restore(); }
    const lift = -b * p.bodyH * 0.02, hx = sway * -p.headY, raise = S.arm.v;
    const arm = (s, kind, rot) => { ctx.save(); ctx.translate(s * p.shX + hx * 0.7, p.shY + lift); ctx.rotate(rot); this.armSprite(kind, s).draw(ctx); ctx.restore(); };
    const A = this.B.arm, fl = sin(this.t * 19) * 0.16 * A;
    if (this.arms !== 'cradle') { arm(-1, 'rest', sin(this.t * 0.9) * 0.02 + b * 0.02 + A * 2.15 + fl); if (!eating) arm(1, 'rest', -sin(this.t * 0.8 + 1) * 0.02 - b * 0.02 - A * 2.15 + fl); }
    this.drawHead(ctx, { x: hx, y: p.headY + lift * 1.15 + raise * 3 * (eating ? 1 : 0), rot: sway * 1.5 + (eating ? 0.02 + raise * 0.05 + jaw.x * 0.0022 : 0), pitch: eating ? 0.12 - raise * 0.2 : 0, jaw });
    if (this.arms === 'cradle') { // 품에 안기
      if (this.baby) { ctx.save(); ctx.translate(-4, p.shY * 0.50 + lift * 0.7); ctx.rotate(-0.12 + sin(this.t * 0.7) * 0.03); ctx.scale(0.78, 0.78); this.baby.t = this.t; this.baby.poseNewborn(ctx, false); ctx.restore(); }
      arm(-1, 'cradle', sin(this.t * 0.7) * 0.02); arm(1, 'cradle', sin(this.t * 0.7) * 0.02);
    }
    if (eating) {
      const ca = this.chewAmt ?? 0, rot = 0.10 * (1 - raise) + sin(this.t * 2 * PI * 2.05) * 0.014 * ca, k = p.armS, [gx, gy] = this.gripAt();
      ctx.save(); ctx.translate(p.shX + hx * 0.7 + (1 - raise) * 7, p.shY + lift + (1 - raise) * 9); ctx.rotate(rot);
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(-1.62 + ca * 0.05 * sin(this.t * 2 * PI * 2.05 + 0.8)); bamboo(this, ctx, 0.62 + 0.42 * k); ctx.restore();
      this.armSprite('hold', 1).draw(ctx); ctx.restore();
    }
  }

  // 옆모습 몸통: 어깨 띠가 등을 넘어간다. kind: roll(누움) / loaf(엎드림) / walk
  side(kind) {
    return this.part('side' + kind, () => {
      const p = this.P, C = this.C, d = this.dna, L = p.bodyH * 0.57, T = p.bodyW * (kind === 'loaf' ? 0.62 : 0.66);
      const pts = { roll: [[-1, -0.8], [-0.72, -1.6], [-0.05, -2.02], [0.6, -1.92], [1, -1.15], [0.86, -0.28], [0.1, 0], [-0.75, -0.06]],
        loaf: [[-1, -0.55], [-0.66, -1.35], [-0.02, -1.68], [0.6, -1.66], [1.04, -0.98], [1.04, -0.2], [0.5, 0], [-0.85, 0]],
        walk: [[-1.02, -1.05], [-0.72, -1.9], [-0.05, -1.86], [0.55, -2.0], [1.02, -1.3], [0.98, -0.5], [0.4, -0.02], [-0.45, 0.04], [-0.95, -0.4]] }[kind].map(([x, y]) => [x * L, y * T]);
      const e = { roll: [-0.02, -0.2], loaf: [0.12, -0.1], walk: [0.0, -0.3] }[kind], k = d.back * 0.05;
      const yoke = spline([[-L * 1.4, -T * 2.4], [(e[0] - k) * L, -T * 2.4], [(e[0] + 0.06) * L, -T * 1.5], [(e[0] + 0.02) * L, -T * 0.9], [e[1] * L, -T * 0.3], [(e[1] - 0.05) * L, T * 0.3], [-L * 1.4, T * 0.3]]);
      return bake({ shapes: [this.fur(spline(pts), 3)], base: C.white, res: this.res, vol: 1, line: 0.4, seed: d.seed + 31, flow: () => (kind === 'roll' ? -0.4 : 0.5),
        paint: (g) => { if (d.tint > 0.4) puff(g, L * 0.5, 0, L, T * 0.8, [214, 172, 132], 0.35 * d.tint); wetFill(g, yoke, C.ink, { seed: d.seed + 1, dir: 0.3 }); },
        tone: (g) => { puff(g, L * 0.25, -T * 1.35, L * 0.6, T * 0.5, [255, 255, 255], 0.4); puff(g, 0, T * 0.1, L * 1.3, T * 0.7, [0, 0, 0], 0.3); if (kind !== 'roll') puff(g, -L * 0.75, -T * 0.9, L * 0.7, T * 0.9, [0, 0, 0], 0.4); } });
    });
  }
  pose_roll(ctx) { // 발라당: 등을 대고 누워 네 발을 하늘로
    const p = this.P, S = this.S, L = p.bodyH * 0.57, T = p.bodyW * 0.66, t = this.t, k = p.armS, R = p.footR, ph = t * 1.5, rock = sin(ph) * 0.13 + sin(ph * 0.5 + 1) * 0.04 + this.B.rock, b = this.breath(0.4);
    this.shade(ctx, -L * 0.3 - 30, 3, L * 1.3 + 66, 18);
    ctx.save(); ctx.translate(rock * T * 1.2, 0); ctx.translate(0, -T); ctx.rotate(rock); ctx.translate(0, T);
    const arm = (key, x, y, len, rot, far) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); this.part('rarm' + key, () => this.limbSprite([[0, 14 * k, p.armR * 1.05], [-3, -len * 0.45, p.armR], [5, -len, p.armR * 0.98]], 80 + far, { paw: true, light: far ? 0.6 : 1 })).draw(ctx); ctx.restore(); };
    const leg = (key, x, y, len, rot, s, far) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); this.part('rleg' + key, () => this.limbSprite([[0, 8, R * 1.06], [2, -len * 0.5, R], [3, -len, R * 0.94]], 84 + far, { light: far ? 0.6 : 1 })).draw(ctx); ctx.translate(4, -len - R * 0.1); ctx.rotate(-rot * 0.5 + s * 0.2); this.sole(s).draw(ctx); ctx.restore(); };
    const la = S.leg.v * 0.5, wa = S.wig.v * 0.4;
    arm('F', L * 0.2, -T * 1.62, 62 * k + 8, 0.2 + sin(ph * 1.7) * 0.16 + wa, 1);
    leg('F', L * 0.52, -T * 1.62, R * 1.1, 0.08 + sin(ph * 1.7 + 2.2) * 0.15 + la, 1, 1);
    ctx.save(); ctx.translate(L * 0.98, -T * 0.42); ctx.rotate(0.4 + sin(ph * 2) * 0.08); this.tail(p.bodyH / 200).draw(ctx); ctx.restore();
    ctx.save(); ctx.translate(0, 0); ctx.scale(1 + b * 0.006, 1 + b * 0.022); this.side('roll').draw(ctx); ctx.restore();
    leg('N', L * 0.78, -T * 1.22, R * 1.35, 0.42 + sin(ph * 1.7 + 0.6) * 0.17 - la, -1, 0);
    arm('N', -L * 0.10, -T * 1.42, 74 * k + 14, 0.02 + sin(ph * 1.7 + 1.4) * 0.2 - wa, 0);
    this.drawHead(ctx, { x: -L * 0.92 - 58, y: -104, rot: -0.80 - rock * 0.55 + sin(ph + 0.8) * 0.05, yaw: 0.2, pitch: -0.1 });
    ctx.restore();
  }
  pose_lounge(ctx) { // 누워서 배 위에 대나무를 쌓아 두고 먹기 (어른용)
    const p = this.P, S = this.S, L = p.bodyH * 0.57, T = p.bodyW * 0.62, t = this.t, k = p.armS, R = p.footR, b = this.breath(0.24), rock = sin(t * 0.8) * 0.015 + this.B.rock, jaw = this.jaw(true), ca = this.chewAmt ?? 0, raise = S.arm.v;
    this.shade(ctx, -L * 0.25, 3, L * 1.85, 20);
    ctx.save(); ctx.translate(rock * T * 0.3, -T); ctx.rotate(rock); ctx.translate(0, T);
    const leg = (key, x, y, len, rot, s, far) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); this.part('lleg' + key, () => this.limbSprite([[0, 8, R * 1.1], [2, -len * 0.5, R * 1.02], [3, -len, R * 0.95]], 86 + far, { light: far ? 0.6 : 1 })).draw(ctx); ctx.translate(4, -len - R * 0.1); ctx.rotate(-rot * 0.55 + s * 0.2 + S.wig.v * 0.4); this.sole(s).draw(ctx); ctx.restore(); };
    leg('F', L * 0.62, -T * 1.45, R * 1.0, 0.30 + sin(t * 1.3) * 0.05, 1, 1);
    ctx.save(); ctx.translate(L * 1.0, -T * 0.4); ctx.rotate(0.4); this.tail(p.bodyH / 200).draw(ctx); ctx.restore();
    ctx.save(); ctx.scale(1 + b * 0.006, 1 + b * 0.03); this.side('roll').draw(ctx); ctx.restore();
    for (const [x, y, a] of [[L * 0.42, 6, 1.35], [L * 0.16, 2, 1.75], [L * 0.30, -9, 1.5]]) { ctx.save(); ctx.translate(x, -T * (2.0 + b * 0.05) + y); ctx.rotate(a - PI); bamboo(this, ctx, 0.82); ctx.restore(); }
    leg('N', L * 0.86, -T * 0.95, R * 1.15, 0.72 + sin(t * 1.3 + 1) * 0.06, -1, 0);
    const hx = -L * 0.92 - 52, hy = -92;
    this.drawHead(ctx, { x: hx, y: hy, rot: -0.62 - rock * 0.5 + jaw.x * 0.002, yaw: 0.12, pitch: 0.1, jaw, behind: (c, mx, my) => { c.save(); c.translate(mx + 5 + 46 * 0.85 + (1 - raise) * 5, my + p.mouthY + 3); c.rotate(-1.72 + ca * 0.05 * sin(t * 12.9)); bamboo(this, c, 0.85); c.restore(); } });
    ctx.save(); ctx.translate(-L * 0.14, -T * 1.12); ctx.rotate((1 - raise) * 0.08 + ca * sin(t * 12.9) * 0.012); this.part('larm', () => this.limbSprite([[0, -6, p.armR * 1.05], [-26, 26, p.armR * 1.0], [-62, 30, p.armR * 0.95], [-84, 14, p.armR * 0.92]], 88, { paw: true })).draw(ctx); ctx.restore();
    ctx.restore();
  }
  pose_sleep(ctx) { // 턱을 땅에 붙이고 늘어져 자기
    const p = this.P, L = p.bodyH * 0.57, T = p.bodyW * 0.62, b = this.breath(0.19), R = p.footR, k = p.armS, ar = p.armR;
    this.shade(ctx, 0, 0, L * 1.9, 20);
    ctx.save(); ctx.translate(L * 1.02, -T * 1.02 * (1 + b * 0.03)); ctx.rotate(0.15); this.tail(p.bodyH / 200).draw(ctx); ctx.restore();
    ctx.save(); ctx.scale(1 + b * 0.008, 1 + b * 0.045); this.side('loaf').draw(ctx); ctx.restore();
    this.part('sleg', () => this.limbSprite([[L * 0.56, -R * 1.25, R * 1.2], [L * 0.95, -R * 0.95, R * 1.02], [L * 1.3, -R * 0.86, R * 0.86]], 90)).draw(ctx);
    ctx.save(); ctx.translate(L * 1.3 + R * 0.42, -R * 0.86); ctx.rotate(1.15 + this.S.wig.v * 0.6); ctx.scale(0.92, 0.92); this.sole(1).draw(ctx); ctx.restore();
    const hx = -L * 0.86;
    this.part('sarmL', () => this.limbSprite([[hx, -ar * 1.3, ar], [hx - 74, -ar * 1.15, ar], [hx - 112, -ar * 0.86, ar * 0.95]], 92, { paw: true })).draw(ctx);
    this.drawHead(ctx, { x: hx, y: -p.headH * 0.86 - b * 2.5, rot: -0.07 + b * 0.012, sq: 0.94 });
    this.part('sarmR', () => this.limbSprite([[hx + 104, -ar * 1.25, ar * 1.02], [hx + 78, -ar * 0.86, ar], [hx + 46, -ar * 0.7, ar * 0.95]], 93, { paw: true })).draw(ctx);
    if (this.expr === 'asleep') for (let i = 0; i < 3; i++) { const u = (this.t * 0.22 + i / 3) % 1, a = sin(u * PI); ctx.save(); ctx.translate(hx + 84 + u * 34 + sin(u * 7) * 6, -p.headH * 1.7 - u * 62); ctx.rotate(-0.15 + u * 0.3); ctx.globalAlpha = a * 0.75; const z = 9 + u * 10; ctx.strokeStyle = '#8f8a78'; ctx.lineWidth = 3.4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-z / 2, -z / 2); ctx.lineTo(z / 2, -z / 2); ctx.lineTo(-z / 2, z / 2); ctx.lineTo(z / 2, z / 2); ctx.stroke(); ctx.restore(); }
  }
  pose_walk(ctx) { // 어슬렁어슬렁: 안짱걸음 + 엉덩이 씰룩
    const p = this.P, L = p.bodyH * 0.57, T = p.bodyW * 0.62, lg = p.bodyH * 0.42, ar = p.armR * 1.04, f = this.t * 0.62, top = -lg * 0.78, b = sin(f * 4 * PI) * 0.5 + 0.5;
    this.shade(ctx, -L * 0.1, 0, L * 1.55, 17);
    const step = (ph) => { const u = ((f + ph) % 1 + 1) % 1; if (u < 0.62) return [lerp(-1, 1, u / 0.62), 0]; const v = (u - 0.62) / 0.38; return [lerp(1, -1, smooth(0, 1, v)), sin(v * PI)]; };
    const leg = (x, ph, key, big, far) => { const [a, up] = step(ph); ctx.save(); ctx.translate(x, top - up * lg * 0.13 + (far ? -5 : 0)); ctx.rotate(-a * 0.24 + up * 0.1); this.part('w' + key, () => this.limbSprite([[0, big ? -lg * 0.1 : -lg * 0.2, ar * (big ? 1.32 : 1.12)], [1, lg * 0.32, ar * 1.04], [-4, lg * 0.78 - ar * 0.95, ar * 1.0]], 95 + big * 2 + far, { light: far ? 0.55 : 1, paw: !far })).draw(ctx); ctx.restore(); };
    leg(-L * 0.72, 0.75, 'fF', 0, 1); leg(L * 0.40, 0.25, 'hF', 1, 1);
    const roll = sin(f * 2 * PI) * 0.022;
    ctx.save(); ctx.translate(0, top + T * 0.42 - b * 3); ctx.rotate(roll);
    ctx.save(); ctx.translate(L * 1.02, -T * 1.38); ctx.rotate(sin(f * 2 * PI + 1) * 0.18); this.tail(p.bodyH / 200).draw(ctx); ctx.restore();
    this.side('walk').draw(ctx); ctx.restore();
    leg(-L * 0.38, 0.25, 'fN', 0, 0); leg(L * 0.66, 0.0, 'hN', 1, 0);
    this.drawHead(ctx, { x: -L * 0.86 - 50, y: top - T * 1.02 - sin(f * 4 * PI - 0.7) * 3.2 + 6, rot: sin(f * 2 * PI + 0.5) * 0.045 - 0.03, yaw: -0.55, pitch: 0.1 });
  }
  pose_back(ctx) { // 뒷모습: 동그란 등, V/U 무늬, 흰 꼬리
    const p = this.P, d = this.dna, C = this.C, b = this.breath(), S = this.S, sway = sin(this.t * 0.7) * 0.014, w = p.bodyW;
    this.shade(ctx, 0, 2, p.footX + p.footR, 20);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * (w * 0.92), p.footY + 4); ctx.rotate(s * 0.5); ctx.scale(0.72, 1); this.part('bfoot' + s, () => this.limbSprite([[0, 0, p.footR], [0, 4, p.footR]], 97)).draw(ctx); ctx.restore(); }
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * (p.shX + 4), p.shY - b * 3); ctx.scale(s, 1); ctx.rotate(sin(this.t * 0.9 + s) * 0.02); this.armSprite('rest', 1).draw(ctx); ctx.restore(); }
    ctx.save(); ctx.rotate(sway); ctx.scale(1 + b * 0.012, 1 + b * 0.02);
    this.part('bodyback', () => {
      const q = (d.back + 1) / 2, ea = lerp(1.05, 2.8, q), eb = lerp(1, 0.52, q), wd = lerp(0.92, 0.66, q), D = p.bodyH * lerp(0.40, 0.36, q) * lerp(0.84, 1, clamp((this.age - 1) / 2)), pts = [[-w * 1.2, -p.bodyH - 30], [w * 1.2, -p.bodyH - 30]], Y = p.yokeY - p.bodyH * 0.05; pts.push([w * 1.2, Y]); // V: 뾰족한 역삼각 / U: 둥근 턱받이
      for (let i = 16; i >= -16; i--) { const u = i / 16; pts.push([u * w * wd, Y + D * Math.pow(max(0, 1 - Math.pow(abs(u), ea)), eb)]); } pts.push([-w * 1.2, Y]);
      return bake({ shapes: [this.fur(this.bodyShape(), 3)], base: C.white, res: this.res, vol: 1, line: 0.4, seed: d.seed + 33, paint: (g) => { if (d.tint > 0.4) puff(g, 0, 0, w, 70, [214, 172, 132], 0.35 * d.tint); wetFill(g, resample(pts, 3), C.ink, { seed: d.seed + 2 }); }, tone: (g) => { puff(g, 0, p.headY + p.headH + 4, 92, 34, [0, 0, 0], 0.45); puff(g, 0, 10, w * 1.3, p.bodyH * 0.35, [0, 0, 0], 0.25); } });
    }).draw(ctx);
    ctx.translate(0, -p.bodyH * 0.13); ctx.rotate(sin(this.t * 2.3) * 0.07 + S.wig.v * 0.2); this.tail(p.bodyH / 185).draw(ctx); ctx.restore();
    ctx.save(); ctx.translate(sway * -p.headY, p.headY + 6 - b * 4); ctx.rotate(sway * 1.5 + S.tilt.v * PI / 180);
    this.head().draw(ctx);
    for (const s of [-1, 1]) { const a = p.earA * d.earGap * PI / 180; ctx.save(); ctx.translate(sin(a) * 100 * s, -cos(a) * p.crown * 1.16); ctx.rotate(s * (0.42 + (s < 0 ? S.earL : S.earR).v)); ctx.scale(0.9, 0.86); this.part('earb' + s, () => { const R = p.earR; return bake({ shapes: [this.fur(spline(ellipse(0, 0, R * 0.96, R * 0.96)), 3, null, 7 + s)], base: C.ink, res: this.res, vol: 0.9, seed: d.seed + 4 + s }); }).draw(ctx); ctx.restore(); }
    ctx.restore();
  }
  poseNewborn(ctx, ground = true) { // 분홍 젤리빈. 눈은 감았고, 검은 무늬는 이제 막 비치기 시작
    const d = this.dna, t = this.t, C = this.C, sq = max(0, sin(t * 0.9)) ** 6, b = this.breath(0.55), skin = [251, 219, 207], ink = mixc(C.ink, skin, 0.12);
    const fuzz = (g, x0, x1, y0, y1, n, s) => { const r = rng(s); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()); g.strokeStyle = `rgba(255,253,249,${0.10 + r() * 0.22})`; g.lineWidth = 0.7 + r() * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + r() * 4, y + 4 + r() * 4); g.stroke(); } };
    const mk = (name, pts, base, paint, o = {}) => this.part('nb' + name, () => bake({ shapes: [furry(spline(pts, 1.8), { len: 1.6, seed: d.seed + 3, width: 8 })], base, res: this.res, vol: 0.8, line: 0.4, lineColor: [176, 116, 104], seed: d.seed + 80, strokes: 0.4, strokeLen: 6, paint, ...o }));
    if (ground) this.shade(ctx, 4, 0, 118, 16);
    const wig = (f, a) => sin(t * f) * a;
    ctx.save(); ctx.translate(82, -18); ctx.scale(0.8, 1); ctx.rotate(0.25 + wig(1.7, 0.12)); mk('tail', [[-8, -7], [14, -7], [27, -1], [14, 6], [-8, 8]], skin, (g) => fuzz(g, -8, 26, -8, 8, 40, 2)).draw(ctx); ctx.restore();
    const limbS = (key, x, y, rot, len, r, dark) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); mk(key, limbHull([[0, 0, r], [len, 2, r * 0.86]]), skin, (g) => { puff(g, len * 0.3, 0, len * 1.4, r * 2, ink, dark * 1.5); }, { tone: (g) => { for (const o of [-0.45, 0, 0.45]) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(len + r * 0.35, 2 + o * r); g.lineTo(len + r * 0.8, 2 + o * r * 1.2); g.stroke(); } } }).draw(ctx); ctx.restore(); };
    limbS('hl', 62, -15, 0.3 + wig(1.3, 0.12), 22, 12, 0.45);
    ctx.save(); ctx.scale(1 + b * 0.012, 1 + b * 0.05); mk('body', [[-50, -22], [-34, -58], [6, -72], [48, -66], [82, -36], [80, -6], [36, 1], [-40, 0]], skin, (g) => { puff(g, -14, -40, 36, 66, ink, 0.8); fuzz(g, -52, 96, -70, 0, 420, 5); }).draw(ctx); ctx.restore();
    limbS('fr', 6, -13, 0.45 + wig(1.9, 0.18), 20, 10, 0.5);
    ctx.save(); ctx.translate(-52, -44 - sq * 7 - b * 1.2); ctx.rotate(-0.08 + wig(1.1, 0.05) - sq * 0.1);
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 38, -32); ctx.scale(1.25, 1.25); ctx.rotate(s * 0.6 + (s < 0 ? this.S.earL : this.S.earR).v); mk('ear' + s, ellipse(0, 0, 10, 10.5), mixc(ink, skin, 0.1), null).draw(ctx); ctx.restore(); }
    mk('head', sym([[0, -43], [27, -39], [47, -17], [53, 10], [43, 33], [18, 43], [0, 44]]), skin, (g) => { for (const s of [-1, 1]) { g.save(); g.globalAlpha = 0.62; wetFill(g, spline(ellipse(s * 21, 7, 11, 14, -s * 0.55)), ink, { soft: 5, hair: 4, seed: 3 }); g.restore(); }; fuzz(g, -48, 48, -42, 10, 240, 7); puff(g, 0, 23, 22, 15, [255, 236, 228], 0.8); }).draw(ctx);
    ctx.lineCap = 'round'; ctx.strokeStyle = css([70, 48, 50], 0.95); ctx.lineWidth = 2.8; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 13, 6); ctx.quadraticCurveTo(s * 21, 12.5, s * 28, 8); ctx.stroke(); puff(ctx, s * 32, 21, 12, 8, C.blush, 0.5); }
    const op = sq; ctx.fillStyle = css([222, 146, 138]); ctx.beginPath(); ctx.ellipse(0, 16, 5.4, 3.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-1.8, 14.6, 1.8, 1.1, 0, 0, 7); ctx.fill();
    if (op > 0.08) { ctx.fillStyle = css([170, 78, 82]); ctx.beginPath(); ctx.ellipse(0, 27 + op * 2, 5 + op * 2, 1.5 + op * 6, 0, 0, 7); ctx.fill(); } else { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 25); ctx.quadraticCurveTo(-3, 29, 0, 26); ctx.quadraticCurveTo(3, 29, 6, 25); ctx.stroke(); }
    ctx.restore();
    limbS('fl', -78, -10, 2.75 + wig(2.1, 0.2), 16, 10, 0.5);
  }
}

// ---------- 도우미 ----------
export function fillPoly(g, poly) { g.beginPath(); poly.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); }
function tube(S) {
  const L = [], R = [], n = S.length; let a = 0;
  for (let i = 0; i < n; i++) { const A = S[max(0, i - 1)], B = S[min(n - 1, i + 1)]; a = Math.atan2(B[1] - A[1], B[0] - A[0]); const [x, y, r] = S[i]; L.push([x + sin(a) * r, y - cos(a) * r]); R.push([x - sin(a) * r, y + cos(a) * r]); }
  const cap = (q, a0) => Array.from({ length: 9 }, (_, i) => { const b = a0 + ((i + 1) / 10) * PI; return [q[0] + cos(b) * q[2], q[1] + sin(b) * q[2]]; });
  const s0 = Math.atan2(S[1][1] - S[0][1], S[1][0] - S[0][0]);
  return [...L, ...cap(S[n - 1], a - PI / 2), ...R.reverse(), ...cap(S[0], s0 + PI / 2)];
}
const limbHull = (sp) => { const h = tube(limb(sp)); return resample(h, 7); };
export function shadow(ctx, x, y, rx, ry, a = 0.3) { puff(ctx, x, y, rx * 1.12, ry * 1.5, [112, 124, 92], a * 1.3, 0, 0.25); }

function bamboo(panda, ctx, k) {
  const sp = panda.part('bamboo', () => {
    const st = [resample([[-4.5, -46], [4.5, -47], [5, 74], [-5, 74]], 2)], leaf = (x, y, a, L) => { const c = cos(a), s = sin(a); return spline([[0, 0], [L * 0.35, -L * 0.13], [L * 0.75, -L * 0.09], [L, 0], [L * 0.7, L * 0.08], [L * 0.3, L * 0.1]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), 1.5); };
    const shapes = [furry(st[0], { len: 0.3, seed: 2, wob: 0.8 }), leaf(3, 34, 0.55, 40), leaf(-3, 48, 2.5, 38), leaf(2, 66, 1.25, 44), leaf(0, 70, 2.0, 34)];
    return bake({ shapes, base: [150, 184, 108], res: panda.res, vol: 0.5, wash: 1.6, strokes: 0.5, seed: 5, line: 0, paint: (g) => { g.fillStyle = 'rgba(200,214,140,0.8)'; g.fillRect(-5, -47, 10, 120); g.fillStyle = 'rgba(96,132,70,0.75)'; for (const y of [-16, 22, 56]) g.fillRect(-6, y, 12, 2.4); } });
  });
  ctx.save(); ctx.scale(k, k); sp.draw(ctx); ctx.restore();
}
