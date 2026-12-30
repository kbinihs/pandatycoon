// gift.ts — 하늘에서 내려온 선물 상자. 판다들이 모여들고, 톡 누르면 뚜껑이 날아가며 잎이 쏟아진다.
import { clamp, GROUND, prop, PRIO, puff, smooth, type Actor, type Ctx, type Entity, type Script, type World } from '../../kit';
import { changed, live, sfx } from './store';

const K = 1.18, FALL = 1.15;
export class Gift implements Entity {
  x: number; y = 752; r = 74; gone = false; opened = false; /** 연 뒤 흐른 시간 */ t = 0; private age = 0; private nudge = 0; private bounced = 0; private popped = false; private paid = false;
  constructor(private w: World, private on: { /** 나올 잎의 수 */ count(): number; pay(): void; cheer(): void }) {
    this.x = this.land(); w.entities.push(this); live.gift = { x: this.x, y: this.y, open: false, landed: false }; changed();
    w.actors.filter((a) => a.around && !a.asleep).sort((a, b) => b.temper.bold - a.temper.bold).forEach((a, i) => void a.brain.perform('giftcome', this.come(a, i), PRIO.social));
  }
  private spot(a: Actor) { const big = a.age >= 2.2, side = a.role === 'mom' ? -1 : a.role === 'dad' ? 1 : a.id === 'first' ? -1 : a.id === 'hu' ? 1 : -1; return big ? { x: this.x + side * 122, y: 664 } : a.id === 'gom' ? { x: this.x - 232, y: 742 } : { x: this.x + side * 128, y: 772 }; }
  /** 떨어질 자리: 화면 안에서, 아이가 시킨 일을 하느라 비켜 주지 못하는 판다에게 가리지 않는 곳 */
  private land(): number {
    const { w } = this, c = w.camera, half = Math.max(0, c.viewW / 2 - 90), busy = w.actors.filter((a) => a.brain.prio >= PRIO.asked && (a.sortY ?? a.y) > this.y - 30); let best = c.x, top = -1e9;
    for (let d = -half; d <= half; d += 24) { const x = clamp(c.x + d, GROUND.x0 + 120, GROUND.x1 - 120), score = -Math.abs(x - c.x) * 0.3 - busy.reduce((s, a) => s + Math.max(0, a.width / 2 + 60 - Math.abs(a.x - x)), 0); if (score > top) { top = score; best = x; } } return busy.length ? best : clamp(c.x, GROUND.x0 + 120, GROUND.x1 - 120);
  }
  /** 무엇일까? 가까이 와서 들여다본다 */
  private *come(a: Actor, i: number): Script {
    a.lookAt(this.x, 300, 1.4); a.panda.perk(); a.express('surprised', 1); yield* a.wait(0.7 + i * 0.25); const s = this.spot(a); yield* a.walkTo(s.x, s.y, { run: 0.2 + a.temper.active * 0.6 }); yield* a.pose('sit', { sec: 0.45 }); let t = 0, next = 1 + Math.random() * 2;
    while (!this.opened && t < 45) { t += yield; a.lookAt(this.x, this.y - 60, 0.5); if (t > next) { next = t + 3 + Math.random() * 3; if (Math.random() < 0.45) a.say(Math.random() < 0.5 ? 'question' : 'heart', 1.8); else a.express(a.temper.bold < 0.2 ? 'shy' : 'curious', 2); } }
    if (!this.opened) return; yield* a.wait(0.75 + i * 0.12); a.express('happy', 5); if (a.temper.bold < 0.2) { yield* a.react('wonder'); a.hearts(2); } else { yield* a.pose('cheer', { sec: 0.3 }); a.hearts(2); yield* a.wait(2.2); } yield* a.pose('sit', { sec: 0.4 }); yield* a.wait(1.5);
  }
  open() { if (this.opened || !live.gift?.landed) return false; this.opened = true; this.t = 0; live.gift = { ...live.gift, open: true }; sfx('gift'); changed(); return true; }
  tap() { return this.open(); }
  update(dt: number) {
    this.age += dt; const w = this.w;
    if (!this.opened) {
      const u = this.age / FALL; if (u >= 1 && !live.gift?.landed) { sfx('bounce'); w.fx.burst('petal', this.x, this.y, { n: 8, k: 0.55, spread: 110, rise: 80, gravity: 160, life: 0.9, stagger: 0 }); live.gift = { x: this.x, y: this.y, open: false, landed: true }; changed(); }
      if (u > 1.42 && this.bounced < 1) { this.bounced = 1; sfx('bounce'); } if ((this.nudge += dt) > 2.8) this.nudge = 0; return;
    }
    this.t += dt; if (this.t > 0.85 && !this.popped) { this.popped = true; sfx('fanfare'); this.on.cheer(); w.fx.burst('leaf', this.x, this.y - 90, { n: 16, k: 0.3, spread: 150, rise: 230, gravity: 300, life: 1.9, stagger: 0.03 }); w.fx.burst('star', this.x, this.y - 100, { n: 9, k: 0.9, spread: 170, rise: 120, gravity: 60, life: 1.6, stagger: 0.05 }); const s = w.camera.toScreen(this.x, this.y - 80); live.fly = { x: s.x, y: s.y, n: this.on.count(), key: Date.now() }; changed(); }
    if (this.t > 1.75 && !this.paid) { this.paid = true; this.on.pay(); } if (this.t > 4.2) { this.gone = true; live.gift = null; changed(); }
  }
  draw(g: Ctx) {
    const u = this.age / FALL; let y = 0, sq = 0, rot = 0, a = 1, lid = 0;
    if (u < 1) { y = (1 - u * u) * 620; rot = Math.sin(this.age * 5) * 0.08 * (1 - u); } else if (u < 1.42) { const v = (u - 1) / 0.42; y = Math.sin(v * Math.PI) * 46; sq = v < 0.18 ? 0.16 * (1 - v / 0.18) : 0; } else if (u < 1.7) { const v = (u - 1.42) / 0.28; y = Math.sin(v * Math.PI) * 12; sq = 0.07 * (1 - v); }
    if (!this.opened && u > 1.8) { const n = this.nudge; if (n < 0.7) { const e = Math.sin((n / 0.7) * Math.PI); rot = Math.sin(n * 26) * 0.07 * e; y += Math.abs(Math.sin(n * 13)) * 9 * e; } } // 안에서 뭔가 꼼지락
    if (this.opened) { const t = this.t; if (t < 0.85) { const e = t / 0.85; rot = Math.sin(t * 40) * 0.05 * (0.4 + e); sq = Math.sin(t * 22) * 0.03 + smooth(0.6, 0.85, t) * 0.12; } else { lid = t - 0.85; sq = -0.16 * Math.exp(-lid * 6) * Math.cos(lid * 20); } a = 1 - smooth(3.5, 4.2, t); }
    g.save(); g.globalAlpha = a; puff(g, this.x, this.y + 2, 56 * K * (1 - Math.min(0.5, y / 900)), 11, [112, 124, 92], 0.42 * a); g.translate(this.x, this.y - y); g.rotate(rot); g.scale(K * (1 + sq * 0.6), K * (1 - sq)); g.translate(-50, -96);
    if (lid > 0) { puff(g, 50, 30, 60, 60, [255, 236, 170], 0.75 * a * Math.exp(-lid * 0.7)); prop(g, 'day-inside'); } prop(g, 'day-box'); if (!lid) prop(g, 'day-lid');
    else if (lid < 1.6) { g.save(); g.globalAlpha = a * clamp((1.6 - lid) * 2); g.translate(50 + lid * 74, 40 - lid * 250 + lid * lid * 190); g.rotate(lid * 3.4); prop(g, 'day-lid', -50, -40); g.restore(); } g.restore();
  }
  remove() { this.gone = true; this.w.entities = this.w.entities.filter((e) => e !== this); live.gift = null; changed(); }
}
