// 갓난아기: 분홍 젤리빈. 검은 무늬는 이제 막 비치기 시작한다.
import { bake, css, ellipse, furry, lerp, mixc, puff, rng, spline, sym, wetFill, type Ctx, type Pt, type RGB } from '../paint';
import { definePose, place, sitFrame } from '../pose';
import { dab, limbHull, shadow } from '../parts';
import type { Panda } from '../panda';

const { sin, max } = Math;
interface NbOpts { base?: RGB; paint?: ((g: Ctx) => void) | null; tone?: (g: Ctx) => void }

export function drawNewborn(panda: Panda, ctx: Ctx, ground = false) {
  const d = panda.dna, t = panda.t, C = panda.parts.C, squeak = panda.squeak, sq = max(max(0, sin(t * 0.9)) ** 6, squeak), b = panda.breath(0.55), skin: RGB = [251, 219, 207], ink = mixc(C.ink, skin, 0.12), wide = 1 + 0.5 * panda.age;
  const fuzz = (g: Ctx, x0: number, x1: number, y0: number, y1: number, n: number, s: number) => { const r = rng(s); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()); g.strokeStyle = `rgba(255,253,249,${0.10 + r() * 0.22})`; g.lineWidth = 0.7 + r() * 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5 + r() * 4, y + 4 + r() * 4); g.stroke(); } };
  const mk = (name: string, pts: Pt[], o: NbOpts = {}) => panda.parts.get('nb' + name, () => bake({ shapes: [furry(spline(pts, 1.8), { len: 1.6, seed: d.seed + 3, width: 8 })], base: o.base ?? skin, res: panda.parts.res, vol: 0.8, line: 0.4, lineColor: [176, 116, 104], seed: d.seed + 80, strokes: 0.4, strokeLen: 6, paint: o.paint, tone: o.tone }));
  if (ground) shadow(ctx, 4, 0, 118, 16);
  const wig = (f: number, a: number) => sin(t * f) * a * (1 + squeak);
  ctx.save(); ctx.translate(82, -18); ctx.scale(0.8, 1); ctx.rotate(0.25 + wig(1.7, 0.12)); mk('tail', [[-8, -7], [14, -7], [27, -1], [14, 6], [-8, 8]], { paint: (g) => fuzz(g, -8, 26, -8, 8, 40, 2) }).draw(ctx); ctx.restore();
  const limbS = (key: string, x: number, y: number, rot: number, len: number, r: number, dark: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); mk(key, limbHull([[0, 0, r], [len, 2, r * 0.86]]), { paint: (g) => { puff(g, len * 0.3, 0, len * 1.4, r * 2, ink, dark * 1.5 * wide); }, tone: (g) => { for (const o of [-0.45, 0, 0.45]) { g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(len + r * 0.35, 2 + o * r); g.lineTo(len + r * 0.8, 2 + o * r * 1.2); g.stroke(); } } }).draw(ctx); ctx.restore(); };
  limbS('hl', 62, -15, 0.3 + wig(1.3, 0.12), 22, 12, 0.45);
  ctx.save(); ctx.scale(1 + b * 0.012, 1 + b * 0.05); mk('body', [[-50, -22], [-34, -58], [6, -72], [48, -66], [82, -36], [80, -6], [36, 1], [-40, 0]], { paint: (g) => { puff(g, -14, -40, 36, 66, ink, 0.8 * wide); fuzz(g, -52, 96, -70, 0, 420, 5); } }).draw(ctx); ctx.restore();
  limbS('fr', 6, -13, 0.45 + wig(1.9, 0.18), 20, 10, 0.5);
  ctx.save(); ctx.translate(-52, -44 - sq * 7 - b * 1.2); ctx.rotate(-0.08 + wig(1.1, 0.05) - sq * 0.1);
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 38, -32); ctx.scale(1.25, 1.25); ctx.rotate(s * 0.6 + (s < 0 ? panda.S.earL : panda.S.earR).v); mk('ear' + s, ellipse(0, 0, 10, 10.5), { base: mixc(ink, skin, 0.1) }).draw(ctx); ctx.restore(); }
  mk('head', sym([[0, -43], [27, -39], [47, -17], [53, 10], [43, 33], [18, 43], [0, 44]]), { paint: (g) => { for (const s of [-1, 1]) { g.save(); g.globalAlpha = Math.min(0.92, 0.62 * wide); wetFill(g, spline(ellipse(s * 21, 7, 11, 14, -s * 0.55)), ink, { soft: 5, hair: 4, seed: 3 }); g.restore(); } fuzz(g, -48, 48, -42, 10, 240, 7); puff(g, 0, 23, 22, 15, [255, 236, 228], 0.8); } }).draw(ctx);
  ctx.lineCap = 'round'; ctx.strokeStyle = css([70, 48, 50], 0.95); ctx.lineWidth = 2.8;
  for (const s of [-1, 1]) {
    if (panda.age >= 0.25 && panda.blink < 0.5) { // 눈을 뜬 뒤: 작고 까만 눈
      ctx.fillStyle = css([52, 36, 38]); ctx.beginPath(); ctx.ellipse(s * 21, 8, 5.6, 6.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,253,248,.95)'; ctx.beginPath(); ctx.arc(s * 21 - 1.7, 5.8, 2.1, 0, 7); ctx.fill();
    } else { ctx.beginPath(); ctx.moveTo(s * 13, 6); ctx.quadraticCurveTo(s * 21, 12.5, s * 28, 8); ctx.stroke(); }
    dab(ctx, s * 32, 21, 12, 8, C.blush, 0.5);
  }
  ctx.fillStyle = css([222, 146, 138]); ctx.beginPath(); ctx.ellipse(0, 16, 5.4, 3.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-1.8, 14.6, 1.8, 1.1, 0, 0, 7); ctx.fill();
  if (sq > 0.08) { ctx.fillStyle = css([170, 78, 82]); ctx.beginPath(); ctx.ellipse(0, 27 + sq * 2, 5 + sq * 2, 1.5 + sq * 6, 0, 0, 7); ctx.fill(); } else { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 25); ctx.quadraticCurveTo(-3, 29, 0, 26); ctx.quadraticCurveTo(3, 29, 6, 25); ctx.stroke(); }
  ctx.restore();
  limbS('fl', -78, -10, 2.75 + wig(2.1, 0.2), 16, 10, 0.5);
}

/** 바닥에 누운 갓난아기. 나이가 0.5보다 어리면 다른 포즈 대신 언제나 이 포즈를 쓴다 */
definePose({ id: 'newborn', view: 'side', fits: (a) => a < 0.5, frame: (k) => ({ shade: [4, 118, 16], places: [place('newborn', { draw: (ctx) => drawNewborn(k.panda, ctx) })] }) });

/** 엄마가 갓난아기를 품에 안기. panda.babies 에 아기 Panda 를 넣는다(1~2마리) */
definePose({
  id: 'cradle', view: 'front', expr: 'tender', fits: (a) => a >= 2.8,
  frame(k) {
    const { p, t } = k, a = p.armS, R = p.armR, b = k.breath(), up = -b * p.bodyH * 0.02, sway = sin(t * 0.7) * 0.012, hx = sway * -p.headY, kids = k.panda.babies, two = kids.length > 1;
    const mid = kids.map((q, i) => place('baby' + i, { draw: (ctx) => drawNewborn(q, ctx) }, two ? (i ? 50 : -46) : 14, p.shY * 0.5 + up * 0.7 + (two ? (i ? 4 : -8) : 0), -0.12 + sin(t * 0.7 + i) * 0.03, (two && !i ? -1 : 1) * (two ? 0.58 : 0.78), two ? 0.58 : 0.78));
    const arm = (q: number) => place(q < 0 ? 'handL' : 'handR', k.parts.limb('cradle', [[-2 * a, 14 * a, R], [20 * a, 62 * a, R * 1.03], [4 * a, 104 * a, R * 0.96], [-40 * a, 114 * a, R * 0.9]], 41, { paw: true }), q * p.shX + hx * 0.7, p.shY + up, sin(t * 0.7) * 0.02, q, 1);
    return sitFrame(k, { armL: null, armR: null, hrot: sin(t * 0.7) * 0.02, front: [...mid, arm(-1), arm(1)] });
  },
});
