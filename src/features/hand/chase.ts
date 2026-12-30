// chase.ts — 손가락을 졸졸 따라다니기. 빈 땅을 누르거나 문지르면 판디가 손끝으로 달려온다. 누룽지도 가끔 같이 뛴다.
import { CHASE, PRIO, type Actor, type Script, type World } from '../../kit';

export class Chase {
  private at = { x: 0, y: 0 }; private quiet = 9; private held = 0;
  constructor(private w: World) { w.onTick((dt) => this.tick(dt)); }
  private tick(dt: number) {
    const t = this.w.pointer.active, ground = !!t && !this.w.busy && !this.onPanda && !t.actor; if (!t) this.onPanda = false; else if (t.actor && this.held === 0) this.onPanda = true;
    if (ground) { this.held += dt; this.quiet = 0; const p = this.w.camera.toWorld(t.sx, t.sy); this.at = { x: p.x, y: Math.max(610, p.y + 24) }; } else { this.quiet += dt; if (!t) this.held = 0; }
    if (this.quiet > 0.4) return;
    for (const a of this.w.actors) { const love = CHASE.love[a.id] ?? 0; if (!love || !a.around || a.asleep || a.attending || a.brain.doing === 'chase' || !a.brain.free(PRIO.social)) continue; if (a.distance(this.at) < 90 || this.held < CHASE.notice / love) continue; if (love < 1 && Math.random() > dt * love) continue; void a.brain.perform('chase', this.run(a), PRIO.social); }
  }
  private onPanda = false;
  /** 달려가서 손끝 아래에 앉아 올려다본다. 손가락이 움직이면 또 따라간다 */
  private *run(a: Actor): Script {
    a.panda.perk(); a.express('cheery', 3); a.lookAt(this.at.x, this.at.y - 60, 1.5); yield* a.wait(0.25); const side = a.id === 'first' ? 0 : a.x < this.at.x ? -110 : 110, spot = () => ({ x: this.at.x + side, y: this.at.y + 34 });
    for (let i = 0; i < 6; i++) {
      yield* a.walkTo(this.at.x, this.at.y, { run: 1, follow: spot, gap: 14 }); yield* a.pose('sit', { sec: 0.35 }); let t = 0; if (i === 0) a.hearts(1, 0.55);
      const near = () => a.distance(spot()) < 110; if (near()) yield* a.pose('reach', { sec: 0.3 }); while (t < (this.quiet < 0.3 ? 30 : CHASE.wait) && near()) { t += yield; a.lookAt(this.at.x, this.at.y - 80, 0.5); } if (near() || this.quiet > 0.6) break;
    }
    if (this.quiet > 0.3) { yield* a.pose('sit', { sec: 0.35 }); a.lookAt(this.at.x + 60, this.at.y - 120, 1.4); a.express('curious', 1.4); yield* a.wait(1.4); a.panda.lookAt(0, 0.1, 2); a.express('happy', 2); yield* a.react('hop'); }
  }
}
