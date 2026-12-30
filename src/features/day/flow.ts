// flow.ts — 하루가 흘러가는 순서: 반기기 → 축하 → 도장 넷 → 선물 → 해질녘 → 잠 → 그림 일기
import { BED_CENTER, bus, dateKey, DAY, game, GIFT_LEAVES, MORNING, PRIO, rand, registry, ui, WISH, type Actor, type GameEvents, type PandaId, type World } from '../../kit';
import { BED_ORDER, settled, toBed, tucked } from './bed';
import { celebrate, prelude } from './celebrate';
import { showDiary } from './diary';
import { Gift } from './gift';
import { takePhoto } from './photo';
import { almost, CARE_EVENTS, factsOf, iconOf, type CareEvent, type Wish } from './rules';
import { beginDay, countSkip, maySkip, note, openGift, remember, stamp, writeDiary, type Deed } from './state';
import { changed, live, save, sfx } from './store';
import { thank } from './thanks';
import { mend, newbornOf, pickWishes, type Scene } from './wishes';
import { nudgeText, THEME } from './words';

const DEED: Partial<Record<CareEvent, Deed['k']>> = { petted: 'pet', hugged: 'hug', fed: 'feed', played: 'play', weighed: 'weigh', brushed: 'brush', checked: 'check', cleaned: 'clean', placed: 'decor' };
const nameOf = (id: PandaId) => game.panda(id).name, OWNED = () => ((game.state.slices.decor?.data as { owned?: string[] } | undefined)?.owned ?? []);
/** 부탁을 고를 때 보는 지금의 형편 */
export const sceneNow = (): Scene => ({ day: game.day, family: game.family, placed: game.state.placed, owned: OWNED(), leaves: game.state.leaves });
export class Flow {
  /** 축하할 일이 있는 날, 그 장면이 끝날 때까지 도구 줄을 내려 둔다. 도구를 열었다가 장면에 끊기는 일이 없게 */ private hold: (() => void) | null = null;
  /** 반기기가 끝나 다음으로 넘어갈 차례인지, 반긴 지 얼마나 됐는지 */ private due = false; private greetT = 0;
  /** 화면 어디든 손가락이 닿아 있는지, 마지막으로 뗀 때 */ private finger = false; private lifted = -9;
  /** 반기기와 축하가 끝나 아이가 놀 차례인지 */ ready = false;
  private t = 0; private started = false; private showing = false; private lastStamp = -9; private photoAt = 0; private gift: Gift | null = null; private openedAt = -9;
  private dusk: { t: number; todo: PandaId[]; next: number; panned: boolean } | null = null; private nightAt = -1; private diaryDue = false; private touched = 0; private guided: Record<string, number> = {};
  /** 다음 말풍선까지, 누구에게 해 줄지 살짝 알려 줄 것 */ private bubbleT = 5; private nudge: { wish: Wish; other: boolean; at: number } | null = null; private nudged = new Map<string, number>(); /** 고마워할 판다들 */ private grateful: { wish: Wish; at: number }[] = []; private mendT = 1;
  constructor(private w: World) {
    bus.on('dayStarted', (e) => this.begin(e.day)); bus.on('milestone', (m) => { save.change((s) => { s.pending.push(m.id); s.news.push(m.id); }); this.curtain(); });
    for (const k of CARE_EVENTS) bus.on(k, (e: GameEvents[CareEvent]) => this.record(k, e as never)); bus.on('tapped', (e) => this.tapped(e.panda)); bus.on('greeted', (e) => { if (e.day === game.day && !this.ready) this.due = true; });
    addEventListener('pointerdown', () => { this.finger = true; }, { capture: true, passive: true }); for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, () => { this.finger = false; this.lifted = this.t; }, { capture: true, passive: true });
    w.onTick((dt) => this.tick(dt));
  }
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
    const d = save.get(), plan = pickWishes({ ...sceneNow(), day }, d.past, d.asked);
    save.change((s) => beginDay(s, day, game.state.lastDate, plan)); this.gift?.remove(); this.gift = null; this.dusk = null; this.nightAt = -1; this.diaryDue = false; this.ready = this.due = false; this.greetT = 0; this.hold?.(); this.hold = null; this.photoAt = 0; this.guided = {}; this.nudge = null; this.nudged.clear(); this.grateful = []; live.shown.clear(); live.fresh = null; live.hint = null; live.fly = null; live.card = null; changed();
    this.curtain(); bus.emit('dayTasks', { day, tasks: save.get().tasks.map((t) => t.what) }); this.tell();
  }
  /** 저장을 읽고 처음 한 번. 같은 날이면 그대로 잇는다 */
  private resume() {
    const s = save.get(); if (s.day !== game.day) return this.begin(game.day); live.shown = new Set(s.done); if (s.phase === 'dusk') this.w.setTime('dusk', 0); if (s.phase === 'night') { this.w.setTime('night', 0); this.diaryDue = s.read !== s.day; } changed(); this.curtain(); bus.emit('dayTasks', { day: s.day, tasks: this.open.map((t) => t.what) }); this.tell();
  }
  /** 아직 못 들어준 부탁 */
  get open(): Wish[] { const s = save.get(); return s.tasks.filter((t) => !s.done.includes(t.id)); }
  /** 부탁한 먹이는 배가 불러도 먹고, 부탁한 놀이기구는 그 판다가 먼저 타게 다른 기능에 알려 준다 */
  private tell() { const l = this.open.flatMap((t) => (t.who.length ? t.who.filter((p) => !t.got.includes(p)) : t.by ? [t.by] : []).map((panda) => ({ panda, what: t.what, x: t.x ?? '' }))); bus.emit('wantedFood', l.filter((q) => q.what === 'feed').map((q) => ({ panda: q.panda, food: q.x }))); bus.emit('wantedRide', l.filter((q) => q.what === 'ride').map((q) => ({ panda: q.panda, toy: q.x }))); }
  private record<K extends CareEvent>(k: K, e: GameEvents[K]) {
    if (this.showing || !game.day) return; const p = 'panda' in e ? (e.panda as PandaId) : undefined, kind = DEED[k]; if (k === 'placed' && !(e as GameEvents['placed']).item) return; let fresh: string[] = []; const before = this.open, newborn = newbornOf(sceneNow());
    save.change((s) => {
      if (k === 'tapped' && p) s.taps[p] = (s.taps[p] ?? 0) + 1; if (kind) note(s, { k: kind, ...(p ? { p } : {}), ...('food' in e ? { x: e.food as string } : 'toy' in e ? { x: e.toy as string } : k === 'placed' ? { x: (e as GameEvents['placed']).item! } : {}) });
      const facts = factsOf(k, e, { taps: p ? s.taps[p] : 0, cradling: !!this.w.actor('gom')?.carrier, newborn }); fresh = stamp(s, facts, newborn);
      if (!fresh.length && kind) { const q = almost(before, facts, newborn); if (q && this.t - (this.nudged.get(q.wish.id) ?? -99) > WISH.nudgeAgain) this.nudge = { ...q, at: this.t + WISH.nudgeAfter }; } if (s.phase === 'night' && kind) writeDiary(s);
    });
    if (k === 'placed') this.openedAt = this.t; // 새 물건을 써 보는 모습을 본 뒤에 해가 진다
    if (kind && !this.photoAt) this.photoAt = this.t + 0.9; if (kind) this.tell(); if (fresh.length) { for (const w of before) if (fresh.includes(w.id)) this.grateful.push({ wish: w, at: this.t }); if (this.nudge && fresh.includes(this.nudge.wish.id)) this.nudge = null; if (live.hint && fresh.includes(live.hint.task)) live.hint = null; } changed();
  }
  /** 잎을 다른 데 쓰거나 기구를 치워 들어줄 수 없게 된 부탁은 비슷한 것으로 바뀐다 */
  private repair() { if (this.reading || ui.tool === 'decor') return; const d = save.get(), l = d.phase === 'care' ? mend(sceneNow(), d.tasks, d.done) : null; if (!l) return; save.change((s) => { s.tasks = l; remember(s); }); if (live.hint && !l.some((t) => t.id === live.hint!.task)) live.hint = null; this.tell(); changed(); }

  // ---------- 다음 날로 ----------
  /** 아이가 오늘 더 넘길 수 있는지(조정값 MORNING.perDay) */
  get maySkip() { return maySkip(save.get(), dateKey(new Date()), MORNING.perDay); }
  /** 다음 날 아침으로. 보호자 메뉴와 같은 길을 쓴다 */
  morning() { if (!this.maySkip || this.w.busy) return; live.card = null; changed(); save.change((s) => countSkip(s, dateKey(new Date()))); bus.emit('skipDay', {}); }

  // ---------- 하루의 시작 ----------
  private async greeted() {
    this.due = false; const hold = this.hold, s = save.get(), list = s.phase === 'night' ? [] : s.pending.slice(-DAY.scenes), day = s.day; this.showing = true;
    try { if (list.length) await new Promise((ok) => setTimeout(ok, 500)); for (const id of list) if (game.day === day) await celebrate(this.w, id, () => save.change((d) => { d.pending = d.pending.filter((m) => m !== id); })); if (game.day === day && s.pending.length) save.change((d) => { d.pending = []; }); } finally { this.showing = false; hold?.(); if (this.hold === hold) this.hold = null; }
    if (game.day === day) { this.ready = true; this.touched = this.t; this.openedAt = this.lastStamp = this.t; this.bubbleT = 2.5; const theme = save.get().theme; if (theme && s.phase === 'care' && !s.done.length) ui.say(THEME[theme], 3.6); }
  }
  // ---------- 안내 ----------
  /** 도장을 눌렀다: 부탁한 판다 쪽으로 화면이 가고, 같은 그림의 말풍선과 한 문장이 나온다 */
  hint(id: string, auto = false) {
    const w = save.get().tasks.find((t) => t.id === id); if (!w) return; this.guided[id] = (this.guided[id] ?? 0) + 1; live.hint = { task: id, left: auto ? 1e6 : DAY.hintSec, auto, card: !auto || this.guided[id] === 1 }; const a = this.asker(w); if (w.what === 'twins' || a?.newborn) this.showBabies(a);
    if (!auto) ui.unsay(); if (a && !auto) { if (!a.carrier) this.w.touched(a); this.w.camera.panTo(a.x); this.ask(w, a); } changed();
  }
  /** 부탁한 판다. 모두에게 하는 부탁이면 아직 못 받은 판다 */
  private asker(w: Wish): Actor | null { const id = w.who.length > 1 ? w.who.find((p) => !w.got.includes(p)) : w.by; return id ? this.w.actor(id) : null; }
  /** 바라는 것의 그림을 말풍선으로 */
  private ask(w: Wish, a: Actor) { if (a.hidden) return; const o = a.carrier ?? a; o.say(iconOf(w), WISH.bubbleFor); if (!o.asleep) { o.panda.perk(); if (o.brain.prio < PRIO.asked) { o.panda.lookAt(0, 0.12, 2.4); o.express('cheery', 1.8); } } }
  /** 부탁한 판다들은 가끔, 그리고 눌렀을 때 바라는 것을 말풍선으로 보여 준다. 다른 판다에게 해 주었으면 누가 바랐는지 살짝 */
  private wishes(dt: number) {
    const n = this.nudge; if (n && this.t > n.at) { this.nudge = null; const a = this.asker(n.wish); if (a && this.open.some((t) => t.id === n.wish.id)) { this.nudged.set(n.wish.id, this.t); this.ask(n.wish, a); ui.say(nudgeText(n.wish, n.other, nameOf), 3); if (!a.asleep && !a.newborn && a.brain.prio < PRIO.asked) a.panda.react('hop'); } }
    if ((this.bubbleT -= dt) > 0) return; const l = this.open.map((w) => ({ w, a: this.asker(w) })).filter((q): q is { w: Wish; a: Actor } => !!q.a && !q.a.hidden && !q.a.asleep && !q.a.newborn && !q.a.bubble && q.a.brain.prio < PRIO.asked && this.w.camera.sees(q.a.head.x, 40)); if (!l.length || save.get().phase !== 'care') { this.bubbleT = 2; return; }
    const q = l[(Math.random() * l.length) | 0]; q.a.say(iconOf(q.w), WISH.bubbleFor); this.bubbleT = rand(...WISH.bubbleEvery);
  }
  private tapped(p: PandaId) { const w = this.open.find((q) => q.what !== 'hello' && (q.by === p || (q.who.length > 1 && q.who.includes(p) && !q.got.includes(p)))), t = this.t + 0.7; if (!w || save.get().phase !== 'care') return; const off = this.w.onTick(() => { if (this.t < t) return; off(); const a = this.w.actor(p); if (a && this.open.some((q) => q.id === w.id)) { const o = a.carrier ?? a; if (!o.hidden) o.say(iconOf(w), WISH.bubbleFor); } }); }
  /** 품에 안긴 쌍둥이를 엄마가 포대기에 내려놓고 곁을 지킨다. 그동안 아이가 만질 수 있다 */
  private showBabies(baby = this.w.actor('gom')) { const { actors, camera } = this.w, mom = this.w.actor('mom'); if (!mom || !baby) return; if (!camera.sees(baby.x, 60)) camera.panTo(baby.x); if (actors.some((a) => a.newborn && a.carrier)) void mom.brain.perform('laydown', function* (a) { yield* a.pose('sit', { sec: 0.6 }); a.lookAt(baby.x, baby.y, 3); a.express('tender', 4); yield* a.wait(24); }, PRIO.social); }
  private guide(dt: number) {
    const h = live.hint, s = save.get(); if (this.w.pointer.active) { this.touched = this.t; if (h?.auto) { live.hint = null; changed(); } }
    if (h && !h.auto && (h.left -= dt) <= 0) { live.hint = null; changed(); } if (h && this.t - this.touched > 7 && h.card && h.auto) { h.card = false; changed(); }
    if (s.day !== 1 || s.phase !== 'care' || live.hint || !this.calm || live.shown.size < s.done.length) return; const task = this.open[0]?.id; if (!task) return;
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
    const g = this.grateful[0]; if (g && live.shown.has(g.wish.id) && thank(w, g.wish, t - g.at)) this.grateful.shift(); if ((this.mendT -= dt) < 0) { this.mendT = 1; this.repair(); } this.wishes(dt);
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
