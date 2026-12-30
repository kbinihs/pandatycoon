// head.ts — 얼굴 그리기. 눈과 입은 매 프레임 붓으로 그리고 나머지는 구운 그림을 얹는다.
import { clamp, css, mixc, type Ctx, type RGB } from './paint';
import { dab } from './parts';
import type { Expr } from './expressions';
import type { HeadSpec, Jaw } from './frame';
import type { Panda } from './panda';

const { sin, cos, PI, abs, max, min } = Math;

/** 눈동자 아래쪽의 밤색 빛. 크기 1짜리로 한 번만 그려 두고 늘려 쓴다 */
let irisArt: HTMLCanvasElement | null = null;
function iris() {
  if (irisArt) return irisArt; const S = 64, c = (irisArt = Object.assign(document.createElement('canvas'), { width: S * 2, height: S * 2 })), g = c.getContext('2d')!; g.translate(S, S); g.scale(S, S / 1.08);
  const gr = g.createRadialGradient(0, 0.75, 0, 0, 0.55, 0.95); gr.addColorStop(0, 'rgba(158,100,72,0.95)'); gr.addColorStop(1, 'rgba(120,70,52,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 0.92, 1.08 * 0.92, 0, 0, 7); g.fill(); return c;
}
function eye(q: Panda, g: Ctx, s: number, E: Expr) {
  const p = q.parts.m, dk: RGB = [40, 28, 29], R = p.eyeR * E.pupil, bl = 1 - q.blink;
  const open = clamp(E.open, 0, 1.15) * bl, sm = clamp(E.smile);
  g.lineCap = g.lineJoin = 'round';
  const arc = (dir: number) => { // 감은 눈 / 눈웃음: 먹선 + 밝은 아랫선
    const w = R * 1.12, h = R * 0.72 * dir, y0 = dir < 0 ? R * 0.28 : -R * 0.08;
    const stroke = (oy: number, lw: number, c: string) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(-w, oy + y0); g.quadraticCurveTo(0, oy + h * 1.9 + y0, w, oy + y0); g.stroke(); };
    stroke(R * 0.2, R * 0.5, 'rgba(255,226,208,0.30)'); stroke(0, R * 0.4, css(dk));
  };
  if (sm > 0.5) return arc(-1);
  if (open < 0.14 || q.blink > 0.42) return arc(1);
  g.save();
  dab(g, 0, R * 0.2, R * 1.75, R * 1.7 * min(1, open + 0.2), [255, 226, 210], 0.34, 0.45); // 부드러운 눈가: 어두운 무늬 위에서 눈이 떠 보이게
  const top = -R * 1.05 * (2 * min(1, open) - 1), slope = (E.lid - (E.lid < 0.2 ? 0.55 * q.blink : 0)) * R * 0.62 * -s; // 깜빡일 때 바깥쪽이 먼저 내려와야 순해 보인다
  if (open < 1) { g.beginPath(); g.moveTo(-R * 1.6, top - slope); g.quadraticCurveTo(0, top - (open > 0.95 ? R * 1.2 : R * 0.62 * (1 - max(0, 1 - open / 0.7) * 3.4)), R * 1.6, top + slope); g.lineTo(R * 1.6, R * 2); g.lineTo(-R * 1.6, R * 2); g.closePath(); g.clip(); }
  const rx = R, ry = R * 1.08 * (E.open > 1 ? 1.04 : 1);
  g.fillStyle = css(dk); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
  g.drawImage(iris(), -rx, -ry, rx * 2, ry * 2);
  const lx = E.lx * R * 0.28, ly = E.ly * R * 0.24, tw = 1 + 0.05 * sin(q.t * 2.1);
  g.fillStyle = 'rgba(255,253,248,0.97)'; g.beginPath(); g.ellipse(-R * 0.30 + lx, -R * 0.36 + ly, R * 0.35 * tw, R * 0.40 * tw, -0.3, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,240,226,0.8)'; g.beginPath(); g.arc(R * 0.36 + lx, R * 0.38 + ly, R * 0.15, 0, 7); g.fill();
  g.restore();
  if (open < 0.9) {
    if (open < 0.7) { const k = 1 - open / 0.7; g.fillStyle = css(mixc(q.parts.C.ink, [196, 160, 148], 0.42), 0.35 + 0.6 * min(1, k * 2.5)); g.beginPath(); g.moveTo(-R * 1.12, top - slope * 0.7 + R * 0.02); g.bezierCurveTo(-R * 1.05, top - R * 1.35, R * 1.05, top - R * 1.35, R * 1.12, top + slope * 0.7 + R * 0.02); g.quadraticCurveTo(0, top - R * 0.62 * (1 - k * 3.4), -R * 1.12, top - slope * 0.7 + R * 0.02); g.fill(); }
    g.strokeStyle = css(dk, 0.95); g.lineWidth = R * 0.3; g.beginPath(); const xx = R * 1.12; g.moveTo(-xx, top - slope * 0.7 + R * 0.02); g.quadraticCurveTo(0, top - R * 0.62 * (1 - max(0, 1 - open / 0.7) * 3.4), xx, top + slope * 0.7 + R * 0.02); g.stroke();
  }
}

function mouth(q: Panda, g: Ctx, E: Expr, jaw: Jaw) {
  const p = q.parts.m, w = p.muzW * 0.36, dk: RGB = [92, 62, 60], gape = clamp(E.gape + jaw.open, 0, 1.4), m = E.mouth;
  g.lineCap = g.lineJoin = 'round';
  const y = p.mouthY + jaw.y, up = p.noseW * 0.62;
  if (gape > 0.2 && m < 0.12) { // 동그란 입: 하품·깜짝
    const rw = w * (0.34 + 0.22 * gape), rh = p.muzH * 0.42 * gape + 2, cy = y + rh * 0.75; g.strokeStyle = css(dk, 0.82); g.lineWidth = 2.5; g.beginPath(); g.moveTo(jaw.x * 0.3, up); g.lineTo(0, y); g.stroke();
    g.fillStyle = css([122, 58, 62], 0.95); g.beginPath(); g.ellipse(0, cy, rw, rh, 0, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = css(q.parts.C.tongue); g.beginPath(); g.ellipse(0, cy + rh * 0.7, rw * 0.75, rh * 0.6, 0, 0, 7); g.fill(); g.restore(); return;
  }
  if (gape > 0.08) {
    const ww = w * (0.45 + 0.42 * clamp(m)), hh = p.muzH * 0.78 * gape;
    g.fillStyle = css([122, 58, 62], 0.95); g.beginPath(); g.moveTo(-ww, y + 0.5); g.quadraticCurveTo(-ww * 0.4, y + 2.6, 0, y); g.quadraticCurveTo(ww * 0.4, y + 2.6, ww, y + 0.5); g.bezierCurveTo(ww * 0.95, y + hh * 1.1, ww * 0.4, y + hh * 1.32, 0, y + hh * 1.32); g.bezierCurveTo(-ww * 0.4, y + hh * 1.32, -ww * 0.95, y + hh * 1.1, -ww, y + 0.5); g.fill();
    g.save(); g.clip(); g.fillStyle = css(q.parts.C.tongue); g.beginPath(); g.ellipse(0, y + hh * 1.22, ww * 0.72, hh * 0.62, 0, 0, 7); g.fill(); g.restore();
  }
  g.strokeStyle = css(dk, 0.82); g.lineWidth = 2.5; g.beginPath(); g.moveTo(jaw.x * 0.3, up); g.lineTo(jaw.x * 0.5, y); g.stroke();
  g.lineWidth = 2.7; const c = m * 5.4;
  g.beginPath(); g.moveTo(-w + jaw.x, y - c * 0.35); g.quadraticCurveTo(-w * 0.55 + jaw.x, y + c, jaw.x * 0.5, y); g.quadraticCurveTo(w * 0.55 + jaw.x, y + c, w + jaw.x, y - c * 0.35); g.stroke();
}

/** 원점(목 위 머리 중심)에 머리를 그린다. 위치와 회전은 부르는 쪽이 정한다 */
export function drawHead(q: Panda, ctx: Ctx, h: HeadSpec) {
  const parts = q.parts, p = parts.m, d = q.dna, E = q.Ev, S = q.S, jaw = h.jaw;
  const yw = clamp(E.yaw + S.yaw.v + h.yaw, -1.2, 1.2), pt = clamp(E.pitch + S.pitch.v + h.pitch, -1, 1.45), pk = E.puff;
  ctx.save(); ctx.scale(1 / h.sq, h.sq);
  if (h.back) {
    parts.head().draw(ctx);
    for (const s of [-1, 1]) { const a = p.earA * d.earGap * PI / 180; ctx.save(); ctx.translate(sin(a) * 100 * s, -cos(a) * p.crown * 1.16); ctx.rotate(s * (0.42 + (s < 0 ? S.earL : S.earR).v)); ctx.scale(0.9, 0.86); parts.earBack(s).draw(ctx); ctx.restore(); }
    ctx.restore(); return;
  }
  for (const s of [-1, 1]) { // 귀: 고개 반대쪽으로 살짝 시차
    const a = p.earA * d.earGap * PI / 180, ww = 100 * (1 + 0.075 * d.faceWide), er = (s < 0 ? S.earL : S.earR).v;
    ctx.save(); ctx.translate(sin(a) * ww * s - yw * 9, -cos(a) * p.crown * 1.2 + pt * 7 - E.ear * 2.5); ctx.rotate(s * (0.42 - E.ear * 0.16 + er)); ctx.scale(1 - abs(yw) * 0.06 + s * yw * 0.05, 1 - pt * 0.06 + min(0, E.ear) * 0.1); parts.ear(s).draw(ctx); ctx.restore();
  }
  ctx.save(); ctx.scale(1 + pk * 0.035 + jaw.y * 0.0028, 1 - pk * 0.012 - jaw.y * 0.0018); parts.head().draw(ctx); ctx.restore();
  const fx = yw * 15, fy = pt * 9, mx = fx * 1.28 + jaw.x * 0.4, my = p.noseY + fy * 1.2;
  ctx.save(); ctx.translate(mx, my + p.muzH * 0.42 + jaw.y * 0.5); parts.muzzle().draw(ctx); ctx.restore();
  for (const s of [-1, 1]) dab(ctx, s * (p.eyeX + 27) * (1 + 0.04 * d.faceWide) + fx * 0.8, p.noseY + 12 + fy * 0.8 - E.smile * 3, 21 + pk * 5, 14 + pk * 4, parts.C.blush, 0.34 * E.blush * (0.45 + d.blush * 0.75));
  for (const s of [-1, 1]) {
    const far = 1 - 0.13 * max(0, s * yw), ex = s * p.eyeX * (1 + 0.05 * d.faceWide) * (1 - 0.08 * s * yw) + fx, ey = p.eyeY + fy;
    ctx.save(); ctx.translate(ex, ey); ctx.scale(far, 1); ctx.save(); ctx.scale(s, 1); parts.patch().draw(ctx); ctx.restore();
    ctx.translate(-s * 2.2 + E.lx * p.eyeR * 0.36, -1 + E.ly * p.eyeR * 0.3); eye(q, ctx, s, E); ctx.restore();
  }
  ctx.save(); ctx.translate(mx - jaw.x * 0.2, my); mouth(q, ctx, E, jaw); ctx.translate(0, jaw.y * -0.12); parts.nose().draw(ctx); ctx.restore();
  if (h.bite) { ctx.save(); ctx.translate(mx + h.bite.x, my + p.mouthY + h.bite.y); ctx.rotate(h.bite.rot); ctx.scale(h.bite.k, h.bite.k); h.bite.art.draw(ctx); ctx.restore(); }
  ctx.restore();
}
