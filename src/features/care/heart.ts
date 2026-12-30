// heart.ts — 청진기. 가슴에 대면 두근두근이 보이고, 늘 "튼튼해요" 도장이 찍힌다.
import { bus, CARE, clamp, css, PRIO, prop, smooth, type Actor, type Ctx, type Script, type World } from '../../kit';
import { frontLine } from '../food/place';
import { drawStamp } from './art';
import { beats } from './rules';

interface Listen { a: Actor; t: number; /** 댄 정도 0~1 */ on: number; /** 이번 박자 0~1 */ ph: number; rate: number; n: number; stamp: number; off: boolean }
export class Hearing {
  private now: Listen | null = null;
  constructor(private w: World) { w.onTick((dt) => this.tick(dt)); w.onDraw('over', (g) => this.draw(g)); }
  ask(a: Actor) {
    a.panda.perk(); bus.emit('sfx', { name: 'pop', panda: a.id }); if (this.now && !this.now.off) { if (this.now.a === a) return; this.now.a.brain.stop(); } const babies = a.panda.babies.length ? this.w.actors.filter((b) => b.carrier === a) : [];
    if (babies.length) { a.brain.stop(); a.brain.rest(9); a.express('tender', 5); a = babies[(Math.random() * babies.length) | 0]; } if (!a.newborn) a.release(); void a.brain.perform('check', this.run(a), PRIO.asked);
  }
  private *run(a: Actor): Script {
    const q: Listen = { a, t: 0, on: 0, ph: 0, rate: beats(a.age) / 60, n: 0, stamp: 0, off: false }, base = q.rate, w = this.w; let done = false;
    const beatsTo = function* (n: number, step?: (u: number) => void): Script { while (q.n < n) { yield; step?.(q.n / CARE.listen); } };
    try {
      if (a.newborn) { this.now = q; yield* beatsTo(CARE.listen + 2, () => { a.panda.squeak = 0.12; }); }
      else if (a.asleep) { this.now = q; q.rate *= 0.75; yield* beatsTo(CARE.listen - 1); }
      else {
        const line = frontLine(w); if (a.y > line + 6) yield* a.walkTo(a.x, line, { run: 0.4 }); if (a.panda.pose !== 'sit') yield* a.pose('sit', { sec: 0.35 });
        if (a.id === 'gom') { a.express('surprised', 1.4); yield* a.pose('held', { sec: 0.35 }); yield* a.wait(0.4); } this.now = q;
        if (a.id === 'dad') { yield* a.wait(0.35); a.express('surprised', 0.7); a.panda.hop = 0; a.panda.S.jelly.d -= 2.2; a.say('surprise', 1); a.panda.perk(); yield* a.wait(0.8); yield* a.pose('care-chest', { sec: 0.4 }); a.express('cheery', 6); yield* beatsTo(CARE.listen, () => { a.panda.S.jelly.d += Math.sin(q.t * 26) * 0.05; }); } // 앗 차가워!
        else if (a.id === 'mom') { yield* a.pose('care-chest', { sec: 0.6 }); a.express('soothed', 7); yield* beatsTo(CARE.listen); }
        else if (a.id === 'first') { yield* a.pose('care-chest', { sec: 0.35 }); a.express('cheery', 2.5); a.panda.lookAt(0, 0.1, 5); yield* beatsTo(CARE.listen + 3, (u) => { q.rate = base * (1 + u * 0.55); if (u > 0.55) a.express('shy', 0.6); }); a.hearts(3); } // 사육사가 가까이 오면 빨라진다
        else if (a.id === 'gom') { q.rate = base * 1.5; yield* beatsTo(3); yield* a.pose('sit', { sec: 0.5 }); a.express('curious', 1.6); yield* beatsTo(CARE.listen + 2, (u) => { q.rate = base * (1.5 - 0.6 * clamp(u)); if (u > 0.7) a.express('soothed', 0.6); }); } // 떨다가 천천히 가라앉는다
        else { a.express('happy', 6); q.rate = base * 1.25; let k = 0; yield* beatsTo(CARE.listen + 3, () => { if (q.n > k) { k = q.n; a.panda.S.wig.d += 22 * (k % 2 ? 1 : -1); a.panda.S.jelly.d += 1; a.panda.S.tilt.t = k % 2 ? 9 : -9; } a.panda.hop = Math.max(0, Math.sin(q.ph * Math.PI)) * 6; }); a.panda.hop = 0; } // 박자에 맞춰 들썩들썩
      }
      q.off = true; q.stamp = 0.001; yield* a.wait(0.24); bus.emit('sfx', { name: 'stamp', panda: a.id }); a.panda.S.jelly.d += 1.1; bus.emit('checked', { panda: a.id }); done = true; w.fx.burst('spark', a.x + 60 * a.k, a.y - 60 * a.k, { n: 5, k: 0.7, spread: 110, stagger: 0.02 });
      if (a.newborn) { a.panda.react('squeak'); yield* a.wait(1.6); } else if (!a.asleep) { yield* a.pose(a.id === 'mom' ? 'sit' : a.id === 'gom' ? 'giggle' : a.id === 'dad' ? 'pat' : 'cheer', { sec: 0.3 }); a.express('happy', 2.4); yield* a.wait(1.5); yield* a.pose('sit', { sec: 0.35 }); yield* a.wait(0.5); } else yield* a.wait(1.5);
    } finally { q.off = true; if (!done && this.now === q) this.now = null; if (!a.newborn) a.panda.hop = 0; }
  }
  private tick(dt: number) {
    const q = this.now; if (!q) return; q.t += dt; q.on = clamp(q.on + (q.off ? -dt : dt) * 4); if (q.stamp) { q.stamp += dt; if (q.stamp > 3.4) { this.now = null; return; } } if (q.off) return;
    if (q.on >= 1) { q.ph += dt * q.rate; if (q.ph >= 1) { q.ph -= 1; q.n++; bus.emit('sfx', { name: 'heartbeat', panda: q.a.id }); q.a.panda.S.jelly.d += 0.28; } }
  }
  /** 가슴 자리 */
  private chest(a: Actor) { const s = a.panda.scale * a.k; if (a.newborn) return { x: a.x - (a.dir > 0 ? 1 : -1) * 6 * s, y: a.y - 44 * s, s: s * 0.9 }; if (a.asleep || a.panda.lying) return { x: a.x + 20 * a.dir * s, y: a.y - 80 * s, s }; const h = a.head; return { x: a.x + (h.x - a.x) * 0.4, y: h.y + (a.y - a.lift - h.y) * 0.56, s }; }
  private draw(g: Ctx) {
    const q = this.now; if (!q) return; const a = q.a, c = this.chest(a), cam = this.w.camera, e = smooth(0, 1, q.on);
    if (e > 0) {
      const beat = Math.exp(-q.ph * 5) * (q.n ? 1 : 0), R = 15 * (0.8 + 0.35 * c.s), end = { x: cam.x + (c.x - cam.x) * 0.4 + 40, y: frontLine(this.w) + 60 };
      for (const u of [q.ph, q.ph + 0.45]) if (q.n && u < 1.2) { const r = R + u * 62; g.strokeStyle = `rgba(234,120,104,${0.5 * Math.max(0, 1 - u / 1.2) * e})`; g.lineWidth = 5 * (1 - u / 1.3); g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.stroke(); }
      g.save(); g.globalAlpha = e; g.lineCap = 'round'; for (const [lw, col] of [[8, [92, 118, 136]], [5, [142, 178, 198]]] as [number, [number, number, number]][]) { g.strokeStyle = css(col); g.lineWidth = lw; g.beginPath(); g.moveTo(c.x, c.y + R * 0.6); g.bezierCurveTo(c.x + 6, c.y + 90, end.x - 50, end.y - 90, end.x, end.y); g.stroke(); }
      const z = (1.5 - 0.5 * e) * (1 + beat * 0.12); g.translate(c.x, c.y); g.scale(z, z); g.fillStyle = css([92, 118, 136]); g.beginPath(); g.arc(0, 0, R + 2.4, 0, 7); g.fill(); g.fillStyle = css([252, 244, 226]); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); prop(g, 'heart', 0, -0.5, (R / 15) * (0.72 + beat * 0.3)); g.restore();
      if (q.n) { const side = c.x > cam.x + 60 ? -1 : 1; g.save(); g.globalAlpha = e; g.font = `${25 + beat * 7}px Jua, sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#fffdf6'; g.fillStyle = 'rgb(214,98,84)'; const odd = q.n % 2, x = c.x + side * (a.width * 0.5 + 26), y = c.y - 10 + odd * 24; g.strokeText('두근', x, y); g.fillText('두근', x, y); g.restore(); }
    }
    if (q.stamp) { const u = q.stamp, k = (u < 0.24 ? 2.3 - 1.3 * (u / 0.24) ** 2 : 1 - 0.08 * Math.exp(-(u - 0.24) * 14) * Math.cos((u - 0.24) * 40)) * 0.98, side = c.x > cam.x + 50 ? -1 : 1, x = c.x + side * Math.min(a.width * 0.36, 78), y = Math.min(a.y - 34, c.y + 40); g.save(); g.globalAlpha = Math.min(1, u * 6) * (1 - smooth(2.8, 3.4, u)); g.translate(clamp(x, cam.x - cam.viewW / 2 + 72, cam.x + cam.viewW / 2 - 72), y); g.rotate(-0.16); g.scale(k, k); g.fillStyle = 'rgba(255,252,244,.82)'; g.beginPath(); g.ellipse(0, 0, 62, 42, 0, 0, 7); g.fill(); drawStamp(g); g.restore(); }
  }
}
