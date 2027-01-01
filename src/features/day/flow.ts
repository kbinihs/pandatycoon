// flow.ts — 하루가 흘러가는 순서: 반기기 → 축하 → 낮(부탁과 선물, 시각마다 새 부탁) → 해질녘 → 잠 → 그림 일기. 하루는 시계를 따라 간다
import { BED_CENTER, bus, CLOCK, DAY, game, PRIO, rand, registry, ui, WISH, type Actor, type GameEvents, type PandaId, type World } from '../../kit';
import { BED_ORDER, drowsy, settled, toBed, tucked } from './bed';
import { celebrate, prelude } from './celebrate';
import { showDiary } from './diary';
import { Gift } from './gift';
import { takePhoto } from './photo';
import { almost, CARE_EVENTS, factsOf, iconOf, type CareEvent, type Wish } from './rules';
import { beginDay, leavesIn, note, openGift, remember, renew, stamp, writeDiary, type Deed } from './state';
import { changed, live, save, sfx } from './store';
import { thank } from './thanks';
import { dueWave, finished, idle, nextText } from './time';
import { mend, newbornOf, pickWishes, renewWishes, type Scene } from './wishes';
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
  private t = 0; private started = false; private showing = false; private lastStamp = -9; private photoAt = 0; private gift: Gift | null = null;
  /** 시계를 마지막으로 읽은 실제 시각(ms) */ private clockAt = 0; /** 부탁을 다 들어주고 선물까지 연 뒤 논 시간(실제 초) */ private rested = 0; private yawnT = 0; private wokeAt = 0; /** 하나씩 잠자리로 가는 중 */ private bed: { t: number; todo: PandaId[]; next: number; panned: boolean } | null = null; private nightAt = -1; private diaryDue = false; private touched = 0; private guided: Record<string, number> = {};
  /** 다음 말풍선까지, 누구에게 해 줄지 살짝 알려 줄 것 */ private bubbleT = 5; private nudge: { wish: Wish; other: boolean; at: number } | null = null; private nudged = new Map<string, number>(); /** 고마워할 판다들 */ private grateful: { wish: Wish; at: number }[] = []; private mendT = 1;
  constructor(private w: World) {
    bus.on('dayStarted', (e) => this.begin(e.day)); bus.on('milestone', (m) => { save.change((s) => { s.pending.push(m.id); s.news.push(m.id); }); this.curtain(); });
    for (const k of CARE_EVENTS) bus.on(k, (e: GameEvents[CareEvent]) => this.record(k, e as never)); bus.on('tapped', (e) => this.tapped(e.panda)); bus.on('greeted', (e) => { if (e.day === game.day && !this.ready) this.due = true; });
    addEventListener('pointerdown', () => { this.finger = true; }, { capture: true, passive: true }); for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, () => { this.finger = false; this.lifted = this.t; }, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.keep(); }); addEventListener('pagehide', () => this.keep()); w.onTick((dt) => this.tick(dt));
  }
  /** 다른 장면이 끼어들어도 되는 한가한 때인지 */
  get calm() { return this.ready && !this.showing && !this.w.busy && !ui.quiet && !ui.scenes.length; }
  /** 손을 떼고 잠깐 지났는지 */
  private get lull() { return !this.finger && this.t - this.lifted > DAY.lull; }
  /** 창(가게, 수첩, 보호자 메뉴)을 보거나 놓을 자리를 고르는 중인지 */
  private get reading() { return !!registry.tools.find((t) => t.id === ui.tool)?.window || !!document.querySelector('.shade'); }
  /** 하루가 다음으로 넘어가는 순간(선물, 잠자리, 일기)의 약속: 창을 보는 중이거나 손이 닿아 있으면 기다리고, 열린 쟁반은 접는다. 아이가 다시 열면 그대로 쓸 수 있다 */
  private turn(): boolean { if (!this.lull || this.reading) return false; if (ui.tool) ui.pick(null); return true; }
  private curtain() { const s = save.get(); if (s.pending.length && s.phase !== 'night') this.hold ??= ui.hush(); }

  private begin(day: number) {
    const d = save.get(), plan = pickWishes({ ...sceneNow(), day }, d.past, d.asked);
    save.change((s) => beginDay(s, day, game.state.lastDate, plan)); this.gift?.remove(); this.gift = null; this.bed = null; this.nightAt = -1; this.diaryDue = false; this.ready = this.due = false; this.greetT = 0; this.hold?.(); this.hold = null; this.photoAt = 0; this.guided = {}; this.nudge = null; this.nudged.clear(); this.grateful = []; live.shown.clear(); live.fresh = null; live.hint = null; live.fly = null; live.card = false; live.tip = 0; changed();
    this.curtain(); bus.emit('dayTasks', { day, tasks: save.get().tasks.map((t) => t.what) }); this.tell();
  }
  /** 저장을 읽고 처음 한 번. 같은 날이면 그대로 잇는다 */
  private resume() {
    const s = save.get(); if (s.day !== game.day) return this.begin(game.day); live.shown = new Set(s.done); if (s.phase === 'dusk') this.w.setTime('dusk', 0); if (s.phase === 'night') { this.w.setTime('night', 0); this.diaryDue = s.read !== s.day; } changed(); this.curtain(); bus.emit('dayTasks', { day: s.day, tasks: this.open.map((t) => t.what) }); this.tell();
  }
  /** 아직 못 들어준 부탁. 밤이 되면 남은 것은 그냥 지나간다 */
  get open(): Wish[] { const s = save.get(); return s.phase === 'night' ? [] : s.tasks.filter((t) => !s.done.includes(t.id)); }
  /** 부탁한 먹이는 배가 불러도 먹고, 부탁한 놀이기구는 그 판다가 먼저 타게 다른 기능에 알려 준다 */
  private tell() { const l = this.open.flatMap((t) => (t.who.length ? t.who.filter((p) => !t.got.includes(p)) : t.by ? [t.by] : []).map((panda) => ({ panda, what: t.what, x: t.x ?? '' }))); bus.emit('wantedFood', l.filter((q) => q.what === 'feed').map((q) => ({ panda: q.panda, food: q.x }))); bus.emit('wantedRide', l.filter((q) => q.what === 'ride').map((q) => ({ panda: q.panda, toy: q.x }))); }
  private record<K extends CareEvent>(k: K, e: GameEvents[K]) {
    if (this.showing || !game.day) return; const p = 'panda' in e ? (e.panda as PandaId) : undefined, kind = DEED[k]; if (k === 'placed' && !(e as GameEvents['placed']).item) return; let fresh: string[] = []; const before = this.open, newborn = newbornOf(sceneNow());
    save.change((s) => {
      if (k === 'tapped' && p) s.taps[p] = (s.taps[p] ?? 0) + 1; if (kind) note(s, { k: kind, ...(p ? { p } : {}), ...('food' in e ? { x: e.food as string } : 'toy' in e ? { x: e.toy as string } : k === 'placed' ? { x: (e as GameEvents['placed']).item! } : {}) });
      const facts = factsOf(k, e, { taps: p ? s.taps[p] : 0, cradling: !!this.w.actor('gom')?.carrier, newborn }); fresh = stamp(s, facts, newborn);
      if (!fresh.length && kind) { const q = almost(before, facts, newborn); if (q && this.t - (this.nudged.get(q.wish.id) ?? -99) > WISH.nudgeAgain) this.nudge = { ...q, at: this.t + WISH.nudgeAfter }; } if (s.phase === 'night' && kind) writeDiary(s);
    });
    if (kind && !this.photoAt) this.photoAt = this.t + 0.9; if (kind) this.tell(); if (fresh.length) { for (const w of before) if (fresh.includes(w.id)) this.grateful.push({ wish: w, at: this.t }); if (this.nudge && fresh.includes(this.nudge.wish.id)) this.nudge = null; if (live.hint && fresh.includes(live.hint.task)) live.hint = null; } changed();
  }
  /** 잎을 다른 데 쓰거나 기구를 치워 들어줄 수 없게 된 부탁은 비슷한 것으로 바뀐다 */
  private repair() { if (this.reading || ui.tool === 'decor') return; const d = save.get(), l = d.phase !== 'night' ? mend(sceneNow(), d.tasks, d.done, d.past.find((p) => p.day === d.day)?.ids) : null; if (!l) return; save.change((s) => { s.tasks = l; remember(s); }); if (live.hint && !l.some((t) => t.id === live.hint!.task)) live.hint = null; this.tell(); changed(); }

  // ---------- 시계 ----------
  /** 놀고 있는 때인지. 반기는 동안, 축하 장면과 일기, 보호자 메뉴에서는 시계가 멈춘다. 앱이 가려지면 tick 자체가 오지 않는다 */
  private get playing() { return this.ready && !this.showing && !ui.scenes.length && !document.querySelector('.guardian, .full'); }
  /** 실제로 흐른 시간만큼 시계를 돌린다. 화면이 느려도 시계는 느려지지 않는다. 밤이 되면 멈춘다 */
  private clock() {
    const now = performance.now(), sec = Math.min(1, (now - this.clockAt) / 1000), s = save.get(); this.clockAt = now; if (!this.playing || s.phase === 'night' || s.hour >= CLOCK.night) return;
    this.rested = idle(s) ? this.rested + sec : 0; const was = Math.floor(s.hour * 10); s.hour = Math.min(CLOCK.night, s.hour + (sec * s.speed) / (CLOCK.minutes * 60)); if (Math.floor(s.hour * 10) !== was) this.keep(); // 날마다 수만 번 바뀌므로 화면과 저장에는 가끔만 알린다
  }
  private keep() { if (this.started) save.change(() => {}); }
  /** 하루의 빠르기. 시계만 빨라진다 */
  setSpeed(n: number) { if (!CLOCK.speeds.includes(n)) return; save.change((s) => { s.speed = n; }); if (live.tip) live.tip = Math.min(live.tip, 1.2); changed(); }
  /** 시험용: 시계를 앞으로 돌린다 */
  setHour(h: number) { save.change((s) => { s.hour = Math.min(CLOCK.night, Math.max(s.hour, h)); }); changed(); }
  /** 새 부탁이 올 시각이 지났거나 할 부탁이 없는 채로 조금 놀았으면, 들어준 칸을 새 부탁으로 바꾼다. 마지막 도장과 선물은 다 본 뒤에 */
  private refresh() {
    const s = save.get(), wave = dueWave(s, this.rested); if (!wave || this.grateful.length || (s.gifts && !this.gift) || this.gift?.opened || !this.lull || this.reading) return;
    if (!s.done.length) { save.change((d) => { d.wave = wave; }); return; }
    const tasks = renewWishes(sceneNow(), s.tasks, s.done, s.past, s.asked, wave); save.change((d) => renew(d, wave, tasks)); live.shown.clear(); live.fresh = null; if (live.hint && !tasks.some((t) => t.id === live.hint!.task)) live.hint = null; this.nudge = null; this.bubbleT = 2.5;
    sfx('found'); ui.say('새 부탁이 왔어요'); bus.emit('dayTasks', { day: s.day, tasks: this.open.map((t) => t.what) }); this.tell(); changed();
  }
  /** 밤에 다음 날 아침으로. 몇 번이든 된다. 보호자 메뉴와 같은 길을 쓴다 */
  morning() { if (save.get().phase !== 'night' || this.w.busy) return; live.card = false; changed(); bus.emit('skipDay', {}); }

  // ---------- 하루의 시작 ----------
  private async greeted() {
    this.due = false; const hold = this.hold, s = save.get(), list = s.phase === 'night' ? [] : s.pending.slice(-DAY.scenes), day = s.day; this.showing = true;
    try { if (list.length) await new Promise((ok) => setTimeout(ok, 500)); for (const id of list) if (game.day === day) await celebrate(this.w, id, () => save.change((d) => { d.pending = d.pending.filter((m) => m !== id); })); if (game.day === day && s.pending.length) save.change((d) => { d.pending = []; }); } finally { this.showing = false; hold?.(); if (this.hold === hold) this.hold = null; }
    if (game.day === day) { this.ready = true; this.touched = this.lastStamp = this.wokeAt = this.t; this.bubbleT = 2.5; const theme = save.get().theme; if (theme && s.phase === 'care' && s.wave === CLOCK.wishes[0] && !s.done.length) ui.say(THEME[theme], 3.6); }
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
    if ((this.bubbleT -= dt) > 0) return; const l = this.open.map((w) => ({ w, a: this.asker(w) })).filter((q): q is { w: Wish; a: Actor } => !!q.a && !q.a.hidden && !q.a.asleep && !q.a.newborn && !q.a.bubble && q.a.brain.prio < PRIO.asked && this.w.camera.sees(q.a.head.x, 40)); if (!l.length || this.bed) { this.bubbleT = 2; return; }
    const q = l[(Math.random() * l.length) | 0]; q.a.say(iconOf(q.w), WISH.bubbleFor); this.bubbleT = rand(...WISH.bubbleEvery);
  }
  private tapped(p: PandaId) { const w = this.open.find((q) => q.what !== 'hello' && (q.by === p || (q.who.length > 1 && q.who.includes(p) && !q.got.includes(p)))), t = this.t + 0.7; if (!w || this.bed) return; const off = this.w.onTick(() => { if (this.t < t) return; off(); const a = this.w.actor(p); if (a && this.open.some((q) => q.id === w.id)) { const o = a.carrier ?? a; if (!o.hidden) o.say(iconOf(w), WISH.bubbleFor); } }); }
  /** 품에 안긴 쌍둥이를 엄마가 포대기에 내려놓고 곁을 지킨다. 그동안 아이가 만질 수 있다 */
  private showBabies(baby = this.w.actor('gom')) { const { actors, camera } = this.w, mom = this.w.actor('mom'); if (!mom || !baby) return; if (!camera.sees(baby.x, 60)) camera.panTo(baby.x); if (actors.some((a) => a.newborn && a.carrier)) void mom.brain.perform('laydown', function* (a) { yield* a.pose('sit', { sec: 0.6 }); a.lookAt(baby.x, baby.y, 3); a.express('tender', 4); yield* a.wait(24); }, PRIO.social); }
  private guide(dt: number) {
    const h = live.hint, s = save.get(); if (this.w.pointer.active) { this.touched = this.t; if (h?.auto) { live.hint = null; changed(); } }
    if (h && !h.auto && (h.left -= dt) <= 0) { live.hint = null; changed(); } if (h && this.t - this.touched > 7 && h.card && h.auto) { h.card = false; changed(); }
    if (live.tip > 0 && ((live.tip -= dt) <= 0 || live.card)) { live.tip = 0; changed(); if (!live.card) this.next(); }
    if (s.day !== 1 || s.phase !== 'care' || live.hint || live.tip || !this.calm || live.shown.size < s.done.length) return; const task = this.open.find((t) => !t.by)?.id; if (!task) return; // 첫날 처음 받은 부탁만
    if (this.t - Math.max(this.touched, this.lastStamp + 0.8) > DAY.guideIdle * (1 + (this.guided[task] ?? 0) * 1.4)) { this.touched = this.t; this.hint(task, true); }
  }

  // ---------- 매 장면 ----------
  private tick(dt: number) {
    this.t += dt; if (!game.day) return; if (!this.started) { this.started = true; this.resume(); } this.clock(); const w = this.w, s = save.get(), t = this.t;
    if (!this.ready && !this.showing && w.actors.some((a) => a.brain.doing === 'greet')) { if (s.phase === 'night') { for (const a of w.actors) if (!a.newborn) void a.brain.perform('bedtime', tucked(a, w), PRIO.social); w.camera.panTo(BED_CENTER, true); } else prelude(w, s.pending); }
    if (!this.ready && !this.showing) { if (w.actors.some((a) => a.brain.doing === 'greet')) this.greetT += dt; if ((this.due || (this.hold && this.greetT > DAY.greetMax)) && !w.busy && (!this.hold || this.lull)) void this.greeted(); } // 안아 주는 중이거나 만지는 중이면 기다린다
    if (!this.ready || s.phase === 'dusk') this.bake(s.phase === 'night' || s.phase === 'dusk' ? ['sleep', 'stretch'] : null);
    if (!this.calm) return;
    const wait = s.done.find((k) => !live.shown.has(k));
    if (wait && t > this.lastStamp + DAY.stampGap) { this.lastStamp = t; live.shown.add(wait); live.fresh = wait; sfx('stamp'); changed(); } // 안아 주는 동안 찍힌 것은 돌아온 뒤에 보여 준다
    const g = this.grateful[0]; if (g && live.shown.has(g.wish.id) && thank(w, g.wish, t - g.at)) this.grateful.shift(); if ((this.mendT -= dt) < 0) { this.mendT = 1; this.repair(); } this.wishes(dt);
    if (this.photoAt && t > this.photoAt) { this.photoAt = 0; if (s.phase !== 'night' && w.time === 'day') this.shoot(); } this.guide(dt);
    if (s.gifts && !this.gift && !wait && s.phase !== 'night' && !this.bed && t > this.lastStamp + DAY.giftAfter && (t > this.lastStamp + DAY.giftWait || !w.actors.some((a) => a.brain.prio >= PRIO.asked)) && this.turn()) this.bring(); if (this.gift?.gone) { this.gift = null; this.after(); } if (!wait) this.refresh();
    if (s.phase === 'care' && s.hour >= CLOCK.dusk && !this.reading) this.sunset(); else if (s.phase === 'dusk') { if (this.bed || (s.hour >= CLOCK.night && !this.gift?.opened)) this.bedtime(dt); else this.yawns(dt); } if (s.phase === 'night') this.night();
  }
  /** 곧 쓸 포즈를 미리 굽는다 */
  private bake(poses: string[] | null) { if (poses) for (const a of this.w.actors) if (!a.panda.warm(5, poses)) return; }
  private shoot() { const p = takePhoto(this.w); if (p) save.change((s) => { s.photo = p; if (s.phase !== 'care') writeDiary(s); }); }

  // ---------- 선물 ----------
  private bring() {
    live.hint = null; ui.say('선물이 왔어요!'); this.gift = new Gift(this.w, {
      count: () => leavesIn(save.get()),
      cheer: () => { this.photoAt = this.t + 0.9; },
      pay: () => { let n = 0; save.change((s) => { n = openGift(s); }); if (n) { game.addLeaves(n); sfx('coin'); } },
    }); changed();
  }
  /** 선물을 연 뒤: 처음 한 번은 시계와 빠르기 버튼을 가리켜 알려 주고, 그다음부터는 새 부탁이 언제 오는지 한마디 */
  private after() { const s = save.get(); if (s.phase !== 'care') return; if (!s.told) { save.change((d) => { d.told = true; }); live.hint = null; live.tip = CLOCK.tip; changed(); } else this.next(); }
  /** 할 부탁이 없으면 무엇을 기다리는지 한마디. 오늘 것을 다 했으면 도장 자리에 그 말이 늘 있다 */
  private next() { const s = save.get(); if (!this.open.length && !finished(s)) ui.say(nextText(s), 3.2); }
  /** 선물 상자를 누른 손가락인지(도구를 들고 있어도, 판다가 앞에 있어도 열린다) */
  touches(x: number, y: number) { const g = this.gift; return !!g && !g.opened && Math.abs(x - g.x) < 62 && y < g.y + 14 && y > g.y - 118; }
  openGift() { this.gift?.open(); }

  // ---------- 해질녘과 밤 ----------
  /** 저녁 6시: 하늘이 물든다. 아직 놀 수 있고, 판다들은 하나둘 하품한다 */
  private sunset() { const w = this.w; save.change((s) => { s.phase = 'dusk'; writeDiary(s); }); this.yawnT = 3; w.setTime('dusk', DAY.duskSec); ui.say('해가 져요, 판다들이 졸린가 봐요', 3.6); w.actors.forEach((a) => { if (a.around) a.lookAt(a.x, 260, 2.4); }); }
  private yawns(dt: number) { if ((this.yawnT -= dt) > 0) return; const l = this.w.actors.filter((a) => a.around && !a.newborn && !a.asleep && !a.attending && a.brain.free(PRIO.social) && this.w.camera.sees(a.x, 40)), a = l[(Math.random() * l.length) | 0]; this.yawnT = a ? rand(...CLOCK.yawnEvery) : 3; if (a) void a.brain.perform('drowsy', drowsy(a), PRIO.social); }
  /** 저녁 7시: 시계가 멈추고 하나씩 잠자리로 간다. 모두 잠들면 밤이 된다 */
  private bedtime(dt: number) {
    const w = this.w;
    if (!this.bed) { if (this.t < this.wokeAt + 4 || !this.turn()) return; this.bed = { t: 0, todo: BED_ORDER.filter((id) => w.actor(id) && !w.actor(id)!.newborn), next: 1.6, panned: false }; live.hint = null; ui.say('이제 모두 자러 가요', 3.6); changed(); return; }
    const d = this.bed; d.t += dt; if (d.t > 3 && !d.panned && this.lull && !this.reading && !w.actors.some((a) => a.brain.prio >= PRIO.asked)) { d.panned = true; w.camera.panTo(BED_CENTER); } // 아이가 시킨 일(새 물건 써 보기)이나 자리 고르기가 끝난 뒤에 잠자리로
    if (d.t > d.next && d.todo.length) { const a = w.actor(d.todo[0]); if (!a) d.todo.shift(); else if (!a.attending && a.brain.free(PRIO.asked)) { d.todo.shift(); void a.brain.perform('bedtime', toBed(a, w), PRIO.social); d.next = d.t + DAY.bedGap + rand(-0.4, 0.6); } }
    if ((!d.todo.length && w.actors.every(settled)) || d.t > DAY.nightMax) {
      if (!this.turn()) return; this.bed = null; this.nightAt = this.t; this.diaryDue = true; live.hint = null; save.change((s) => { s.phase = 'night'; writeDiary(s); }); this.nudge = null; this.tell(); changed(); w.setTime('night', DAY.nightSec); }
  }
  private night() {
    if (!this.diaryDue || this.t < this.nightAt + DAY.nightSec * 0.7 + DAY.diaryAfter || !this.lull) return;
    if (ui.tool) { if (this.t - this.lifted > DAY.trayIdle) this.turn(); return; } if (this.reading) return; // 다른 일을 하는 중이면 기다린다
    this.diaryDue = false; save.change((d) => { d.read = d.day; }); const s = save.get(), e = s.diary.find((o) => o.day === s.day); if (e) showDiary(e, true);
  }
}
