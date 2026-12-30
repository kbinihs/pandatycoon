// sweep.ts — 가끔 생기는 응가와 낙엽, 그리고 빗자루. 누룽지는 빗자루를 보면 참지 못한다.
import { bus, CARE, clamp, josa, pick, PRIO, puff, rand, smooth, ui, type Actor, type Ctx, type Entity, type World } from '../../kit';
import { frontLine, inView } from '../food/place';
import { drawBroom, drawPile, drawPoop } from './art';

const broomArt = { draw: (g: Ctx) => drawBroom(g) };
/** 치울 것 하나 */
class Mess implements Entity {
  readonly kind = 'mess'; gone = false; r = 44; t = 0; /** 쓸리는 중이면 0~1 */ swept = -1; private dir = Math.random() < 0.5 ? -1 : 1;
  constructor(readonly what: 'poop' | 'leaves', public x: number, public y: number, private onTap: (m: Mess) => void) {}
  tap() { this.onTap(this); return true; }
  update(dt: number) { this.t += dt; if (this.swept >= 0) { this.swept += dt / 1.05; if (this.swept >= 1) this.gone = true; } }
  draw(g: Ctx) {
    const u = Math.max(0, this.swept), pop = clamp(this.t * 4), k = (pop < 1 ? pop * (1.6 - 0.6 * pop) : 1) * (this.what === 'poop' ? 0.78 : 1.05), step = Math.floor(u * 3) + smooth(0.3, 0.8, (u * 3) % 1), x = this.x + this.dir * step * 17; puff(g, x, this.y, 30 * k, 8, [92, 104, 78], 0.4 * (1 - u));
    g.save(); g.globalAlpha = 1 - smooth(0.72, 1, u); g.translate(x, this.y); const sq = u ? Math.sin(u * 3 * Math.PI * 2) * 0.12 : Math.sin(this.t * 2.6) * 0.025; g.rotate(this.dir * (u ? Math.abs(Math.sin(u * 3 * Math.PI)) * 0.22 : 0)); g.scale(k * (1 + sq), k * (1 - sq)); if (this.what === 'poop') drawPoop(g); else drawPile(g); g.restore();
    if (this.swept >= 0) { const w = Math.sin(u * 3 * Math.PI * 2 - 1.2); g.save(); g.globalAlpha = smooth(0, 0.08, u) * (1 - smooth(0.9, 1, u)); g.translate(x - this.dir * (34 - w * 13), this.y + 5); g.rotate(this.dir * (0.3 + w * 0.32)); g.scale(0.92, 0.92); drawBroom(g); g.restore(); }
  }
}
export class Sweeping {
  list: Mess[] = []; private poopT: number = CARE.firstPoop; private pileT = 0; /** 빗자루를 들고 있는지 */ holding = false; private tug: Actor | null = null; /** 오늘 할 일에 청소가 있다. 아이가 놀 차례가 되면 곧바로 하나 놓는다 */ private need = false;
  constructor(private w: World) { w.onTick((dt) => this.tick(dt)); bus.on('dayTasks', (e) => { this.need = e.tasks.includes('clean'); }); bus.on('cleaned', () => { this.need = false; }); }
  /** 아이가 지금 누를 수 있는 것: 화면 안쪽에 있고 판다에게 가리지 않았다 */
  private open(m: Mess) { return m.swept < 0 && this.w.camera.sees(m.x, 44) && !this.w.actorAt(m.x, m.y - 14); }
  private tick(dt: number) {
    this.list = this.list.filter((m) => !m.gone); if (this.w.busy) return;
    if (this.need && !ui.quiet && !this.w.actors.some((a) => a.brain.doing === 'greet')) { this.need = false; if (!this.list.some((m) => this.open(m))) { const s = this.clear(); this.add('poop', s.x, s.y); bus.emit('sfx', { name: 'pop' }); this.poopT = Math.max(this.poopT, CARE.firstPoop); } }
    if ((this.poopT -= dt) <= 0) { this.poopT = CARE.poopEvery * rand(0.8, 1.3); if (this.list.filter((m) => m.what === 'poop').length < CARE.poops) this.poop(); }
    if (this.holding && !this.list.some((m) => m.swept >= 0 || this.open(m)) && (this.pileT -= dt) <= 0) { this.pileT = 7; this.pile(); }
  }
  private add(what: Mess['what'], x: number, y: number) { const m = new Mess(what, x, y, (q) => this.sweep(q)); this.list.push(m); this.w.entities.push(m); return m; }
  /** 판다와 떨어져 있고 화면에 보이는 빈 땅 */
  private clear() { const w = this.w; let best = { x: w.camera.x, y: 660 }, top = -1e9; for (let i = 0; i < 12; i++) { const s = { x: inView(w, w.camera.x + rand(-0.5, 0.5) * w.camera.viewW, 60), y: rand(610, frontLine(w)) }, d = Math.min(...w.actors.map((a) => Math.hypot(a.x - s.x, (a.y - s.y) * 1.5)), 260); if (d > top) { top = d; best = s; } } return best; }
  private pile() { const w = this.w, best = this.clear(); this.add('leaves', best.x, best.y); w.fx.burst('petal', best.x, best.y - 60, { n: 4, k: 0.7, spread: 50, rise: -20, gravity: 40, life: 1 }); }
  /** 끙… 뿅! 하고는 시원한 얼굴 */
  poop() {
    const w = this.w, list = w.actors.filter((a) => a.around && !a.asleep && !a.attending && a.brain.free(PRIO.social) && !a.panda.babies.length && w.camera.sees(a.x, 40)), a = pick(list); if (!a) { this.poopT = 6; return; } const self = this, line = frontLine(w);
    void a.brain.perform('poop', function* () { yield* a.pose('sit', { sec: 0.4 }); a.express('sulky', 2.4); let t = 0; while (t < 1.6) { t += yield; a.panda.S.jelly.d += Math.sin(t * 40) * 0.12; } bus.emit('sfx', { name: 'pop', panda: a.id }); a.panda.S.jelly.d -= 1.6; const s = a.x > w.camera.x ? -1 : 1; self.add('poop', clamp(a.x + s * a.width * 0.72, 60, 1140), Math.min(a.y + 20, line + 6)); a.express('surprised', 0.6); yield* a.wait(0.6); a.express('happy', 2.4); a.say('note', 1.6); yield* a.wait(1.4); yield* a.walkTo(a.x - s * 90, a.y - 16); yield* a.pose('sit', { sec: 0.4 }); }, PRIO.social);
  }
  /** 손끝에서 가까운 치울 것 */
  at(x: number, y: number) { return this.list.filter((m) => m.swept < 0 && Math.hypot(m.x - x, m.y - 18 - y) < Math.max(56, 34 / this.w.camera.zoom)).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0] ?? null; }
  sweep(m: Mess) {
    if (m.swept >= 0) return; m.swept = 0; this.pileT = 5; const w = this.w; for (const i of [0, 330, 660]) setTimeout(() => { bus.emit('sfx', { name: 'sweep' }); w.fx.burst('dust', m.x, m.y - 4, { n: 3, k: 0.6, spread: 60, rise: 22, life: 0.6, stagger: 0 }); }, i);
    for (const a of w.actors) if (a.around && !a.asleep && a.distance(m) < 380) a.lookAt(m.x, m.y, 1.4);
    setTimeout(() => { w.fx.burst('spark', m.x, m.y - 14, { n: 8, k: 0.9, spread: 100, rise: 40, stagger: 0.03 }); bus.emit('sfx', { name: 'found' }); bus.emit('cleaned', { what: m.what }); if (Math.random() < CARE.grab) this.grab(m.x, m.y); }, 1050);
  }
  /** 누룽지가 빗자루를 와락 붙잡는다 */
  grab(x: number, y: number): boolean {
    const a = this.w.actor('hu'); if (!a || a.newborn || a.asleep || a.carrier || !a.canWalk && a.distance({ x, y }) > 260 || a.distance({ x, y }) > 620 || this.tug || !a.brain.free(PRIO.asked)) return false; this.tug = a; const line = frontLine(this.w);
    void a.brain.perform('broom', function* () {
      try { a.panda.perk(); a.say('care-broom', 1.3); a.express('surprised', 0.5); yield* a.wait(0.4); yield* a.walkTo(x, Math.min(y, line), { run: 1 }); a.panda.held = broomArt; bus.emit('sfx', { name: 'bounce', panda: a.id }); a.panda.S.jelly.d += 1.4; yield* a.pose('care-broom', { sec: 0.25 }); a.express('happy', 6); ui.say(`${josa(a.rec.name, '이/가')} 빗자루를 안 놔 줘요`, 3); yield* a.wait(4.2); a.hearts(2); yield* a.pose('sit', { sec: 0.35 }); a.express('happy', 1.6); yield* a.wait(0.8); } finally { a.panda.held = null; }
    }, PRIO.asked).then(() => { this.tug = null; }); return true;
  }
  /** 빗자루로 판다를 살살: 간지러워한다 */
  tickle(a: Actor) { a.panda.perk(); bus.emit('sfx', { name: 'sweep', panda: a.id }); if (a.newborn) { a.panda.react('squeak'); return; } if (a.id === 'hu' && this.grab(a.x, a.y)) return; if (a.asleep) { a.panda.react('mumble'); return; } a.attend(2.4); a.panda.react('giggle'); this.w.fx.burst('dust', a.x, a.y - 30, { n: 4, k: 0.7, spread: 80 }); }
}
