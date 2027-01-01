// celebrate.tsx — 새로운 일이 생긴 날의 짧은 장면. 그 판다가 실제로 해 보이고, 해낸 순간 축하한다.
import { useEffect, useReducer } from 'preact/hooks';
import { brush, bus, clamp, ellipse, game, GROUND, Icon, PRIO, prop, rand, SPOTS, TWINS, ui, WORLD, type Actor, type Entity, type MilestoneId, type PandaId, type Script, type World } from '../../kit';
import { cradle } from '../../behavior/library/baby';
import { askNames } from '../life/naming';
import { sfx } from './store';
import { fill, newsText } from './words';

type Play = (a: Actor | null, script: (a: Actor) => Script) => Promise<boolean>;
interface Stage {
  w: World; play: Play; actor(id: PandaId): Actor | null;
  /** (x, y)를 가운데 두고 너비 wide, 높이 tall 이 다 들어오게 당긴다 */ frame(x: number, y: number, wide: number, tall: number, sec?: number): void;
  /** 해낸 순간: 팡파르, 색종이, 한 문장 */ cheer(): void;
  prop<T extends Entity>(e: T): T; pause(sec: number): Promise<void>; readonly over: boolean;
}
const CENTER = SPOTS.gather.x, NEST = SPOTS.nest;

// ---------- 장면들 ----------
/** 다 자란 판디는 몸집이 커서 아기들 앞에 앉으면 가린다 */
const big = (a: Actor | null) => !!a && a.age >= 2;
/** 양옆에서 지켜보다가 해내면 함께 기뻐한다 */
const watch = (s: Stage, ids: PandaId[], x: number, y: number, gap: number, yay: () => boolean) => { let n = 0; for (const id of ids) { const a = s.actor(id); if (!a || a.newborn) continue; const side = n++ % 2 ? 1 : -1, back = Math.floor((n - 1) / 2); void s.play(a, function* (q) { yield* q.walkTo(x + side * (gap + back * 90), y - back * 16, { run: 0.6 }); yield* q.pose('sit', { sec: 0.4 }); while (!yay()) { q.lookAt(x, y + 20, 0.6); yield; } yield* q.wait(rand(0, 0.3)); q.express('happy', 4); q.hearts(2); yield* q.pose('cheer', { sec: 0.35 }); yield* q.wait(2.2); yield* q.pose('sit', { sec: 0.4 }); yield* q.wait(1); }); } };
/** 주인공이 아닌 식구는 옆으로 비켜 앉아 구경한다. 아직 잘 못 걷는 아기는 조금만 */
const aside = (s: Stage, leads: PandaId[], x: number, yay: () => boolean) => { let n = 0; for (const a of s.w.actors) { if (leads.includes(a.id) || !a.around || a.role !== 'kid') continue; const side = a.id === 'gom' ? -1 : a.id === 'hu' ? 1 : n++ % 2 ? 1 : -1, to = x + side * (a.canWalk ? 236 : 150); void s.play(a, function* (q) { yield* q.walkTo(to, a.canWalk ? 706 : 742, { run: 0.6 }); yield* q.pose('sit', { sec: 0.4 }); while (!yay()) { q.lookAt(x, 720, 0.6); yield; } q.express('happy', 4); yield* q.react('cheer'); yield* q.wait(1.6); }); } };
const SCENES: Record<MilestoneId, (s: Stage) => Promise<void>> = {
  async meet(s) { // 모두 손을 흔든다
    const up = s.w.actors.filter((a) => a.around), xs = up.map((a) => a.x); s.frame((Math.min(...xs) + Math.max(...xs)) / 2, 640, Math.max(...xs) - Math.min(...xs) + 280, 420); await s.pause(0.8); s.cheer();
    await Promise.all(up.map((a, i) => s.play(a, function* (q) { yield* q.wait(i * 0.18); q.express('happy', 3); yield* q.pose('wave', { sec: 0.35 }); q.hearts(2); yield* q.wait(2.3); yield* q.pose('sit', { sec: 0.4 }); })));
  },
  async 'first-roll'(s) { // 한 번은 벌러덩, 두 번째에 데굴데굴
    let yay = false; const x = CENTER - 70, y = 742; watch(s, ['mom', 'dad'], CENTER, 652, 168, () => yay); s.frame(CENTER, 668, 400, 380);
    await s.play(s.actor('first'), function* (a) {
      yield* a.walkTo(x, y, { run: 0.6 }); yield* a.pose('sit', { sec: 0.4 }); a.panda.lookAt(0, 0.1, 2); a.express('cheery', 1.6); yield* a.wait(0.9); a.express('surprised', 1.2); yield* a.pose('roll', { dir: 1, sec: 0.6 }); yield* a.wait(1.1); yield* a.pose('sit', { sec: 0.6 }); a.express('curious', 1.6); a.say('question', 1); yield* a.wait(0.9); a.hush(); yield* a.pose('walk', { dir: 1, sec: 0.35 }); yield* a.wait(0.3);
      for (let i = 0; i < 2; i++) { a.panda.react('tumble'); sfx('bounce'); let t = 0; while (a.panda.reacting) { const dt = yield; t += dt; if (t > 0.6 && t < 1.6) a.x += 74 * dt; } }
      yield* a.pose('sit', { sec: 0.35 }); a.express('surprised', 0.6); yield* a.wait(0.5); yay = true; s.cheer(); a.express('happy', 5); yield* a.pose('cheer', { sec: 0.3 }); a.hearts(4); yield* a.wait(2); yield* a.pose('sit', { sec: 0.4 }); yield* a.wait(0.3);
    });
  },
  async 'first-bamboo'(s) { // 쥐었다 놓쳤다가, 냠
    let yay = false; const x = CENTER, y = 744; watch(s, ['mom', 'dad'], x, 656, 172, () => yay); s.frame(x, 668, 400, 380);
    await s.play(s.actor('first'), function* (a) {
      yield* a.walkTo(x, y, { run: 0.5 }); yield* a.pose('sit', { sec: 0.4 }); a.say('bamboo', 1.8); a.express('curious', 3); yield* a.wait(0.9); yield* a.pose('reach', { sec: 0.4 }); yield* a.wait(0.5);
      const stick = s.prop(new Stick(a.x + 4, a.y - 74)); a.express('surprised', 1); yield* a.pose('sit', { sec: 0.35 }); yield* a.wait(0.8); a.lookAt(stick.x, stick.y, 2); a.express('shy', 1.6); yield* a.wait(1.1); stick.gone = true; a.panda.held = null; a.express('cheery', 6); yield* a.pose('eat', { sec: 0.5 }); yield* a.wait(1.4); sfx('crunch'); yield* a.wait(1.2); yay = true; s.cheer(); a.express('happy', 5); a.hearts(4); sfx('munch'); yield* a.wait(3.4); yield* a.pose('sit', { sec: 0.4 }); a.express('happy', 2); yield* a.wait(0.5);
    });
  },
  'twins-born': (s) => birth(s), 'twins-new': (s) => birth(s),
  'twins-move': (s) => moving(s),
  async 'eyes-open'(s) { // 감고 있던 눈이 반짝
    const babies = s.w.actors.filter((a) => a.newborn), shut = new Set(babies.map((b) => b.panda)), off = s.w.onDraw('under', () => { for (const p of shut) p.blink = 1; }); let yay = false;
    try {
      void s.play(s.actor('mom'), function* (a) { yield* a.walkTo(NEST.x + 4, NEST.y - 14); yield* a.pose('sit', { sec: 0.4 }); a.express('tender', 4); while (!yay) { a.lookAt(NEST.x, NEST.y, 0.6); yield; } a.express('happy', 4); a.hearts(3); yield* a.wait(3.5); });
      void s.play(s.actor('first'), function* (a) { yield* a.walkTo(NEST.x + (big(a) ? 196 : -138), NEST.y + (big(a) ? 14 : 32), { run: 0.6 }); yield* a.pose('sit', { sec: 0.4 }); a.express('curious', 6); while (!yay) { a.lookAt(NEST.x, NEST.y - 20, 0.6); yield; } a.express('happy', 4); yield* a.react('hop'); a.hearts(2); yield* a.wait(2); });
      s.frame(NEST.x - 14, NEST.y - 40, 196, 190, 1.8); await s.pause(3.4); if (s.over) return; for (const b of babies) { b.panda.react('squeak'); sfx('heartbeat'); } await s.pause(1.2);
      for (const b of babies) { shut.delete(b.panda); b.panda.blink = 0; const h = b.head; s.w.fx.burst('spark', h.x, h.y - 8, { n: 5, k: 0.5, spread: 50 }); sfx('found'); await s.pause(0.7); } yay = true; s.cheer(); await s.pause(3.6);
    } finally { off(); }
  },
  async 'twins-baby'(s) { // 셋이 나란히 폴짝
    let yay = false; const kids: [PandaId, number][] = [['gom', -112], ['first', 0], ['hu', 112]]; watch(s, ['mom', 'dad'], CENTER, 648, 104, () => yay); s.frame(CENTER, 668, 400, 380); const here = new Set<PandaId>();
    const all = kids.map(([id, dx]) => s.play(s.actor(id), function* (a) { a.x = clamp(a.x, CENTER + dx - 90, CENTER + dx + 90); a.y = Math.max(a.y, 690); yield* a.walkTo(CENTER + dx, 752, { run: 0.5 }); yield* a.pose('sit', { sec: 0.4 }); here.add(id); yield* a.until(() => here.size >= kids.length, 8); yield* a.wait(id === 'gom' ? 1.1 : id === 'hu' ? 0.1 : 0.4); if (!yay) { yay = true; s.cheer(); } a.express('happy', 5); yield* a.react(id === 'gom' ? 'wonder' : 'hop'); yield* a.pose('cheer', { sec: 0.3 }); a.hearts(3); yield* a.wait(2.2); yield* a.pose('sit', { sec: 0.4 }); })); await Promise.all(all);
  },
  'first-child': (s) => taller(s, ['first']), 'first-grown': (s) => taller(s, ['first']), 'twins-child': (s) => taller(s, ['gom', 'hu']), 'twins-grown': (s) => taller(s, ['gom', 'hu']),
  async 'first-steps'(s) { // 넘어져도 다시, 엄마 품까지
    let yay = false, home = 0; const mom = s.actor('mom'), to = CENTER + 96; s.frame(CENTER + 4, 672, 430, 380); watch(s, ['dad'], CENTER - 20, 630, 96, () => yay); aside(s, ['gom', 'hu'], CENTER + 10, () => yay);
    void s.play(mom, function* (a) { yield* a.walkTo(to + 56, 676, { run: 0.6 }); yield* a.pose('reach', { sec: 0.4 }); a.express('happy', 30); while (!yay) { a.lookAt(CENTER, 740, 0.6); yield; } a.hearts(5); yield* a.pose('cheer', { sec: 0.4 }); yield* a.wait(2.4); yield* a.pose('sit', { sec: 0.4 }); a.express('tender', 3); yield* a.wait(1); });
    const step = (id: PandaId, x: number, y: number, late: number) => s.play(s.actor(id), function* (a) {
      a.x = x; a.y = y; a.dir = 1; yield* a.pose('sit', { sec: 0.3 }); a.lookAt(to, 640, 2); yield* a.wait(1 + late); if (id === 'gom') { a.express('shy', 2); a.say('question', 1.3); yield* a.wait(1.3); a.hush(); } a.express('cheery', 6); const mid = x + (to - x) * (id === 'hu' ? 0.45 : 0.6); yield* a.walkTo(mid, y); a.express('surprised', 0.9); a.panda.S.jelly.d += 1.6; sfx('bounce'); yield* a.pose('sit', { sec: 0.22 }); yield* a.wait(0.9); a.express('cheery', 6); yield* a.walkTo(to - (id === 'hu' ? 14 : 100), y); yield* a.pose('sit', { sec: 0.35 }); a.express('happy', 6); if (++home > 1 || !s.actor('gom')) { yay = true; s.cheer(); } yield* a.until(() => yay, 9); yield* a.pose('cheer', { sec: 0.3 }); a.hearts(3); yield* a.wait(2.4); yield* a.pose('sit', { sec: 0.4 });
    }); await Promise.all([step('hu', CENTER - 130, 730, 0), step('gom', CENTER - 160, 772, 0.5)]);
  },
};
/** 등 돌리고 앉은 엄마… 돌아보면 품에 쌍둥이. 아직 이름이 없는 아기면 그 자리에서 아이가 이름을 짓는다 */
async function birth(s: Stage) {
  const mom = s.actor('mom')!, babies = s.w.actors.filter((a) => a.newborn); let yay = false; s.frame(NEST.x - 6, NEST.y - 62, 400, 420, 1.6);
  const see = (id: PandaId, x: number, y: number) => void s.play(s.actor(id), function* (a) { yield* a.walkTo(x, y, { run: 0.5 }); yield* a.pose('sit', { sec: 0.4 }); a.express('curious', 8); while (!yay) { a.lookAt(NEST.x, NEST.y - 80, 0.6); yield; } a.express('happy', 5); a.hearts(3); if (id === 'first') { yield* a.react('hop'); yield* a.pose('cheer', { sec: 0.3 }); yield* a.wait(1.6); yield* a.pose('sit', { sec: 0.4 }); } yield* a.wait(4); a.lookAt(NEST.x, NEST.y - 60, 4); a.express('tender', 4); yield* a.wait(3); });
  see('dad', NEST.x - 196, 640); if (big(s.actor('first'))) see('first', NEST.x + 172, 694); else see('first', NEST.x - 132, 748); // 아기들을 가리지 않는 자리
  const born = s.play(mom, function* (a) {
    try {
      for (const b of babies) b.carrier = a; a.x = NEST.x + 4; a.y = NEST.y - 12; yield* a.pose('back', { sec: 0.5 }); yield* a.wait(1.6); for (let i = 0; i < 3; i++) { sfx('heartbeat'); a.panda.S.jelly.d += 0.9; a.hearts(1, 0.7); yield* a.wait(0.85); }
      a.panda.babies = babies.map((b) => b.panda); a.express('tender', 30); yield* a.pose('cradle', { sec: 0.9 }); for (const b of babies) { b.panda.react('squeak'); sfx('pop'); yield* a.wait(0.35); } yay = true; s.cheer(); a.hearts(6, 0.8); s.frame(NEST.x + 4, NEST.y - 78, 190, 210, 2.6); yield* a.wait(2.6); if (babies.some((b) => b.rec.unnamed)) { let named = false, t = 0; void write().then(() => { named = true; }); while (!named) { t += yield; if (t > 3) { t = 0; babies[Math.random() < 0.5 ? 0 : 1]?.panda.react('squeak'); } } yield* a.wait(0.4); } names(s, a, babies); for (let i = 0; i < 4; i++) { babies[i % 2]?.panda.react('squeak'); a.hearts(2, 0.55); yield* a.wait(1.15); }
    } finally { for (const b of babies) b.carrier = null; a.panda.babies = []; tags = []; bump(); }
  }); if (await born) void mom.brain.perform('nurse', (a) => cradle(a, s.w, 40), PRIO.social); // 장면이 끝나도 계속 안고 있는다
}
/** 다 자란 쌍둥이가 손을 흔들고 옆 마을로 간다. 이웃이 되는 기쁜 날이다 */
async function moving(s: Stage) {
  const away = TWINS.map((id) => s.actor(id)).filter((a): a is Actor => !!a?.guest), home = s.w.actors.filter((a) => !a.guest && a.around), x = CENTER, y = 768; let ready = 0, yay = false; const c = s.w.camera, off = () => away.every((a) => a.x > Math.min(GROUND.x1 - 12, c.x + c.viewW / 2 + a.width / 2)); // 둘 다 화면 밖으로 걸어 나갔는지
  s.frame(x, 632, 470, 540); const seat: Partial<Record<PandaId, [number, number]>> = { mom: [-150, 628], first: [0, 612], dad: [150, 628] };
  const stay = home.map((a, i) => s.play(a, function* (q) { const [dx, at] = seat[a.id] ?? [0, 620]; yield* q.walkTo(x + dx, at, { run: 0.6 }); yield* q.pose('sit', { sec: 0.4 }); while (!yay) { q.lookAt(x, y - 40, 0.6); yield; } yield* q.wait(i * 0.15); q.express('happy', 9); yield* q.pose('wave', { sec: 0.35 }); q.hearts(3); if (!away.length) { yield* q.wait(3); return; } yield* q.until(off, 16); q.hearts(2); yield* q.wait(0.6); yield* q.pose('sit', { sec: 0.4 }); }));
  if (!away.length) { await s.pause(2.4); yay = true; s.cheer(); }
  away.forEach((a, i) => void s.play(a, function* (q) {
    const side = i ? 1 : -1; yield* q.walkTo(x + side * 104, y, { run: 0.5 }); yield* q.pose('sit', { sec: 0.4 }); q.panda.lookAt(0, 0.12, 5); q.express('cheery', 3); ready++; yield* q.until(() => ready >= away.length, 9); yield* q.wait(0.2); if (!yay) { yay = true; s.cheer(); } q.express('happy', 12); yield* q.pose('wave', { sec: 0.35 }); q.hearts(5); yield* q.wait(2.4 + (i ? 0 : 0.5));
    q.say('house', 3); yield* q.walkTo(GROUND.x1, y - 8, { run: i ? 0.7 : 0.9 }); yield* q.wait(4);
  })); await Promise.all(stay);
}
/** 키 재기: 어제 자리에서 오늘 자리로 눈금이 쑥 */
async function taller(s: Stage, ids: PandaId[]) {
  let yay = false; const x = CENTER, y = 762, list = ids.map((id) => s.actor(id)).filter((a): a is Actor => !!a); if (!list.length) { s.cheer(); return s.pause(3); } const two = list.length > 1, wide = list[0]?.width ?? 120, tall = Math.max(...list.map((a) => a.y - a.headTop.y)) * 1.1, side = (i: number) => (two ? (i ? 1 : -1) * (wide * 0.5 + 24) : -10), ruler = s.prop(new Ruler(two ? x : x - 10 + wide * 0.5 + 16, y - 20, (tall * 1.3) / 220));
  watch(s, (['mom', 'dad'] as PandaId[]).filter((id) => !ids.includes(id)), x, 640, 184, () => yay); aside(s, ids, x, () => yay); s.frame(x, 652, 420, 400);
  await Promise.all(list.map((a, i) => s.play(a, function* (q) { yield* q.walkTo(x + side(i), y, { run: 0.4 }); yield* q.pose('sit', { sec: 0.4 }); q.lookAt(ruler.x, y - 200, 2); yield* q.wait(0.6); yield* q.pose('stretch', { sec: 0.5 }); const top = ruler.y - q.headTop.y; ruler.from ||= top * 0.72; ruler.to = Math.max(ruler.to, top); yield* q.wait(1.6); yield* q.pose('sit', { sec: 0.4 }); if (!yay) { yay = true; s.cheer(); } q.express('happy', 5); yield* q.pose('cheer', { sec: 0.3 }); q.hearts(4); yield* q.wait(2.6); yield* q.pose('sit', { sec: 0.4 }); yield* q.wait(0.4); })));
}
class Ruler implements Entity { gone = false; from = 0; to = 0; private v = 0; private t = 0; constructor(public x: number, public y: number, private k: number) {} update(dt: number) { this.t += dt; if (this.to) this.v += ((this.to - (this.v || this.from)) * Math.min(1, dt * 2.2)); if (!this.v) this.v = this.from; } draw(g: CanvasRenderingContext2D) { g.save(); g.globalAlpha = Math.min(1, this.t * 2); prop(g, 'day-ruler', this.x, this.y, this.k); if (this.v) { g.translate(this.x, this.y - this.v); brush(g, 'day-mark', () => ellipse(0, 0, 26, 5), [236, 116, 98], { line: 0.3 }); } g.restore(); } }
class Stick implements Entity { gone = false; private vy = -40; private a = 0.4; private floor: number; constructor(public x: number, public y: number) { this.floor = y + 74; } get sortY() { return this.floor + 6; } update(dt: number) { this.vy += 900 * dt; this.y += this.vy * dt; if (this.y > this.floor) { this.y = this.floor; if (this.vy > 60) sfx('step'); this.vy *= -0.35; } else this.a += dt * 3; } draw(g: CanvasRenderingContext2D) { prop(g, 'bamboo', this.x - 22 * Math.cos(this.a), this.y - 34, 0.75, this.a * 0.6); } }

/** 이름을 짓는 동안에는 "누르면 넘어가요"를 감춘다 */
const write = async () => { writing = true; bump(); await askNames(); writing = false; bump(); };
/** 갓 태어난 쌍둥이 머리 위의 이름표 */
function names(s: Stage, mom: Actor, babies: Actor[]) { sfx('page'); tags = babies.map((b, i) => ({ name: b.rec.name, at: () => { const c = s.w.camera, p = c.toScreen(mom.x + (i ? 1 : -1) * 47 * mom.k, mom.y - 44 * mom.k); return p; }, i })); bump(); }

// ---------- 화면 ----------
interface Tag { name: string; i: number; at(): { x: number; y: number } }
let title = '', tags: Tag[] = [], skip: (() => void) | null = null, writing = false; const subs = new Set<() => void>(), bump = () => { for (const f of [...subs]) f(); };
const BITS = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, d: (i % 9) * 0.13, s: 2.2 + (i % 5) * 0.35, id: ['petal', 'star', 'heart', 'spark'][i % 4], z: 22 + (i % 4) * 5, r: (i * 71) % 360 }));
function Show() {
  const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { const g = () => f(undefined as never); subs.add(g); return () => { subs.delete(g); }; }, []);
  return <button type="button" class="day-show" aria-label="넘어가기" onClick={() => skip?.()}>
    <i class="day-edge" />{title && <><div class="day-confetti" aria-hidden>{BITS.map((b, i) => <span key={i} style={{ left: `${b.x}%`, animationDelay: `${b.d}s`, animationDuration: `${b.s}s`, rotate: `${b.r}deg` }}><Icon id={b.id} size={b.z} /></span>)}</div><p class="day-title">{title}</p></>}
    {tags.map((t) => { const p = t.at(); return <b key={t.i} class="day-tag" style={{ left: `${p.x}px`, top: `${p.y}px`, animationDelay: `${t.i * 0.35}s` }}>{t.name}</b>; })}
    {!writing && <span class="day-skip">누르면 넘어가요</span>}
  </button>;
}
const NEEDS: Partial<Record<MilestoneId, [PandaId, string[]][]>> = { 'first-roll': [['first', ['roll', 'ball', 'walk', 'cheer']]], 'first-bamboo': [['first', ['eat', 'reach', 'cheer']]], 'twins-born': [['mom', ['back', 'cradle']]], 'twins-new': [['mom', ['back', 'cradle']]], 'first-steps': [['mom', ['reach']]], 'first-child': [['first', ['stretch']]], 'first-grown': [['first', ['stretch']]], 'twins-child': [['gom', ['stretch']], ['hu', ['stretch']]], 'twins-grown': [['gom', ['stretch']], ['hu', ['stretch']]] };
/** 반기는 동안의 준비: 곧 쓸 포즈를 굽고, 쌍둥이가 태어나는 날에는 엄마가 등을 돌리고 비밀을 지킨다 */
export function prelude(w: World, pending: MilestoneId[]) {
  const birthday = pending.includes('twins-born') || pending.includes('twins-new');
  const m0 = w.actor('mom'); if (birthday && m0?.brain.doing === 'greet') for (const b of w.actors) if (b.newborn && !b.carrier) b.carrier = m0; // 포즈를 굽는 동안에도 비밀이 새지 않게
  for (const m of pending) for (const [id, poses] of NEEDS[m] ?? []) { const a = w.actor(id); if (a && !a.panda.warm(6, poses)) return; }
  const mom = w.actor('mom'), babies = w.actors.filter((a) => a.newborn); if (!birthday || !mom || !babies.length || mom.brain.doing !== 'greet') return;
  void mom.brain.perform('secret', function* (a): Script { try { for (const b of babies) b.carrier = a; a.x = NEST.x + 4; a.y = NEST.y - 12; a.panda.to('back', { sec: 0.2 }); let t = 0, next = 2; while (t < 40) { t += yield; if (t > next) { next = t + 3.4; a.say(t < 4 ? 'heart' : 'surprise', 1.8); } } } finally { for (const b of babies) b.carrier = null; } }, PRIO.social);
}
/** 이사하는 날의 한 문장. 자리에는 벌써 다음 아기의 기록이 있으므로 떠난 판다의 이름으로 */
const BYE = '{gom}와 {hu}가 다 자라서 옆\u00a0마을로 이사해요', lastName = (id: PandaId) => game.state.alumni.filter((a) => a.id === id).at(-1)?.name ?? game.panda(id).name;
/** 장면 하나를 처음부터 끝까지. 아이가 톡 누르면 넘어간다. seen 은 해낸 순간(또는 넘긴 때) 한 번 부른다 */
export async function celebrate(w: World, id: MilestoneId, seen: () => void) {
  const back = ui.hush(), props: Entity[] = [], cast = new Set<Actor>(); let over = false, told = false, began = w.t, close = () => {}; const tell = () => { if (!told) { told = true; seen(); } };
  title = ''; tags = []; let quit = () => {}; const stopped = new Promise<void>((ok) => { quit = ok; }); skip = () => { if (w.t - began > 1.2) { over = true; for (const a of cast) if (a.brain.doing === 'show') a.brain.stop(); quit(); } };
  const st: Stage = {
    w, get over() { return over; }, actor: (q) => w.actor(q), prop: (e) => { props.push(e); w.entities.push(e); return e; },
    play: (a, script) => { if (!a || over) return Promise.resolve(false); cast.add(a); return a.brain.perform('show', script, PRIO.scene); },
    pause: (sec) => new Promise((ok) => { const t0 = w.t, off = w.onTick(() => { if (over || w.t - t0 >= sec) { off(); ok(); } }); }),
    frame: (x, y, wide, tall, sec = 1) => { const c = w.camera, z = clamp(Math.min(c.w / wide, (c.h * 0.8) / tall), c.base * 0.8, Math.min(c.base * 2.6, 2.9)), half = c.h / 2 / z; c.focus(x, Math.min(y, WORLD.bottom + 34 - half), z, sec); },
    cheer: () => { tell(); title = id === 'twins-move' ? fill(BYE, lastName) : newsText(id, (q) => w.actor(q)?.rec.name ?? game.panda(q).name); sfx('fanfare'); bump(); },
  };
  close = ui.scene(() => <Show />); const day = bus.on('dayStarted', () => { over = true; quit(); });
  try { await Promise.race([SCENES[id](st), stopped]); if (!over) await st.pause(0.7); } catch (e) { console.error('[축하]', e); }
  if (id === 'twins-move') { game.change((s) => { for (const a of s.alumni) a.waved = true; }); w.syncActors(); } await write(); // 넘겼거나 지난번에 못 지었어도 이름은 꼭 묻는다
  over = true; day(); tell(); skip = null; for (const e of props) e.gone = true; for (const a of cast) { if (a.brain.doing === 'show') a.brain.stop(); a.panda.clearExpress(); } if (w.camera.closeUp) w.camera.release(); title = ''; tags = []; close(); back(); await new Promise<void>((ok) => { const t0 = w.t, off = w.onTick(() => { if (w.t - t0 > 0.9) { off(); ok(); } }); });
}
