// comb.ts — 빗질. 문지르거나 톡톡 누르면 조금씩 보송해지고, 다 빗으면 털이 몽실몽실 부푼다.
import { bus, CARE, clamp, HAND, josa, ui, type Actor, type Ctx, type PandaId, type Touch, type World } from '../../kit';
import { bake, ellipse, furry, resample } from '../../panda/paint';
import type { Panda } from '../../panda/panda';
import { drawCombTool } from './art';

interface Coat { n: number; /** 보송함이 남은 시간 */ left: number; k: number; spark: number; /** 원래 몸집 */ body: { p: Panda; scale: number } | null }
export class Combing {
  private coats = new Map<PandaId, Coat>(); private a: Actor | null = null; private lx = 0; private ly = 0; private px = 0; private at: { x: number; y: number; t: number; swing: number } | null = null; private rub = false; private told = false;
  constructor(private w: World) { bus.on('dayStarted', () => { for (const c of this.coats.values()) c.n = c.left = 0; }); /* 새 아침이면 다시 빗을 수 있다 */ w.onTick((dt) => this.tick(dt)); w.onDraw('over', (g) => this.draw(g)); }
  private coat(a: Actor) { let c = this.coats.get(a.id); if (!c) this.coats.set(a.id, (c = { n: 0, left: 0, k: 0, spark: 0, body: null })); return c; }
  down(a: Actor, t: Touch) { this.a = a; this.lx = t.sx; this.ly = t.sy; this.px = 0; this.rub = false; a.panda.perk(); if (!a.asleep) { a.attend(2.2); a.lookAt(t.x, t.y, 1); } this.at = { x: t.x, y: t.y, t: 0.7, swing: 0 }; }
  move(t: Touch) {
    const a = this.a; if (!a) return; const dx = t.sx - this.lx; if (t.moved > 10) this.rub = true; const old = this.at; this.at = { x: t.x, y: t.y, t: 0.5, swing: clamp((old?.swing ?? 0) * 0.8 + dx * 0.012, -0.5, 0.5) }; let d = 0; for (const p of t.path) { if (a.hit(p.x, p.y, 34)) d += Math.min(HAND.rubStep, Math.hypot(p.sx - this.lx, p.sy - this.ly)); this.lx = p.sx; this.ly = p.sy; } if (!this.rub || !d) return; // 느린 화면에서는 여러 움직임이 한 번에 온다
    const h = a.head; a.panda.stroke(clamp((t.x - h.x) / (90 * a.k), -1, 1), clamp((t.y - h.y) / (90 * a.k), -1, 1), a.id === 'hu'); a.attend(2); this.px += d; while (this.px > CARE.combPx) { this.px -= CARE.combPx; this.stroke(a, t.x, t.y); }
  }
  up() { const a = this.a; if (a && !this.rub && this.at) { this.at.t = 0.7; this.stroke(a, this.at.x, this.at.y); a.panda.stroke(0.3, 0.1); } this.a = null; }
  /** 빗질 한 번. 갈수록 표정이 풀린다 */
  private stroke(a: Actor, x: number, y: number) {
    const c = this.coat(a); bus.emit('sfx', { name: 'brush', panda: a.id }); this.w.fx.burst('care-tuft', x, y, { n: 2, k: 0.34, spread: 40, rise: 46, life: 1.3, stagger: 0.05 }); if (c.left > 0) { c.left = CARE.fluffy; a.express('soothed', 1.8); if (Math.random() < 0.4) a.hearts(1, 0.5); return; } c.n++;
    if (a.newborn) a.panda.react('squeak'); else if (a.asleep) { if (c.n === 1) a.panda.react('mumble'); } else {
      const face = { mom: ['composed', 'tender', 'soothed', 'bliss', 'bliss'], dad: ['happy', 'happy', 'bliss', 'bliss', 'bliss'], first: ['cheery', 'happy', 'cheery', 'bliss', 'bliss'], gom: ['surprised', 'curious', 'shy', 'soothed', 'bliss'], hu: ['surprised', 'happy', 'happy', 'happy', 'bliss'] } as const; a.express(face[a.id][Math.min(c.n, 5) - 1], 2.6);
      if (a.id === 'dad') { a.panda.S.leg.d += 16; a.panda.S.wig.d += 26; if (c.n > 1) a.panda.S.jelly.d += 0.5; } // 시원해서 발이 저절로 까딱까딱
      else if (a.id === 'hu') { a.panda.react('wiggle'); a.panda.S.wig.d += 20; } else if (a.id === 'gom' && c.n < 3) a.panda.S.jelly.d -= 0.7; // 움찔
      else if (a.id === 'first' && c.n === 3) a.say('heart', 1.6); if (c.n > 2 && a.id !== 'hu') bus.emit('sfx', { name: 'purr', panda: a.id }); }
    if (c.n >= CARE.combs) this.done(a, c); else if (!this.told) { this.told = true; ui.say('슥슥 더 빗어 주세요', 2.4); }
  }
  private done(a: Actor, c: Coat) {
    c.n = 0; c.left = CARE.fluffy; c.spark = 0; a.panda.S.jelly.d -= 2.4; const h = a.head; this.w.fx.burst('spark', h.x, h.y, { n: 10, k: 0.95, spread: a.width * 1.1, rise: 46, stagger: 0.03 }); this.w.fx.burst('care-tuft', h.x, h.y, { n: 6, k: 0.45, spread: a.width, rise: 40, life: 1.8 }); bus.emit('sfx', { name: 'found', panda: a.id }); bus.emit('brushed', { panda: a.id }); ui.say(`${josa(a.rec.name, '이/가')} 보송보송해졌어요`, 2.8);
    if (!a.newborn && !a.asleep) { a.hearts(3); a.attend(3.4); setTimeout(() => { a.express('happy', 2.4); a.panda.react({ mom: 'nod', dad: 'wiggle', first: 'cheer', gom: 'giggle', hu: 'wiggle' }[a.id]); }, 500); }
  }
  private tick(dt: number) {
    if (this.at && !this.a && (this.at.t -= dt) <= 0) this.at = null;
    for (const [id, c] of this.coats) {
      const a = this.w.actor(id); if (!a) continue; c.left = Math.max(0, c.left - dt); c.k += ((c.left > 0 ? 1 : (c.n / CARE.combs) * 0.45) - c.k) * Math.min(1, dt * (c.left > 0 ? 7 : 2.5)); if (!this.a && c.left <= 0 && c.n && Math.random() < dt * 0.02) c.n--;
      if (c.body?.p !== a.panda) c.body = { p: a.panda, scale: a.panda.parts.m.scale }; a.panda.parts.m.scale = c.body.scale * (1 + CARE.puff * c.k); // 털이 부푼 만큼 살짝 크게
      if (c.left > 0 && (c.spark -= dt) < 0 && !a.hidden) { c.spark = 1.6 + Math.random() * 1.6; const h = a.head; this.w.fx.burst('spark', h.x + (Math.random() - 0.5) * a.width, h.y + Math.random() * 60 * a.k, { n: 1, k: 0.6, spread: 4, rise: 14 }); }
    }
  }
  /** 얼굴 둘레의 솜털. 머리 바로 뒤에 깔린다 */
  halo(g: Ctx, a: Actor) {
    const c = this.coats.get(a.id); if (!c || c.k < 0.08 || a.hidden || a.carrier || a.newborn) return; const h = a.head, r = h.r / 100, s = a.panda.parts.get('fluff', () => bake({ shapes: [furry(resample(ellipse(0, 0, 108, 92), 2.4), { len: 17, width: 15, wob: 1.4, seed: 5 })], base: a.panda.parts.C.white, res: a.panda.parts.res, vol: 0.25, line: 0.3, seed: 4 }));
    g.save(); g.globalAlpha = clamp(c.k * 1.2); g.translate(h.x, h.y + 6 * r); const q = r * (0.93 + 0.1 * c.k); g.scale(q, q); s.draw(g); g.restore();
  }
  private draw(g: Ctx) { const q = this.at; if (!q) return; const wob = this.a && !this.rub ? 0 : this.a ? q.swing : Math.sin(q.t * 18) * 0.25, k = 0.8; g.save(); g.globalAlpha = this.a ? 1 : clamp(q.t * 4); g.translate(q.x + (this.a ? 0 : Math.sin(q.t * 9) * 12), q.y - 6); g.rotate(-0.25 + wob); g.scale(k, k); drawCombTool(g); g.restore(); }
}
