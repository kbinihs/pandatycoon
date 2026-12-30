// wishes.ts — 누가 무엇을 바랄지 고르는 순수한 규칙. 같은 날 같은 시각, 같은 형편이면 언제 불러도 같다.
import { can, ageOn, stageOf } from '../../game/growth';
import { traitsOf } from '../../game/family';
import type { PandaRecord } from '../../game/state';
import { ABILITY, CLOCK, FOODS, PRICE, WISH, type Ability, type PandaId } from '../../game/tuning';
import { EASY, FIRST_DAY, groupOf, wish, type Group, type What, type Wish } from './rules';

type Rec = Pick<PandaRecord, 'id' | 'growth' | 'bornDay'>;
/** 부탁을 고를 때의 형편 */
export interface Scene { day: number; family: Rec[]; /** 자리 → 놓인 물건. 지붕 색은 'roof' 자리 */ placed: Record<string, string | null | undefined>; /** 산 적 있는 물건 */ owned: readonly string[]; leaves: number }
/** 지난 부탁: 그날의 '누가:무엇' */
export interface Past { day: number; ids: string[] }
export type Theme = 'cuddle' | 'feast' | 'health' | 'play';
export interface Plan { theme?: Theme; wishes: Wish[] }

// ---------- 할 수 있는 일인지 ----------
const goods = Object.keys(PRICE), isRoof = (id: string) => id.startsWith('roof-');
const has = (s: Scene, id: string) => Object.values(s.placed).includes(id);
/** 갓난아기가 있는 동안 엄마는 거의 내내 아기를 품에 안고 있다 */
export const newbornOf = (s: Pick<Scene, 'day' | 'family'>) => s.family.filter((p) => stageOf(ageOn(p, s.day)) === 'newborn').map((p) => p.id);
/** 놓을 수 있는 물건: 사 두었거나 지금 잎으로 살 수 있다 */
const placeable = (s: Scene, id: string) => goods.includes(id) && !has(s, id) && (s.owned.includes(id) || s.leaves >= PRICE[id as keyof typeof PRICE]);
/** 그 판다에게 지금 해 줄 수 있는 일인지. 이것이 false 인 부탁은 절대 나오지 않는다 */
export function able(s: Scene, p: Rec, what: What, x?: string): boolean {
  const newborn = newbornOf(s), baby = newborn.includes(p.id), busy = p.id === 'mom' && newborn.length > 0, may = (a: Ability) => can(p, a, s.day);
  if (baby) return what === 'pet' || what === 'hug' || what === 'weigh' || what === 'check' || (what === 'feed' && x === 'milk'); // 품에 안긴 채로도, 포대기에서도 되는 것만
  switch (what) {
    case 'feed': return !x || (!(busy && x === 'milk') && (x !== 'bamboo' || may('bamboo')) && (traitsOf(p).taste as Record<string, number>)[x] > 0);
    case 'ball': case 'bubble': case 'play': return may('play') && !busy;
    case 'ride': return !!x && !isRoof(x) && has(s, x) && may('play') && !busy && (!WISH.needsRide.includes(x) || may('ride'));
    case 'weigh': case 'check': return !busy; // 안고 있으면 체중계와 청진기는 아기 차지다
    case 'lull': return ageOn(p, s.day) < 2;
    case 'place': return !!x && placeable(s, x);
    case 'move': return Object.entries(s.placed).some(([k, v]) => v && k !== 'roof') || goods.some((g) => placeable(s, g));
    case 'twins': return false; default: return true;
  }
}
/** 부탁 하나가 지금도 들어줄 수 있는 것인지 */
export const possible = (s: Scene, w: Wish): boolean => {
  if (w.who.length > 1) return w.who.every((id) => { const p = s.family.find((o) => o.id === id); return !!p && able(s, p, w.what, w.x); });
  if (!w.by) return w.what === 'twins' ? s.family.some((p) => p.id === 'gom') : s.family.some((p) => able(s, p, w.what, w.x)); const p = s.family.find((o) => o.id === w.by); return !!p && able(s, p, w.what, w.x);
};

// ---------- 고르기 ----------
/** 날마다 정해진 차례로 나오는 난수 */
const dice = (seed: number) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const parse = (id: string) => { const [who, what, x] = id.split(':'); return { who, what: what as What, x }; };
/** 꼭 그 판다여야만 말이 되는 부탁 */
const PERSONAL: What[] = ['hello', 'spot', 'lull'];
/** 받는 판다가 없는 부탁(마당, 집) */
const NOBODY: What[] = ['clean', 'place', 'move'];
/** 부탁 넷 가운데 "꼭 이 판다"인 것의 수 */
export const strictOn = (day: number) => WISH.strict.reduce((n, [from, k]) => (day >= from ? k : n), 0);
export const themeOn = (day: number): Theme | undefined => (day >= WISH.themeEvery && day % WISH.themeEvery === 0 ? WISH.themes[(day / WISH.themeEvery - 1) % WISH.themes.length] : undefined);
/** 이름 붙은 날의 "모두에게" */
function together(s: Scene, theme: Theme): Wish | null {
  const round = Math.floor(s.day / (WISH.themeEvery * WISH.themes.length)), what: What = theme === 'feast' ? 'feed' : theme === 'play' ? 'play' : theme === 'cuddle' ? (['hug', 'pet'] as const)[round % 2] : (['check', 'brush', 'weigh'] as const)[round % 3], newborn = newbornOf(s);
  const who = s.family.filter((p) => !newborn.includes(p.id) && able(s, p, what)).map((p) => p.id); return who.length > 1 ? wish(what, undefined, { who }) : null;
}
interface Choice { p: PandaId; what: What; x?: string; w: number }
/** 이 판다가 바랄 수 있는 것 모두와 그 무게 */
function wants(s: Scene, p: Rec, asked: readonly string[]): Choice[] {
  const out: Choice[] = [], add = (what: What, w: number, x?: string) => { if (able(s, p, what, x)) out.push({ p: p.id, what, x, w }); }, newly = (a: Ability) => { const d = s.day - p.bornDay - ABILITY[p.growth][a]; return ABILITY[p.growth][a] > 0 && d >= 0 && d <= WISH.newFor; };
  add('pet', 3); add('hug', 3); add('hello', 2); add('spot', 2); add('lull', 2);
  for (const f of FOODS) add('feed', (f.id === 'bamboo' && newly('bamboo')) ? WISH.fresh : 1, f.id);
  const toy = newly('play') ? WISH.fresh : 1; add('ball', 1.5 * toy); add('bubble', 1.5 * toy);
  for (const id of new Set(Object.values(s.placed))) if (id) add('ride', (asked.includes('ride:' + id) ? 1.5 : WISH.fresh) * (newly('ride') && WISH.needsRide.includes(id) ? 2 : 1), id); // 새로 놓은 것과 새로 탈 수 있게 된 것이 먼저
  add('weigh', 1); add('brush', 1); add('check', 1); add('clean', 0.6); for (const g of goods) add('place', 1, g); add('move', 0.8); return out;
}
/** 아침의 부탁 네 가지. 첫날은 정해져 있고, 이름 붙은 날은 하나가 "모두에게"다 */
export function pickWishes(s: Scene, past: readonly Past[] = [], asked: readonly string[] = []): Plan {
  if (s.day <= 1) return { wishes: FIRST_DAY() }; const theme = themeOn(s.day), all = theme && together(s, theme), keep = all ? [all] : []; return { ...(all ? { theme } : {}), wishes: [...keep, ...draw(s, keep, past, asked, 0)] };
}
/** 새 부탁이 오는 시각: 들어준 칸만 새 부탁으로. 못 들어준 부탁은 그 자리에 그대로 둔다 */
export function renewWishes(s: Scene, tasks: readonly Wish[], done: readonly string[], past: readonly Past[], asked: readonly string[], wave: number): Wish[] {
  const fresh = draw(s, tasks.filter((t) => !done.includes(t.id)), past, asked, Math.max(0, CLOCK.wishes.indexOf(wave))); return tasks.map((t) => (done.includes(t.id) ? fresh.shift() ?? t : t));
}
/**
 * 남아 있는 부탁(keep)과 합쳐 넷이 되게 고른다: 맨손으로 되는 쉬운 것 하나, 밥 하나, 그리고 요즘 뜸했던 갈래에서 둘.
 * 오늘 나온 '누가 × 무엇'은 다시 나오지 않고 최근 며칠에 나온 것도 되도록 피한다. 한 갈래는 둘까지, 부탁하는 판다는 되도록 모두 다르다. 한 번에 두 칸이 채워지지 않게 넷은 모두 다른 일이다.
 */
function draw(s: Scene, keep: readonly Wish[], past: readonly Past[], asked: readonly string[], turn: number): Wish[] {
  const rand = dice(s.day + turn * 1009), recent = past.filter((q) => q.day <= s.day && s.day - q.day <= WISH.gap), log = recent.flatMap((q) => q.ids), last = new Map<string, number>(), newborn = newbornOf(s), out: Wish[] = []; for (const q of recent) for (const id of q.ids) last.set(id, Math.max(q.day, last.get(id) ?? 0));
  const since = (id: PandaId) => Math.min(WISH.gap + 1, Math.max(1, s.day - Math.max(0, ...recent.filter((q) => q.day < s.day && q.ids.some((i) => i.startsWith(id + ':'))).map((q) => q.day)))), ago = (q: Choice) => s.day - (last.get([q.p, q.what, ...(q.x ? [q.x] : [])].join(':')) ?? -99);
  const pool = s.family.flatMap((p) => wants(s, p, asked)), here = () => [...keep, ...out]; let strict = strictOn(s.day) - keep.filter((w) => w.who.length === 1).length;
  const count = (g: Group) => here().filter((w) => groupOf(w) === g).length;
  const take = (ok: (q: Choice) => boolean, rest = WISH.rest, twice = [false, true]): boolean => {
    for (const same of twice) for (const gap of rest) { // 먼저 아직 안 나온 판다 가운데서, 오래 안 나온 것부터
      const l = pool.filter((q) => ago(q) > gap && ok(q) && count(groupOf(q)) < WISH.perGroup && !here().some((w) => w.what === q.what && (!w.by || w.x === q.x || w.by === q.p || (newborn.includes(q.p) && newborn.includes(w.by)))) && (same || !here().some((w) => w.by === q.p)) && !(PERSONAL.includes(q.what) && strict < 1));
      if (!l.length) continue; const weight = (q: Choice) => q.w * since(q.p) * (last.has('all:' + q.what) ? 0.15 : 1) * /* 얼마 전 모두에게 해 준 것은 드물게 */ (newborn.includes(q.p) ? 1.6 : 1); let r = rand() * l.reduce((n, q) => n + weight(q), 0); const q = l.find((o) => (r -= weight(o)) <= 0) ?? l[l.length - 1];
      const only = strict > 0 && !NOBODY.includes(q.what); if (only) strict--; out.push(wish(q.what, q.p, { x: q.x, who: only ? [q.p] : [] })); return true;
    } return false;
  };
  // 쉬운 것과 밥은 언제나. 이름 붙은 날은 "모두에게"가 그 갈래의 한 자리를 대신한다
  const n = 4 - keep.length, easy = keep.some((w) => EASY.includes(w.what)), food = keep.some((w) => w.what === 'feed'), special = (g: Group, what: What) => groupOf({ what }) === g && !(g === 'heart' && EASY.includes(what));
  const order = (['play', 'health', 'home', 'heart'] as const).map((g) => ({ g, need: WISH.share[g] * (log.length / 4) - log.map(parse).filter((q) => special(g, q.what)).length - count(g) * 2 + rand() * 0.6 })).sort((a, b) => b.need - a.need).map((o) => o.g), first = rand() < 0.5;
  const base = () => { if (!easy && out.length < n) take((q) => EASY.includes(q.what)); if (!food && out.length < n) take((q) => q.what === 'feed'); }; if (first) base();
  // 갈래마다 요즘 안 나온 것을 먼저 찾고, 모자라면 다시 돌며 푼다. 손길 갈래는 쉬운 것의 자리를 남겨 둔다
  let left = n - (easy ? 0 : 1) - (food ? 0 : 1); for (const rest of [WISH.rest.slice(0, 1), WISH.rest]) for (const g of order) if (left > 0 && (g !== 'heart' || here().some((w) => EASY.includes(w.what)) || !count(g)) && take((q) => special(g, q.what), rest, [false])) left--; if (!first) base();
  while (out.length < n) if (!take(() => true)) break;
  const rank = (w: Wish) => (EASY.includes(w.what) ? 0 : w.what === 'feed' ? 1 : 2); return out.sort((a, b) => rank(a) - rank(b));
}
/** 오늘 안에 들어줄 수 없게 된 부탁(잎을 다른 데 썼다, 기구를 치웠다)을 비슷한 것으로 바꾼다. today: 오늘 이미 나온 것(되도록 피한다). 바뀐 것이 없으면 null */
export function mend(s: Scene, wishes: readonly Wish[], done: readonly string[], today: readonly string[] = []): Wish[] | null {
  let hit = false; const out = [...wishes];
  out.forEach((w, i) => { if (done.includes(w.id) || possible(s, w)) return; const p = s.family.find((o) => o.id === w.by), tries: What[] = groupOf(w) === 'home' ? ['move', 'ball', 'bubble', 'hug', 'pet'] : ['ball', 'bubble', 'hug', 'pet']; if (!p) return;
    for (const again of [false, true]) for (const what of tries) { const n = wish(what, p.id, { who: w.who.length && what !== 'move' ? [p.id] : [] }); if ((again || !today.includes(n.id)) && possible(s, n) && !out.some((o) => o.id === n.id)) { out[i] = n; hit = true; return; } } });
  return hit ? out : null;
}
