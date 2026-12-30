// bubbles.ts — 비눗방울. 누른 자리에서 올라가고, 판다들이 저마다의 방식으로 잡으려 한다.
import { clamp, PLAY, PRIO, rand, type Actor, type Ctx, type Entity, type Script, type World } from '../../kit';
import { setCue } from '../../panda/poses/play-cue';
import { soapBubble } from './art';
import { canPlay, joy, sfx } from './share';

export class Soap implements Entity {
  gone = false; sortY = 5000; t = 0; private seed = rand(0, 6); private vx = rand(-26, 26); private vy = rand(22, 40); /** 끌려가는 곳(판다의 코, 두 손 사이) */ lure: (() => { x: number; y: number }) | null = null;
  constructor(public x: number, public y: number, readonly size: number, delay: number, readonly life: number) { this.t = -delay; }
  get alive() { return this.t > 0.25 && !this.gone; }
  update(dt: number, w: World) {
    this.t += dt; if (this.t < 0) return; const l = this.lure?.(), wob = Math.sin(this.t * 1.7 + this.seed);
    if (l) { const k = 1 - Math.exp(-dt * 3.4); this.x += (l.x - this.x) * k; this.y += (l.y - this.y) * k; } else { this.vx *= Math.exp(-dt * 0.7); this.x += (this.vx + wob * 13) * dt; this.y -= this.vy * dt * Math.min(1, this.t * 1.6); }
    if (this.t > this.life || this.y < -40) this.pop(w, true);
  }
  pop(w: World, quiet = false) { if (this.gone) return; this.gone = true; w.fx.burst('splash', this.x, this.y, { n: quiet ? 3 : 6, k: 0.32, spread: this.size * 1.6, rise: 60, gravity: 240, life: 0.5, stagger: 0 }); if (!quiet) { w.fx.burst('spark', this.x, this.y, { n: 3, k: 0.5, spread: this.size * 1.4, life: 0.45, stagger: 0 }); sfx('pop'); } }
  draw(g: Ctx) { if (this.t < 0) return; const u = Math.min(1, this.t * 3.2), s = this.size * (u < 1 ? u * (1.6 - 0.6 * u) : 1), w = Math.sin(this.t * 5 + this.seed) * 0.045; g.save(); g.translate(this.x, this.y); g.rotate(Math.sin(this.t + this.seed) * 0.3); g.scale(1 + w, 1 - w); g.drawImage(soapBubble(), -s * 1.1, -s * 1.1, s * 2.2, s * 2.2); g.restore(); }
}

export class Bubbles {
  list: Soap[] = [];
  constructor(readonly w: World) {
    w.onTick(() => { if (this.list.length) this.list = this.list.filter((b) => !b.gone); });
    // 떠 있는 방울은 어떤 도구를 골랐든 눌러 터뜨릴 수 있다
    w.pointer.add({ id: 'bubbles', priority: 120, down: (t) => { if (w.busy || !this.list.length) return false; const b = this.at(t.x, t.y); if (!b) return false; b.pop(w); return true; }, move: (t) => { this.at(t.x, t.y)?.pop(w); } });
  }
  private at(x: number, y: number) { const slack = 16 / this.w.camera.zoom; return this.list.filter((b) => b.alive && Math.hypot(b.x - x, b.y - y) < b.size + slack).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0]; }
  blow(x: number, y: number, asked = true) {
    const B = PLAY.bubbles, n = Math.min(B.n, B.max - this.list.length); sfx('bubble');
    for (let i = 0; i < n; i++) { const b = new Soap(x + rand(-16, 16), y - 10 + rand(-8, 8), i === 0 ? rand(26, 32) : rand(12, 24), i * 0.13, rand(...B.life)); this.list.push(b); this.w.entities.push(b); }
    for (const a of this.w.actors) if (canPlay(a) && !a.asleep && a.distance({ x, y: clamp(y, 575, 785) }) < 190 + a.temper.active * 210 && a.brain.free(PRIO.asked) && a.brain.doing !== 'bubble') void a.brain.perform('bubble', this.play(a, asked), asked ? PRIO.asked : PRIO.social);
  }
  private near(a: Actor, reach: number) { const h = a.head; return this.list.filter((b) => b.t > 0.4 && b.life - b.t > 1.2 && !b.lure && Math.abs(b.x - h.x) < reach && b.y > h.y - 250 && b.y < h.y + 160).sort((p, q) => Math.hypot(p.x - h.x, p.y - h.y) - Math.hypot(q.x - h.x, q.y - h.y))[0]; }
  private *play(a: Actor, asked: boolean): Script {
    yield* a.wait(rand(0.1, 0.5)); if (a.panda.pose !== 'sit') yield* a.pose('sit', { sec: 0.35 }); a.express('surprised', 0.8); a.panda.perk(); const c = setCue(a.panda); let miss = 0, got = 0, told = false; const max = a.id === 'gom' ? 1 : a.id === 'mom' || a.id === 'dad' ? 2 : 4;
    while (miss < 1.6 && got < max) {
      const b = this.near(a, a.canWalk && a.temper.active > 0.6 ? 330 : 190); if (!b) { miss += yield; const o = this.list[0]; if (o) a.lookAt(o.x, o.y, 0.4); continue; } miss = 0;
      const dx = b.x - a.x; if (Math.abs(dx) > 110 && a.canWalk) { a.express('happy', 1.5); yield* a.walkTo(b.x, a.y, { run: a.temper.active, gap: 24, follow: () => ({ x: b.gone ? a.x : b.x, y: a.y }) }); yield* a.pose('sit', { sec: 0.28 }); if (b.gone) continue; }
      if (a.id === 'gom') yield* this.nose(a, b); else if (a.id === 'dad') yield* this.gulp(a, b); else yield* this.clap(a, b, c); got++; if (!told) { told = true; joy(a, 'bubble', asked); }
    }
    if (a.panda.pose !== 'sit') yield* a.pose('sit', { sec: 0.35 }); if (!got) return; if (a.id === 'mom') { a.express('tender', 2); a.hearts(1, 0.5); } else if (a.temper.active > 0.6) { a.say('again', 1.8); a.express('cheery', 2); a.panda.lookAt(0, 0.1, 2); } yield* a.wait(1.2);
  }
  /** 휘적휘적하다가 폴짝, 짝! */
  private *clap(a: Actor, b: Soap, c: { u: number; v: number }): Script {
    const eager = a.temper.active, wave = 0.5 + eager * 0.6; a.express('cheery', 2); c.u = 0; a.panda.to('play-catch', { sec: 0.25 }); let t = 0; while (t < wave && !b.gone) { t += yield; c.v = clamp((b.x - a.x) / 80, -1, 1); a.lookAt(b.x, b.y, 0.4); a.panda.hop = eager > 0.6 ? Math.max(0, Math.sin(t * 9)) * 10 : 0; }
    a.panda.hop = 0; if (b.gone) { a.express('surprised', 0.7); yield* a.wait(0.5); return; }
    const jump = eager > 0.6 ? 46 : 0; b.lure = () => { const h = a.head; return { x: h.x, y: h.y - h.r * 0.25 - (jump ? 8 : 0) }; }; t = 0; const sec = 0.62;
    try { while (t < sec) { t += yield; const u = t / sec; a.panda.hop = Math.sin(Math.min(1, u) * Math.PI) * jump; if (u > 0.55 && !b.gone) { c.u = 1; b.pop(this.w); a.panda.pat(0.8); } } } finally { a.panda.hop = 0; b.lure = null; }
    a.express(Math.random() < 0.5 ? 'happy' : 'surprised', 1.1); yield* a.wait(0.35); c.u = 0; a.express('happy', 1.6); yield* a.wait(0.5);
  }
  /** 누누: 가만히 있는데 방울이 코에 살포시 앉는다. 숨도 못 쉬다가… 톡 */
  private *nose(a: Actor, b: Soap): Script {
    a.express('curious', 2); let t = 0; b.lure = () => { const h = a.head; return { x: h.x, y: h.y + h.r * 0.22 - b.size * 0.7 }; };
    try { while (t < 3 && !b.gone) { t += yield; if (t > 1.1) { a.express('surprised', 0.4); a.panda.lookAt(0, 0.5, 0.4); a.panda.S.jelly.v = Math.sin(t * 40) * 0.006; } else a.lookAt(b.x, b.y, 0.3); if (t > 2.7) b.pop(this.w); } } finally { b.lure = null; }
    a.panda.blink = 1; a.panda.perk(); a.express('surprised', 0.8); yield* a.wait(0.9); a.express('shy', 2); a.hearts(1, 0.5); yield* a.wait(1.4);
  }
  /** 판돌: 먹는 건 줄 알고 덥석. 맛이 없다 */
  private *gulp(a: Actor, b: Soap): Script {
    a.express('cheery', 1.4); a.lookAt(b.x, b.y, 1); yield* a.wait(0.5); b.lure = () => { const h = a.head; return { x: h.x, y: h.y + h.r * 0.36 }; }; let t = 0;
    try { while (t < 1 && !b.gone) { t += yield; if (t > 0.35) a.express('yawn', 0.4); } } finally { b.lure = null; } b.pop(this.w); sfx('gulp', a); a.express('surprised', 0.7); yield* a.wait(0.7); a.express('sulky', 1.5); a.panda.S.tilt.d += 40; yield* a.wait(1.4); yield* a.pose('pat', { sec: 0.4 }); a.express('happy', 2); yield* a.wait(1.2); yield* a.pose('sit', { sec: 0.35 });
  }
}
