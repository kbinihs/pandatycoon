// flow.ts — 하루가 흘러가는 순서: 반기기 → 축하 → 도장 넷 → 선물 → 해질녘 → 잠 → 그림 일기
import { BED_CENTER, bus, DAY, game, GIFT_LEAVES, PRIO, rand, registry, ui, type GameEvents, type PandaId, type World } from '../../kit';
import { BED_ORDER, settled, toBed, tucked } from './bed';
import { celebrate, prelude } from './celebrate';
import { showDiary } from './diary';
import { Gift } from './gift';
import { takePhoto } from './photo';
import { CARE_EVENTS, stampsFor, type CareEvent, type TaskId } from './rules';
import { beginDay, note, openGift, stamp, writeDiary, type Deed } from './state';
import { changed, live, save, sfx } from './store';

const DEED: Partial<Record<CareEvent, Deed['k']>> = { petted: 'pet', hugged: 'hug', fed: 'feed', played: 'play', weighed: 'weigh', brushed: 'brush', checked: 'check', cleaned: 'clean', placed: 'decor' };
export class Flow {
  /** 축하할 일이 있는 날, 그 장면이 끝날 때까지 도구 줄을 내려 둔다. 도구를 열었다가 장면에 끊기는 일이 없게 */ private hold: (() => void) | null = null;
  /** 반기기가 끝나 다음으로 넘어갈 차례인지, 반긴 지 얼마나 됐는지 */ private due = false; private greetT = 0;
  /** 화면 어디든 손가락이 닿아 있는지, 마지막으로 뗀 때 */ private finger = false; private lifted = -9;
  /** 반기기와 축하가 끝나 아이가 놀 차례인지 */ ready = false;
  private t = 0; private started = false; private showing = false; private lastStamp = -9; private photoAt = 0; private gift: Gift | null = null; private openedAt = -9;
  private dusk: { t: number; todo: PandaId[]; next: number; panned: boolean } | null = null; private nightAt = -1; private diaryDue = false; private touched = 0; private guided: Partial<Record<TaskId, number>> = {};
  constructor(private w: World) {
    bus.on('dayStarted', (e) => this.begin(e.day)); bus.on('milestone', (m) => { save.change((s) => { s.pending.push(m.id); s.news.push(m.id); }); this.curtain(); });
    for (const k of CARE_EVENTS) bus.on(k, (e: GameEvents[CareEvent]) => this.record(k, e as never)); bus.on('greeted', (e) => { if (e.day === game.day && !this.ready) this.due = true; });
    addEventListener('pointerdown', () => { this.finger = true; }, { capture: true, passive: true }); for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, () => { this.finger = false; this.lifted = this.t; }, { capture: true, passive: true });
    w.onTick((dt) => this.tick(dt));
  }
  get twins() { return game.family.some((p) => p.id === 'gom'); }
  /** 다른 장면이 끼어들어도 되는 한가한 때인지 */
  get calm() { return this.ready && !this.showing && !this.w.busy && !ui.quiet && !ui.scenes.length; }
  /** 손을 떼고 잠깐 지났는지 */
  private get lull() { return !this.finger && this.t - this.lifted > DAY.lull; }
  /** 창(가게, 수첩, 보호자 메뉴)을 보거나 놓을 자리를 고르는 중인지 */
  private get reading() { return !!registry.tools.find((t) => t.id === ui.tool)?.window || !!document.querySelector('.shade'); }
  /** 하루가 다음으로 넘어가는 순간(선물, 해질녘, 밤)의 약속: 창을 보는 중이거나 손이 닿아 있으면 기다리고, 열린 쟁반은 접는다. 아이가 다시 열면 그대로 쓸 수 있다 */
  private turn(): boolean { if (!this.lull || this.reading) return false; if (ui.tool) ui.pick(null); return true; }
  private curtain() { const s = save.get(); if (s.pending.length && s.phase !== 'night') this.hold ??= ui.hush(); }

  private begin(day: number) {
    save.change((s) => beginDay(s, day, game.state.lastDate, this.twins)); this.gift?.remove(); this.gift = null; this.dusk = null; this.nightAt = -1; this.diaryDue = false; this.ready = this.due = false; this.greetT = 0; this.hold?.(); this.hold = null; this.photoAt = 0; this.guided = {}; live.shown.clear(); live.fresh = null; live.hint = null; live.fly = null; changed();
    this.curtain(); bus.emit('dayTasks', { day, tasks: [...save.get().tasks] });
  }
  /** 저장을 읽고 처음 한 번. 같은 날이면 그대로 잇는다 */
  private resume() {
    const s = save.get(); if (s.day !== game.day) return this.begin(game.day); live.shown = new Set(s.done); if (s.phase === 'dusk') this.w.setTime('dusk', 0); if (s.phase === 'night') { this.w.setTime('night', 0); this.diaryDue = s.read !== s.day; } changed(); this.curtain(); bus.emit('dayTasks', { day: s.day, tasks: s.tasks.filter((t) => !s.done.includes(t)) });
  }
  private record<K extends CareEvent>(k: K, e: GameEvents[K]) {
    if (this.showing || !game.day) return; const p = 'panda' in e ? e.panda : undefined, kind = DEED[k]; if (k === 'placed' && !(e as GameEvents['placed']).item) return; let fresh: TaskId[] = [];
    save.change((s) => {
      if (k === 'tapped') s.taps++; if (kind) note(s, { k: kind, ...(p ? { p } : {}), ...('food' in e ? { x: e.food } : 'toy' in e ? { x: e.toy } : k === 'placed' ? { x: (e as GameEvents['placed']).item! } : {}) });
      fresh = stamp(s, stampsFor(k, e, { taps: s.taps, cradling: !!this.w.actor('gom')?.carrier })); if (s.phase === 'night' && kind) writeDiary(s);
    });
    if (k === 'placed') this.openedAt = this.t; // 새 물건을 써 보는 모습을 본 뒤에 해가 진다
    if (kind && !this.photoAt) this.photoAt = this.t + 0.9; if (fresh.length && live.hint && fresh.includes(live.hint.task)) { live.hint = null; changed(); }
  }

  // ---------- 하루의 시작 ----------
  private async greeted() {
    this.due = false; const hold = this.hold, s = save.get(), list = s.phase === 'night' ? [] : s.pending.slice(-DAY.scenes), day = s.day; this.showing = true;
    try { if (list.length) await new Promise((ok) => setTimeout(ok, 500)); for (const id of list) if (game.day === day) await celebrate(this.w, id, () => save.change((d) => { d.pending = d.pending.filter((m) => m !== id); })); if (game.day === day && s.pending.length) save.change((d) => { d.pending = []; }); } finally { this.showing = false; hold?.(); if (this.hold === hold) this.hold = null; }
    if (game.day === day) { this.ready = true; this.touched = this.t; this.openedAt = this.lastStamp = this.t; }
  }
  // ---------- 안내 ----------
  hint(task: TaskId, auto = false) {
    this.guided[task] = (this.guided[task] ?? 0) + 1; live.hint = { task, left: auto ? 1e6 : DAY.hintSec, auto, card: !auto || this.guided[task] === 1 }; if (task === 'twins') this.showBabies(); changed();
  }
  /** 품에 안긴 쌍둥이를 엄마가 포대기에 내려놓고 곁을 지킨다. 그동안 아이가 만질 수 있다 */
  private showBabies() { const { actors, camera } = this.w, mom = this.w.actor('mom'), baby = this.w.actor('gom'); if (!mom || !baby) return; if (!camera.sees(baby.x, 60)) camera.panTo(baby.x); if (actors.some((a) => a.newborn && a.carrier)) void mom.brain.perform('laydown', function* (a) { yield* a.pose('sit', { sec: 0.6 }); a.lookAt(baby.x, baby.y, 3); a.express('tender', 4); yield* a.wait(24); }, PRIO.social); }
  private guide(dt: number) {
    const h = live.hint, s = save.get(); if (this.w.pointer.active) { this.touched = this.t; if (h?.auto) { live.hint = null; changed(); } }
    if (h && !h.auto && (h.left -= dt) <= 0) { live.hint = null; changed(); } if (h && this.t - this.touched > 7 && h.card && h.auto) { h.card = false; changed(); }
    if (s.day !== 1 || s.phase !== 'care' || live.hint || !this.calm || live.shown.size < s.done.length) return; const task = s.tasks.find((t) => !s.done.includes(t)); if (!task) return;
    if (this.t - Math.max(this.touched, this.lastStamp + 0.8) > DAY.guideIdle * (1 + (this.guided[task] ?? 0) * 1.4)) { this.touched = this.t; this.hint(task, true); }
  }

  // ---------- 매 장면 ----------
  private tick(dt: number) {
    this.t += dt; if (!game.day) return; if (!this.started) { this.started = true; this.resume(); } const w = this.w, s = save.get(), t = this.t;
    if (!this.ready && !this.showing && w.actors.some((a) => a.brain.doing === 'greet')) { if (s.phase === 'night') { for (const a of w.actors) if (!a.newborn) void a.brain.perform('bedtime', tucked(a, w), PRIO.social); w.camera.panTo(BED_CENTER, true); } else prelude(w, s.pending); }
    if (!this.ready && !this.showing) { if (w.actors.some((a) => a.brain.doing === 'greet')) this.greetT += dt; if ((this.due || (this.hold && this.greetT > DAY.greetMax)) && !w.busy && (!this.hold || this.lull)) void this.greeted(); } // 안아 주는 중이거나 만지는 중이면 기다린다
    if (!this.ready || s.phase === 'dusk') this.bake(s.phase === 'night' || s.phase === 'dusk' ? ['sleep', 'stretch'] : null);
    if (!this.calm) return;
    const wait = s.done.find((k) => !live.shown.has(k));
    if (wait && t > this.lastStamp + DAY.stampGap) { this.lastStamp = t; live.shown.add(wait); live.fresh = wait; sfx('stamp'); changed(); } // 안아 주는 동안 찍힌 것은 돌아온 뒤에 보여 준다
    if (this.photoAt && t > this.photoAt) { this.photoAt = 0; if (s.phase !== 'night' && w.time === 'day') this.shoot(); } this.guide(dt);
    if (s.gifts && !this.gift && !wait && t > this.lastStamp + DAY.giftAfter && (t > this.lastStamp + DAY.giftWait || !w.actors.some((a) => a.brain.prio >= PRIO.asked)) && this.turn()) this.bring(); if (this.gift?.gone) this.gift = null;
    if (s.phase === 'dusk' && !this.gift && t > this.openedAt + DAY.duskAfter) this.sunset(dt); if (s.phase === 'night') this.night();
  }
  /** 곧 쓸 포즈를 미리 굽는다 */
  private bake(poses: string[] | null) { if (poses) for (const a of this.w.actors) if (!a.panda.warm(5, poses)) return; }
  private shoot() { const p = takePhoto(this.w); if (p) save.change((s) => { s.photo = p; if (s.phase !== 'care') writeDiary(s); }); }

  // ---------- 선물 ----------
  private bring() {
    live.hint = null; ui.say('선물이 왔어요!'); this.gift = new Gift(this.w, {
      cheer: () => { this.photoAt = this.t + 0.9; },
      pay: () => { let ok = false; save.change((s) => { ok = openGift(s); }); if (ok) { game.addLeaves(GIFT_LEAVES); sfx('coin'); } this.openedAt = this.t; },
    }); changed();
  }
  /** 선물 상자를 누른 손가락인지(도구를 들고 있어도, 판다가 앞에 있어도 열린다) */
  touches(x: number, y: number) { const g = this.gift; return !!g && !g.opened && Math.abs(x - g.x) < 62 && y < g.y + 14 && y > g.y - 118; }
  openGift() { this.gift?.open(); }

  // ---------- 해질녘과 밤 ----------
  private sunset(dt: number) {
    const w = this.w;
    if (!this.dusk) { if (!this.turn()) return; this.dusk = { t: 0, todo: BED_ORDER.filter((id) => w.actor(id) && !w.actor(id)!.newborn), next: 2.6, panned: false }; save.change((s) => { writeDiary(s); }); w.setTime('dusk', w.time === 'dusk' ? 0 : DAY.duskSec); ui.say('해가 져요. 판다들이 졸린가 봐요', 3.6); w.actors.forEach((a) => { if (a.around) a.lookAt(a.x, 260, 2.4); }); return; }
    const d = this.dusk; d.t += dt; if (d.t > 6 && !d.panned && this.lull && !this.reading && !w.actors.some((a) => a.brain.prio >= PRIO.asked)) { d.panned = true; w.camera.panTo(BED_CENTER); } // 아이가 시킨 일(새 물건 써 보기)이나 자리 고르기가 끝난 뒤에 잠자리로
    if (d.t > d.next && d.todo.length) { const a = w.actor(d.todo[0]); if (!a) d.todo.shift(); else if (!a.attending && a.brain.free(PRIO.asked)) { d.todo.shift(); void a.brain.perform('bedtime', toBed(a, w), PRIO.social); d.next = d.t + DAY.bedGap + rand(-0.4, 0.6); } }
    if ((!d.todo.length && w.actors.every(settled)) || d.t > DAY.nightMax) {
      if (!this.turn()) return; this.dusk = null; this.nightAt = this.t; this.diaryDue = true; save.change((s) => { s.phase = 'night'; writeDiary(s); }); w.setTime('night', DAY.nightSec); }
  }
  private night() {
    if (!this.diaryDue || this.t < this.nightAt + DAY.nightSec * 0.7 + DAY.diaryAfter || !this.lull) return;
    if (ui.tool) { if (this.t - this.lifted > DAY.trayIdle) this.turn(); return; } if (this.reading) return; // 다른 일을 하는 중이면 기다린다
    this.diaryDue = false; save.change((d) => { d.read = d.day; }); const s = save.get(), e = s.diary.find((o) => o.day === s.day); if (e) showDiary(e, true);
  }
}
