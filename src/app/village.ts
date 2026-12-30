// village.ts — 앱을 켜고, 굽고, 움직이고, 저장하는 흐름
import { asleep, greet } from '../behavior';
import { bus } from '../game/events';
import { game } from '../game/game';
import { registry } from '../kit/registry';
import { MORNING } from '../game/tuning';
import { ui } from '../kit/ui';
import { migrate } from '../save/migrate';
import { Saver } from '../save/saver';
import { openStore, type SaveStore } from '../save/store';
import { World } from '../world/world';
import { keepStorage } from './platform';

export type Stage = 'loading' | 'install' | 'name' | 'play';
const tick = () => new Promise<void>((ok) => requestAnimationFrame(() => ok()));
class Village {
  world!: World; stage: Stage = 'loading'; progress = 0; /** 하루가 바뀌는 중. 다 끝나면 null */ curtain: string | null = null; /** 막이 내려왔는지(그 전에는 밤이 되는 마을이 보인다) */ veil = false;
  private saver: Saver | null = null; store!: SaveStore; private subs = new Set<() => void>(); private raf = 0; private last = 0; private live = false;
  /** 재는 값(시험용) */ readonly perf = { bakeMs: 0, readyMs: 0, frames: [] as number[], work: [] as number[] };
  subscribe(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  private set(p: Partial<Pick<Village, 'stage' | 'progress' | 'curtain' | 'veil'>>) { Object.assign(this, p); for (const f of [...this.subs]) f(); }

  async boot(canvas: HTMLCanvasElement, asks: { install: boolean }) {
    const t0 = performance.now(), w = (this.world = ui.world = new World(canvas)); const fit = () => { w.resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight); if (this.live) w.draw(); }; this.fit = fit; fit(); new ResizeObserver(fit).observe(canvas);
    this.store = await openStore(); try { const s = migrate(await this.store.load()); if (s) game.load(s); } catch (e) { console.error('저장을 읽지 못했습니다', e); }
    registry.start(w); bus.on('skipDay', () => void this.skipDay()); this.saver = new Saver(this.store, () => game.state); game.subscribe(() => this.saver!.touch());
    game.openDay(); w.syncActors(); w.syncItems(); this.set({ stage: 'loading' });
    // 나눠 굽기: 첫째부터 구워 로딩 화면에 먼저 보여 준다
    this.later = null; const zoom = w.camera.zoom * w.camera.dpr, scene = w.scene.build(Math.max(1, Math.min(2, zoom))); let done = false, baked = false, n = 0; const first = w.actors.find((a) => a.id === 'first');
    while (!done || !baked) { const t = performance.now(); if (first && !first.panda.ready('sit')) first.panda.warm(12, ['sit']); else if (!done && n % 2 === 0) { scene.next(); done = w.scene.ready; } else { w.warm(14); baked = w.seated; } n++; this.perf.bakeMs += performance.now() - t; this.set({ progress: Math.min(1, (w.warmProgress * 0.6 + Math.min(1, n / 26) * 0.4)) }); await tick(); }
    this.later = scene; this.perf.readyMs = performance.now() - t0; keepStorage(); this.wake();
    if (asks.install) this.set({ stage: 'install' }); else this.next();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.sleep(); void this.saver!.flush(); } else { this.wake(); this.morning(); } });
    addEventListener('pagehide', () => void this.saver!.flush());
  }
  /** 설치 안내 → 이름 묻기 → 놀기 */
  next() { if (!game.state.keeper) this.set({ stage: 'name' }); else { this.set({ stage: 'play' }); void this.hello(); } }
  /** 걷는 모습까지 구워지면 반기러 온다. 그동안은 앉아서 두리번거린다 */
  private async hello() { this.world.actors.forEach((a) => a.brain.rest(3)); while (!this.early) await tick(); void greet(this.world); }
  named(name: string) { game.change((s) => { s.keeper = name; }); void this.saver?.flush(); this.next(); }

  private later: Generator<string> | null = null; private fit = () => {}; private slow = 0; private calm = 0;
  /** 화면이 계속 버벅이면 화소 배율을 조금씩 낮춘다. 그림이 조금 부드러워지는 대신 움직임이 이어진다 */
  private adapt(dt: number) {
    if (this.stage !== 'play' || dt > 0.4 || !this.adaptive) return; this.calm += dt; if (this.calm < 4) return;
    this.slow += ((dt > 0.037 ? 1 : 0) - this.slow) * 0.03; if (this.slow > 0.7 && this.world.maxDpr > 1.3) { this.world.maxDpr -= 0.35; this.slow = 0; this.calm = 0; this.fit(); }
  }
  adaptive = true; /** 걷기·인사까지 구워졌는지 */ private early = false;

  // ---------- 돌아가기 ----------
  private wake() { if (this.live) return; this.live = true; this.last = performance.now(); const step = (now: number) => { if (!this.live) return; this.raf = requestAnimationFrame(step); const dt = (now - this.last) / 1000; this.last = now; const t = performance.now(); this.adapt(dt); this.world.update(dt); this.world.draw(); const work = performance.now() - t; if (!this.early) this.early = this.world.warm(24); else if (this.stage === 'play' && work < 12 && !this.world.busy) { if (this.world.warm(5, true) && this.later?.next().done) this.later = null; } // 남는 시간에 나머지 포즈를 굽는다
    this.perf.frames.push(dt * 1000); this.perf.work.push(work); if (this.perf.frames.length > 600) { this.perf.frames.shift(); this.perf.work.shift(); } }; this.raf = requestAnimationFrame(step); }
  private sleep() { this.live = false; cancelAnimationFrame(this.raf); }
  /** 켜 둔 채 날이 바뀌었으면 새 하루를 연다 */
  private morning() { if (this.stage !== 'play' || this.curtain) return; const d = new Date(), p = (n: number) => String(n).padStart(2, '0'); if (`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` > game.state.lastDate) void this.changeDay(() => game.openDay()); }
  /** 다음 날로 넘기기. 아이의 '다음 날 아침으로'와 보호자 메뉴가 함께 쓴다 */
  skipDay() { return this.changeDay(() => game.advanceDay({ skipped: true })); }
  /** 하루를 바꾼다: 밤이 되고(이미 밤이면 그대로) → 밤하늘 막 뒤에서 자란 모습을 굽고 → 동이 튼 마을에서 깨어나 기지개를 켜고 → 다시 반긴다 */
  async changeDay(apply: () => void) {
    if (this.curtain) return; const w = this.world, wait = (sec: number) => new Promise((ok) => setTimeout(ok, sec * 1000)), unhush = ui.hush(), was = this.world.busy; ui.unsay(); this.set({ curtain: '새 아침이 밝아요', veil: false }); w.busy = true;
    try {
      if (w.time !== 'night') { w.setTime('night', MORNING.nightfall); await wait(MORNING.nightfall + 0.1); }
      this.set({ veil: true }); await wait(VEIL); const t0 = performance.now(); for (const a of w.actors) a.brain.stop(); w.setTime('day', 0); apply(); w.syncActors(); while (!w.warm(14)) await tick(); while (!w.actors.every((a) => a.panda.warm(5, WAKE))) await tick(); void this.saver?.flush();
      asleep(w); w.setTime('dusk', 0); await wait(Math.max(0.6, MORNING.dawn - (performance.now() - t0) / 1000)); /* 막 뒤에서 자리를 잡고 눕는다 */
    } finally { w.busy = was; unhush(); this.set({ curtain: null, veil: false }); }
    w.setTime('day', MORNING.sunrise); void greet(w, true);
  }
}
/** 막이 다 내려오는 시간(초). style.css 의 .curtain 과 같게 */
const VEIL = 0.5, WAKE = ['sleep', 'stretch'];
export const village = new Village();
