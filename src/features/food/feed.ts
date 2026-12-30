// feed.ts — 먹이를 건네고, 대답(먹는다·고개 돌린다·놓친다·배부르다)에 맞는 장면을 이어 준다.
import { bus, defineSlice, FAMILY, FEED, FOODS, game, josa, pick, PRIO, ui, type Actor, type FoodId, type PandaId, type Script, type Spot, type Taste, type World } from '../../kit';
import { foodIcon, hold, type Held } from './art';
import { Dropped, frontLine, inView, toss } from './drop';
import { fumble, glide, heldSize, sfx, sniff, STYLE, type Meal } from './eat';
import { Nursery } from './nurse';
import { answer, eat, isFull, type Tummy } from './rules';

export const save = defineSlice('food', { initial: () => ({ tummy: {} as Partial<Record<PandaId, Tummy>>, /** 먹어 본 것과 횟수 */ tried: {} as Partial<Record<PandaId, Partial<Record<FoodId, number>>>> }) });
export const tasteOf = (id: PandaId, f: FoodId): Taste => FAMILY.find((m) => m.id === id)!.taste[f];
export const tried = (id: PandaId, f: FoodId) => save.get().tried[id]?.[f] ?? 0;
const now = () => Date.now() / 1000, label = (f: FoodId) => FOODS.find((o) => o.id === f)!.label;
const remember = (id: PandaId, f: FoodId) => save.change((d) => { const t = (d.tried[id] ??= {}); t[f] = (t[f] ?? 0) + 1; });
const swallow = (id: PandaId) => save.change((d) => { d.tummy[id] = eat(d.tummy[id], now()); });

export class Feeder {
  /** 땅에 놓인 먹이 */ ground: Dropped[] = []; private next = new Map<PandaId, FoodId>(); private nursery: Nursery; private told = new Set<string>();
  constructor(private w: World) {
    this.nursery = new Nursery(w, (a) => { this.finish(a, 'milk', tasteOf(a.id, 'milk')); (a.carrier ?? a).hearts(2, 0.5); });
    w.onTick((dt) => { this.ground = this.ground.filter((d) => !d.gone); for (const d of this.ground) if (!d.taken && d.landed && (d.wait -= dt) <= 0) this.call(d); }); bus.on('dayStarted', () => { save.get().tummy = {}; this.ground.forEach((d) => { d.gone = true; }); });
  }
  private full(a: Actor, f: FoodId) { return isFull(save.get().tummy[a.id], now(), a.temper.hungry, tasteOf(a.id, f)); }
  private say(key: string, text: string) { if (this.told.has(key)) return; this.told.add(key); ui.say(text, 3.2); }
  private ask(a: Actor, f: FoodId) { return answer({ food: f, taste: tasteOf(a.id, f), newborn: a.newborn, bamboo: game.can(a.id, 'bamboo'), full: this.full(a, f), first: !tried(a.id, f) }); }

  /** 아이가 판다에게 먹이를 건넸다 */
  give(a: Actor, f: FoodId, from: Spot) {
    if (this.w.busy) return; const babies = a.panda.babies.length ? this.w.actors.filter((b) => b.carrier === a) : []; sfx('pop', a);
    if (a.newborn) return this.suckle([a], f, from); if (babies.length && f === 'milk') return this.suckle(babies, f, from);
    a.panda.perk(); a.release(); if (a.brain.doing?.startsWith('eat:')) { this.next.set(a.id, f); a.say(foodIcon(f), 1.4); return; } // 먹는 중이면 다음에
    a.panda.stopReaction(); a.lookAt(from.x, from.y, 0.8); void a.brain.perform('eat:' + f, this.meal(a, f, from), PRIO.asked).then(() => { const n = this.next.get(a.id); this.next.delete(a.id); if (n && a.brain.free(PRIO.asked)) this.give(a, n, { x: a.x, y: a.head.y - 90 }); });
    for (const o of this.w.others(a)) if (o.temper.hungry > 0.5 && !o.asleep && o.distance(a) < 420) o.lookAt(a.head.x, a.head.y, 2.4);
  }
  /** 빈 땅에 놓았다. 가까운 판다가 와서 먹는다 */
  put(f: FoodId, x: number, y: number) { while (this.ground.length >= FEED.ground) this.ground.shift()!.gone = true; this.lay(new Dropped(f, inView(this.w, x, 24), Math.min(Math.max(y, 590), frontLine(this.w)), 0, 0.62, { z: 60 }, (d) => { d.wait = 0; }), 0.7); }
  private lay(d: Dropped, wait: number = FEED.leftover) { d.wait = wait; this.ground.push(d); this.w.entities.push(d); }

  private suckle(babies: Actor[], f: FoodId, from: Spot) {
    for (const b of babies) { if (this.nursery.drinking(b)) continue; const say = this.ask(b, f); if (say === 'eat') this.nursery.start(b); else { b.panda.react('squeak'); if (say === 'milk') { b.say(foodIcon('milk'), 2.4); this.w.fx.burst(foodIcon(f), from.x, from.y - 20, { n: 1, k: 0.5, spread: 1 }); this.say('milk', '아기는 우유만 먹을 수 있어요'); } else { b.hearts(1, 0.45); b.say('zzz', 1.8); } } }
  }

  /** 먹이가 닿을 자리로 나온다. 쟁반이나 앞의 판다에 가리면 앞줄로 */
  private seat(a: Actor): Spot | null {
    const w = this.w, line = frontLine(w), lies = a.panda.can('eat-belly') && a.role === 'dad', head = 305 * a.panda.scale * a.k, feet = 190 * a.panda.scale * a.k, x = lies ? inView(w, a.x, a.dir < 0 ? head : feet, a.dir < 0 ? feet : head) : inView(w, a.x, a.width / 2), hid = w.others(a).some((o) => o.y > a.y && o.y - a.y < 130 && Math.abs(o.x - a.x) < (o.width + a.width) * 0.3), y = hid ? line : Math.min(a.y, line);
    return Math.hypot(x - a.x, y - a.y) < 16 ? null : { x, y };
  }
  /** 누워 먹을 자리를 내준다. 옆에 있던 판다는 뒤로 가서 구경한다 */
  private clear(a: Actor) {
    const x0 = a.x - (a.dir < 0 ? 200 : 140), x1 = a.x + (a.dir < 0 ? 140 : 200);
    for (const o of this.w.others(a)) if (o.y > a.y - 60 && o.x > x0 - o.width * 0.4 && o.x < x1 + o.width * 0.4 && o.brain.free(PRIO.asked)) void o.brain.perform('watch', function* (q) { if (q.asleep) return; const s = q.x < a.x ? -1 : 1; yield* q.walkTo(a.x + s * Math.max(60, Math.abs(q.x - a.x) * 0.8), a.y - 84, { run: 0.3 }); yield* q.pose('sit', { sec: 0.4 }); q.express('curious', 2); for (let i = 0; i < 5; i++) { q.lookAt(a.head.x, a.head.y, 1.5); yield* q.wait(1.2); } }, PRIO.social);
  }
  private *meal(a: Actor, f: FoodId, from: Spot): Script {
    const w = this.w; if (a.asleep) { a.panda.react('mumble'); yield* a.wait(0.5); a.say(foodIcon(f), 1.6); a.express('sleepy', 0.9); yield* a.pose('sit', { sec: 0.6 }); a.panda.perk(); a.express('surprised', 0.8); yield* a.wait(0.4); }
    a.hush(); const say = this.ask(a, f), m = hold(f), size = heldSize(a);
    if (say === 'full') { w.fx.burst(foodIcon(f), from.x, from.y - 20, { n: 1, k: 0.55, spread: 1, rise: 60 }); sfx('nope', a); yield* a.pose('sit', { sec: 0.3 }); yield* a.pose('eat-full', { sec: 0.35 }); this.say('full' + a.id, `${josa(a.rec.name, '은/는')} 배가 불러요`); yield* a.wait(2.3); yield* a.pose('sit', { sec: 0.4 }); a.express('happy', 1.6); yield* a.wait(0.8); return; }
    const to = this.seat(a); let lying: Dropped | null = null;
    try {
      a.sortY = 2000; if (to) { // 앞자리에 놓아 주면 와서 줍는다
        const t = toss(w, f, from, () => to, size, 0.5); a.express('cheery', 2); yield* a.until(() => t.done, 1); lying = new Dropped(f, to.x, to.y + 8, 0, size, { z: 6, vy: 90 }); lying.taken = true; w.entities.push(lying); yield* a.walkTo(to.x, to.y, { run: 0.3 + a.temper.bold * 0.7 }); a.panda.held = m; lying.gone = true; yield* this.course(a, m, say, a.id === 'hu'); return;
      }
      a.panda.held = m; if (a.panda.pose !== 'sit') yield* a.pose('sit', { sec: 0.3 }); const gulp = a.id === 'hu' && say === 'eat', shy = a.id === 'gom';
      if (gulp) { // 기다리지 못하고 뛰어올라 덥석
        const t = toss(w, f, from, () => ({ x: a.x, y: a.head.y + a.head.r * 0.5 }), size, 0.5, 40); a.express('surprised', 0.6); a.panda.to('reach', { sec: 0.2 }); let u = 0; while (!t.done) { u += (yield) / 0.5; a.panda.hop = Math.sin(Math.min(1, u) * Math.PI * 0.5) * 46; } a.panda.S.jelly.d -= 1; yield* this.course(a, m, say, true); return;
      }
      const t = toss(w, f, from, () => (shy ? { x: a.x, y: a.y - 6 } : { x: a.x, y: a.head.y + a.head.r * 1.15 }), size); a.panda.to(shy ? 'sit' : 'reach', { sec: 0.28 }); if (!shy) a.express('cheery', 1.2); yield* a.until(() => t.done, 1.5); a.panda.S.jelly.d += 0.7; sfx('pop', a); yield* this.course(a, m, say, false);
    } finally { if (lying) lying.gone = true; a.sortY = null; a.panda.hop = 0; a.panda.held = null; }
  }
  /** 먹이를 받은 다음부터 */
  private *course(a: Actor, m: Held, say: 'milk' | 'drop' | 'refuse' | 'eat' | 'full', leap: boolean): Script {
    const taste = tasteOf(a.id, m.food), w = this.w; if (leap && a.panda.hop > 0) { let h = a.panda.hop; while (h > 0) { h -= (yield) * 330; a.panda.hop = Math.max(0, h); } a.panda.S.jelly.d += 1.2; }
    if (say === 'drop') { yield* this.slip(a, m); return; } if (say === 'refuse') { yield* this.nope(a, m); return; }
    if (taste === 0) { a.express('curious', 1.2); m.bite = 0.4; yield* a.pose(a.id === 'gom' ? 'sit' : 'eat-one', { sec: 0.35 }); a.panda.lookAt(-1, 0, 0.6); yield* a.wait(0.6); a.panda.lookAt(1, 0, 0.6); yield* a.wait(0.6); } // 누가 보나 두리번
    const q: Meal = { a, w, m, taste, bitten: false, savor: () => { if (taste === 2) { a.express('bliss', 2.2); const h = a.head; w.fx.burst('star', h.x, h.y - h.r * 0.5, { n: 5, k: 0.75, spread: h.r * 2.4, rise: 50, stagger: 0.05 }); sfx('found', a); } else if (taste === 1) a.express('happy', 1); else a.express('composed', 1.4); } };
    if (a.role === 'dad') this.clear(a); let over = false; try { yield* STYLE[a.id](q); over = true; } finally { if (q.bitten) { this.finish(a, m.food, taste); if (!over) a.panda.held = null; } }
    yield* a.pose('sit', { sec: 0.4 }); yield* this.thanks(a, taste);
  }
  /** 다 먹고 나서: 좋아하는 만큼 다르게 */
  private *thanks(a: Actor, taste: Taste): Script {
    if (taste === 2) { a.express('happy', 3); a.hearts(5, 0.75); a.say('heart', 2.2); yield* a.react({ mom: 'nod', dad: 'wiggle', first: 'hop', gom: 'giggle', hu: 'wiggle' }[a.id]); } else if (taste === 1) { a.express(a.id === 'gom' ? 'shy' : 'happy', 2); a.hearts(2, 0.6); a.panda.lookAt(0, 0.1, 2); yield* a.wait(1.2); } else { a.express('composed', 1.6); a.panda.lookAt(-1, -0.4, 1.6); a.say('note', 1.6); yield* a.wait(1.5); }
  }
  private finish(a: Actor, f: FoodId, taste: Taste) {
    remember(a.id, f); swallow(a.id); bus.emit('fed', { panda: a.id, food: f, taste }); if (taste === 0) return this.say('ate' + a.id + f, `어, ${josa(a.rec.name, '이/가')} ${josa(label(f), '을/를')} 먹었어요!`);
    if (taste === 2 && game.discover(a.id, 'food:' + f)) { ui.say(`${josa(a.rec.name, '은/는')} ${josa(label(f), '을/를')} 제일 좋아해요!`, 3.8); a.hearts(5); }
  }
  /** 시큰둥: 킁킁 맡아 보고 고개를 홱. 먹이는 옆에 내려놓는다 */
  private *nope(a: Actor, m: Held): Script {
    if (a.id === 'gom') yield* sniff({ a, w: this.w, m, taste: 0, bitten: false, savor() {} }, 0.7); else { m.bite = 0.25; yield* a.pose('eat-one', { sec: 0.4 }); a.express('curious', 2); yield* glide(m, 'v', 1, 0.3); yield* glide(m, 'bite', 0.62, 0.45); yield* a.wait(0.75); m.v = 0; a.express('surprised', 0.4); yield* a.wait(0.35); }
    m.v = 0; a.express('sulky', 2.6); sfx('nope', a); yield* a.pose('eat-no', { sec: 0.32 }); const seen = tried(a.id, m.food); remember(a.id, m.food); if (!seen) ui.say(`${josa(a.rec.name, '은/는')} ${josa(label(m.food), '이/가')} 별로래요`, 3.2); yield* a.wait(1.7);
    this.leave(a, m, 1); m.level = 4; yield* a.pose('sit', { sec: 0.4 }); a.express('composed', 2); a.panda.lookAt(-0.9, -0.3, 1.8); a.say('note', 1.8); yield* a.wait(1.8);
  }
  private leave(a: Actor, m: Held, d: -1 | 1) { const l = new Dropped(m.food, a.x + d * a.width * 0.62, a.y + 8, m.level, heldSize(a), { z: 60 * a.k, vx: d * 30 }, (q) => { q.wait = 0; }); l.no.add(a.id); this.lay(l); }
  /** 아직 대나무가 어려운 아기: 앙 물어 보지만 쏙 빠진다. 두 번 해 보고 깔깔 웃는다 */
  private *slip(a: Actor, m: Held): Script {
    const q: Meal = { a, w: this.w, m, taste: 1, bitten: true, savor() {} }; if (a.id === 'gom') yield* sniff(q, 0.6);
    m.bite = 0.2; yield* a.pose('eat-two', { sec: 0.4 }); a.express('cheery', 1.4); yield* glide(m, 'bite', 1, a.id === 'hu' ? 0.15 : 0.45); m.chew = 0.8; for (let i = 0; i < 3; i++) { sfx('munch', a); yield* a.wait(0.22); } m.chew = 0; yield* fumble(q, a.x > this.w.camera.x ? -1 : 1);
    m.bite = 0.2; yield* a.pose('eat-two', { sec: 0.35 }); a.express('composed', 1.2); yield* glide(m, 'bite', 1, 0.5); m.chew = 0.8; yield* a.wait(0.5); m.chew = 0; a.express('surprised', 0.8); sfx('bounce', a); this.leave(a, m, a.x > this.w.camera.x ? -1 : 1); m.level = 4; yield* a.pose('sit', { sec: 0.3 }); a.panda.lookAt(0, 0.15, 2); yield* a.wait(0.7); a.express('happy', 2.2); yield* a.react('giggle'); a.say(foodIcon(pick(['milk', 'apple'])), 2); this.say('slip' + a.id, `${a.rec.name}에게 대나무는 아직 미끄러워요`); yield* a.wait(1);
  }
  /** 땅에 놓인 먹이를 보고 누가 올까: 먹고 싶고, 가깝고, 씩씩한 판다부터 */
  private call(d: Dropped) {
    d.wait = 2.5; const w = this.w, want = (a: Actor) => tasteOf(a.id, d.food) * 0.7 + a.temper.bold * 0.6 + a.temper.hungry * 0.4 - a.distance(d) / 500;
    const l = w.actors.filter((a) => a.around && !a.asleep && !a.attending && !d.no.has(a.id) && a.brain.free(PRIO.asked) && !a.panda.babies.length && a.distance(d) < FEED.smell && !this.full(a, d.food) && !(d.food === 'bamboo' && !game.can(a.id, 'bamboo')) && tasteOf(a.id, d.food) > 0).sort((p, q) => want(q) - want(p)), a = l[0]; if (!a) return;
    d.taken = true; const self = this; void a.brain.perform('eat:' + d.food, function* () {
      const m = hold(d.food); m.level = Math.min(2, d.level); let got = false; try { a.panda.perk(); a.lookAt(d.x, d.y, 1.4); a.say(foodIcon(d.food), 1.4); a.express('surprised', 0.6); yield* a.wait(0.6); yield* a.walkTo(d.x + (a.x < d.x ? -1 : 1) * a.width * 0.3, Math.min(d.y, frontLine(w)), { run: 0.4 + a.temper.bold * 0.6 }); yield* a.pose('sit', { sec: 0.3 }); got = d.gone = true; a.panda.held = m; yield* self.course(a, m, 'eat', false); } finally { if (!got) d.taken = false; a.panda.held = null; }
    }, PRIO.asked);
  }
  /** 먹이 바구니를 열었다: 다들 쳐다보고, 쟁반에 가린 판다는 뒤로 물러앉는다 */
  open() { requestAnimationFrame(() => { const w = this.w, line = frontLine(w); for (const a of w.actors) { if (!a.around || a.asleep) continue; a.panda.perk(); a.panda.lookAt((w.camera.x - a.x) / 400, 0.8, 1.6); a.express(a.temper.hungry > 0.6 ? 'cheery' : 'curious', 1.8); if (a.y > line + 4 && a.brain.free(PRIO.asked)) void a.brain.perform('makeway', function* (q) { yield* q.wait(0.3); yield* q.walkTo(q.x, line - 4); yield* q.pose('sit', { sec: 0.4 }); q.panda.lookAt(0, 0.3, 3); yield* q.wait(3); }, PRIO.social); } }); }
}
