import { describe, expect, it } from 'vitest';
import { almost, EASY, factsOf, granted, groupOf, iconOf, wish, type Wish } from '../src/features/day/rules';
import { able, mend, newbornOf, pickWishes, possible, renewWishes, strictOn, themeOn, type Past, type Scene } from '../src/features/day/wishes';
import { nudgeText, wishText } from '../src/features/day/words';
import { ABILITY, CLOCK, FAMILY, PRICE, SLOT_IDS, WISH, type PandaId } from './wish-data';

const GOODS = Object.keys(PRICE) as (keyof typeof PRICE)[];
const familyOn = (day: number) => FAMILY.filter((p) => p.bornDay <= day).map(({ id, growth, bornDay }) => ({ id, growth, bornDay }));
/** 살림 형편 여러 가지: 아무것도 안 사는 집, 되는대로 사는 집, 사서 치워 두는 집, 다 가진 집, 잎만 모으는 집 */
const HOMES: Record<string, (day: number) => Pick<Scene, 'placed' | 'owned' | 'leaves'>> = {
  '빈 마을': () => ({ placed: {}, owned: [], leaves: 0 }),
  '하나씩 사는 집': (d) => { const n = Math.min(SLOT_IDS.length, Math.floor(d / 3)), items = GOODS.filter((g) => !g.startsWith('roof')).slice(0, n); return { placed: Object.fromEntries(items.map((g, i) => [SLOT_IDS[i], g])), owned: items, leaves: d % 7 }; },
  '사서 치워 둔 집': (d) => ({ placed: { [SLOT_IDS[0]]: null, roof: null }, owned: GOODS.slice(0, d % (GOODS.length + 1)), leaves: 0 }),
  '다 가진 집': () => { const items = GOODS.filter((g) => !g.startsWith('roof')); return { placed: { ...Object.fromEntries(items.slice(0, SLOT_IDS.length).map((g, i) => [SLOT_IDS[i], g])), roof: 'roof-blue' }, owned: GOODS, leaves: 99 }; },
  '지붕만 산 집': (d) => ({ placed: { roof: 'roof-plum' }, owned: ['roof-plum'], leaves: d % 5 }),
  '잎만 모으는 집': (d) => ({ placed: {}, owned: [], leaves: d * 5 }),
};
/** 하루하루 이어 가며 부탁을 고른다 */
function live(home: (day: number) => Pick<Scene, 'placed' | 'owned' | 'leaves'>, days = 120) {
  let past: Past[] = []; const asked: string[] = [], out: { scene: Scene; wishes: Wish[]; past: Past[]; asked: string[]; theme?: string }[] = [];
  for (let day = 1; day <= days; day++) { const scene: Scene = { day, family: familyOn(day), ...home(day) }, plan = pickWishes(scene, past, asked); out.push({ scene, wishes: plan.wishes, theme: plan.theme, past: structuredClone(past), asked: [...asked] }); past = [...past.filter((p) => p.day >= day - WISH.gap), { day, ids: plan.wishes.map((w) => w.id) }]; for (const w of plan.wishes) if (w.what === 'ride') asked.push('ride:' + w.x); }
  return out;
}
/** 하루에 네 번, 새 부탁이 올 때마다 다 들어주는(left: 마지막 몇 개는 남겨 두는) 아이 */
function busy(home: (day: number) => Pick<Scene, 'placed' | 'owned' | 'leaves'>, left = 0, days = 120) {
  let past: Past[] = []; const asked: string[] = [], out: { scene: Scene; wishes: Wish[]; kept: Wish[]; fresh: Wish[]; wave: number }[] = [];
  for (let day = 1; day <= days; day++) { const scene: Scene = { day, family: familyOn(day), ...home(day) }, today: string[] = []; let tasks: Wish[] = [];
    for (const wave of CLOCK.wishes) { const done = tasks.slice(0, 4 - left).map((w) => w.id), kept = tasks.filter((w) => !done.includes(w.id)), next = wave === CLOCK.wishes[0] ? pickWishes(scene, past, asked).wishes : renewWishes(scene, tasks, done, past, asked, wave), fresh = next.filter((w) => !kept.includes(w)); out.push({ scene, wishes: next, kept, fresh, wave }); tasks = next; today.push(...fresh.map((w) => w.id)); past = [...past.filter((p) => p.day >= day - WISH.gap && p.day !== day), { day, ids: [...today] }]; for (const w of fresh) if (w.what === 'ride') asked.push('ride:' + w.x); } }
  return out;
}
/** 규칙과 따로 쓴 "할 수 있는지" 검사. able 과 같은 실수를 하지 않게 표를 직접 본다 */
function impossible({ scene, w, p }: { scene: Scene; w: Wish; p: PandaId }): string | null {
  const f = FAMILY.find((m) => m.id === p)!, since = scene.day - f.bornDay, ab = ABILITY[f.growth], twinsNew = scene.day >= 5 && scene.day <= 8, baby = (p === 'gom' || p === 'hu') && twinsNew, there = Object.values(scene.placed).includes(w.x!);
  if (since < 0) return '아직 태어나지 않았다';
  if (baby && !(w.what === 'pet' || w.what === 'hug' || w.what === 'weigh' || w.what === 'check' || (w.what === 'feed' && w.x === 'milk'))) return '갓난아기에게 할 수 없다';
  if (p === 'mom' && twinsNew && ['ball', 'bubble', 'ride', 'play', 'weigh', 'check'].includes(w.what)) return '엄마는 아기를 안고 있다';
  if (w.what === 'feed' && w.x) { if (!baby && (f.taste as Record<string, number>)[w.x] < 1) return '싫어하는 먹이'; if (w.x === 'bamboo' && since < ab.bamboo) return '대나무를 못 먹는다'; }
  if (['ball', 'bubble', 'play'].includes(w.what) && since < ab.play) return '아직 못 논다';
  if (w.what === 'ride') { if (!there) return '없는 놀이기구'; if (['swing', 'slide', 'hammock'].includes(w.x!) && since < ab.ride) return '아직 못 탄다'; if (since < ab.play) return '아직 못 논다'; }
  if (w.what === 'place') { if (there) return '이미 놓여 있다'; if (!scene.owned.includes(w.x!) && scene.leaves < PRICE[w.x as keyof typeof PRICE]) return '살 수 없다'; }
  if (w.what === 'move' && !Object.entries(scene.placed).some(([k, v]) => v && k !== 'roof') && !GOODS.some((g) => !Object.values(scene.placed).includes(g) && (scene.owned.includes(g) || scene.leaves >= PRICE[g]))) return '꾸밀 것이 없다';
  if (w.what === 'lull' && p !== 'first' && p !== 'gom' && p !== 'hu') return '다 큰 판다'; if (w.what === 'lull' && p === 'first' && scene.day >= 12) return '이제 품에서 잠들지 않는다'; return null;
}
const isStrict = (w: Wish) => w.who.length === 1;

describe.each(Object.entries(HOMES))('판다의 부탁 1~120일: %s', (_name, home) => {
  const days = live(home);
  it('할 수 없는 부탁이 하나도 없다', () => { for (const { scene, wishes } of days) for (const w of wishes) { expect(possible(scene, w)).toBe(true); for (const p of w.who.length ? w.who : w.by ? [w.by] : []) expect([scene.day, w.id, impossible({ scene, w, p })]).toEqual([scene.day, w.id, null]); } });
  it('언제나 서로 다른 넷이고, 쉬운 것 하나와 밥 하나가 들어 있다', () => { for (const { scene, wishes } of days) { expect([scene.day, new Set(wishes.map((w) => w.id)).size, wishes.length]).toEqual([scene.day, 4, 4]); expect(wishes.some((w) => EASY.includes(w.what))).toBe(true); expect(wishes.some((w) => w.what === 'feed')).toBe(true); } });
  it('같은 부탁은 엿새 안에 다시 나오지 않는다', () => { for (const [i, { wishes }] of days.entries()) for (const old of days.slice(Math.max(1, i - WISH.gap), i)) for (const w of wishes) expect([i + 1, old.wishes.some((o) => o.id === w.id) && w.id]).toEqual([i + 1, false]); });
  it('하루에 한 갈래는 둘까지, 가족이 셋 이상이면 세 마리가 나온다', () => { for (const { scene, wishes } of days.slice(1)) { const n: Record<string, number> = {}; for (const w of wishes) n[groupOf(w)] = (n[groupOf(w)] ?? 0) + 1; expect([scene.day, Math.max(...Object.values(n)) <= WISH.perGroup]).toEqual([scene.day, true]); expect([scene.day, new Set(wishes.flatMap((w) => (w.by ? [w.by] : w.who))).size >= 3]).toEqual([scene.day, true]); } });
  it('같은 날 같은 형편이면 언제나 같은 부탁', () => { for (const d of days) expect(pickWishes(structuredClone(d.scene), d.past, d.asked).wishes).toEqual(d.wishes); });
  it('"꼭 이 판다"는 정해진 수만큼만, 이삼일째에는 하나', () => { for (const { scene, wishes } of days) expect([scene.day, wishes.filter(isStrict).length <= strictOn(scene.day)]).toEqual([scene.day, true]); for (const d of [2, 3]) expect(days[d - 1].wishes.filter(isStrict).length).toBe(1); });
  it('모든 부탁에 글과 그림이 있다', () => { for (const { wishes } of days) for (const w of wishes) { const t = wishText(w, (id) => FAMILY.find((f) => f.id === id)!.name); expect(t.length).toBeGreaterThan(4); expect(t.length).toBeLessThan(28); expect(iconOf(w)).toBeTruthy(); } });
});
describe.each(Object.entries(HOMES))('하루 네 번 새 부탁 1~120일: %s', (_name, home) => {
  it.each([0, 1, 3])('늘 넷이고, 할 수 있는 것이고, 같은 날 되풀이하지 않는다(남긴 것 %i개)', (left) => {
    const list = busy(home, left), byDay = new Map<number, string[]>();
    for (const { scene, wishes, kept, fresh, wave } of list) {
      const at = [scene.day, wave]; expect([...at, wishes.length, new Set(wishes.map((w) => w.id)).size]).toEqual([...at, 4, 4]); for (const w of kept) expect(wishes).toContain(w); expect(wishes.some((w) => w.what === 'feed') && wishes.some((w) => EASY.includes(w.what))).toBe(true); expect(wishes.filter(isStrict).length <= Math.max(strictOn(scene.day), kept.filter(isStrict).length)).toBe(true);
      const seen = byDay.get(scene.day) ?? []; byDay.set(scene.day, seen); for (const w of fresh) { expect([...at, w.id, possible(scene, w), seen.includes(w.id)]).toEqual([...at, w.id, true, false]); seen.push(w.id); for (const p of w.who.length ? w.who : w.by ? [w.by] : []) expect([...at, w.id, impossible({ scene, w, p })]).toEqual([...at, w.id, null]); }
      if (!left) expect([...at, new Set(wishes.map((w) => w.what + ':' + (w.x ?? ''))).size]).toEqual([...at, 4]); if (scene.day > 1 && !left) { const n: Record<string, number> = {}; for (const w of wishes) n[groupOf(w)] = (n[groupOf(w)] ?? 0) + 1; expect([...at, Math.max(...Object.values(n)) <= WISH.perGroup, new Set(wishes.flatMap((w) => (w.by ? [w.by] : w.who))).size >= 3]).toEqual([...at, true, true]); }
    }
  });
});
it('다 들어주는 아이에게도 어제 것이 되도록 다시 나오지 않는다', () => { for (const [name, home] of Object.entries(HOMES)) { const l = busy(home), ids = (d: number) => l.filter((q) => q.scene.day === d).flatMap((q) => q.fresh.map((w) => w.id)); let again = 0; for (let d = 6; d <= 120; d++) again += ids(d).filter((i) => ids(d - 1).includes(i)).length; expect([name, again / (115 * 16) < 0.1]).toEqual([name, true]); } });
describe('고르게 나오는지', () => {
  it('다섯 갈래가 열흘마다 다 나온다', () => { const days = live(HOMES['하나씩 사는 집']); for (let i = 1; i + 10 <= days.length; i++) { const seen = new Set(days.slice(i, i + 10).flatMap((d) => d.wishes.map(groupOf))); expect([i, [...seen].sort()]).toEqual([i, ['food', 'health', 'heart', 'home', 'play']]); } });
  it('첫날은 배우는 날: 누구에게든 네 가지', () => expect(live(HOMES['빈 마을'], 1)[0].wishes.map((w) => [w.what, w.by, w.who.length])).toEqual([['pet', undefined, 0], ['feed', undefined, 0], ['hug', undefined, 0], ['play', undefined, 0]]));
  it('나흘에 한 번은 이름 붙은 날이고 모두에게 하는 부탁이 있다', () => { for (const { scene, wishes, theme } of live(HOMES['다 가진 집'])) { expect(theme).toBe(themeOn(scene.day)); expect(wishes.some((w) => w.who.length > 1)).toBe(!!theme); } });
  it('새 물건과 새로 할 수 있게 된 일은 곧 부탁이 된다', () => { const home = (d: number) => ({ placed: d >= 20 ? { [SLOT_IDS[0]]: 'swing' } : {}, owned: d >= 20 ? ['swing'] : [], leaves: 0 }), days = live(home, 30); expect(days.slice(0, 19).some((d) => d.wishes.some((w) => w.what === 'ride'))).toBe(false); expect(days.slice(19, 27).some((d) => d.wishes.some((w) => w.x === 'swing'))).toBe(true); });
  it('여러 날 놀면 모든 종류가 나온다', () => { const seen = new Set(Object.values(HOMES).flatMap((h) => live(h).flatMap((d) => d.wishes.map((w) => w.what)))); expect([...seen].sort()).toEqual(['ball', 'brush', 'bubble', 'check', 'clean', 'feed', 'hello', 'hug', 'lull', 'move', 'pet', 'place', 'play', 'ride', 'spot', 'weigh']); });
});
describe('형편이 바뀌었을 때', () => {
  const scene: Scene = { day: 20, family: familyOn(20), placed: { [SLOT_IDS[0]]: 'swing' }, owned: ['swing'], leaves: 5 };
  it('기구를 치우면 같은 판다의 다른 놀이로, 잎을 써 버리면 아무 꾸미기로 바뀐다', () => {
    const l = [wish('ride', 'hu', { x: 'swing', who: ['hu'] }), wish('place', 'dad', { x: 'lantern' }), wish('pet', 'mom'), wish('feed', 'gom', { x: 'apple' })]; expect(mend(scene, l, [])).toBeNull();
    const after = { ...scene, placed: { [SLOT_IDS[0]]: null }, leaves: 0 }, m = mend(after, l, [])!; expect(m.map((w) => w.id)).toEqual(['hu:ball', 'dad:move', 'mom:pet', 'gom:feed:apple']); expect(m[0].who).toEqual(['hu']); expect(m.every((w) => possible(after, w))).toBe(true); expect(mend(after, l, ['hu:ride:swing', 'dad:place:lantern'])).toBeNull();
  });
});
describe('들어주기', () => {
  it('꼭 그 판다의 부탁은 그 판다에게만, 아니면 누구에게든', () => { const strict = wish('feed', 'gom', { x: 'apple', who: ['gom'] }), loose = wish('hug', 'dad'), fed = (p: PandaId, food: 'apple' | 'milk') => factsOf('fed', { panda: p, food, taste: 2 }); expect(granted([strict], fed('dad', 'apple'))).toEqual([]); expect(granted([strict], fed('gom', 'milk'))).toEqual([]); expect(granted([strict], fed('gom', 'apple'))).toEqual([{ id: strict.id, p: 'gom' }]); expect(granted([loose], factsOf('hugged', { panda: 'mom' }))).toEqual([{ id: loose.id, p: 'mom' }]); });
  it('다르게 해 주어도 꾸짖지 않고 누가 무엇을 바랐는지 안다', () => { const w = wish('feed', 'gom', { x: 'apple', who: ['gom'] }); expect(almost([w], factsOf('fed', { panda: 'dad', food: 'apple', taste: 2 }))).toEqual({ wish: w, other: true }); expect(almost([w], factsOf('fed', { panda: 'gom', food: 'milk', taste: 2 }))).toEqual({ wish: w, other: false }); expect(almost([w], factsOf('hugged', { panda: 'dad' }))).toBeNull(); expect(nudgeText(w, true, () => '콩')).toBe('콩도 사과를 먹고 싶대요'); });
  it('갓난아기 둘은 어느 쪽에게 해 주어도 되고, 품에 있으면 엄마째로 쓰다듬는다', () => { const w = wish('pet', 'gom', { who: ['gom'] }), n: PandaId[] = ['gom', 'hu']; expect(granted([w], factsOf('petted', { panda: 'hu', zone: 'back', favorite: false }, { newborn: n }), n)).toEqual([{ id: w.id, p: 'gom' }]); expect(granted([w], factsOf('petted', { panda: 'mom', zone: 'head', favorite: false }, { newborn: n, cradling: true }), n)).toEqual([{ id: w.id, p: 'gom' }]); expect(granted([w], factsOf('petted', { panda: 'mom', zone: 'head', favorite: false }, { newborn: n }), n)).toEqual([]); });
  it('갓난아기는 5~8일째에 있다', () => { for (let d = 1; d <= 30; d++) expect(newbornOf({ day: d, family: familyOn(d) }).length).toBe(d >= 5 && d <= 8 ? 2 : 0); });
  it('할 수 없는 일의 예', () => { const s: Scene = { day: 6, family: familyOn(6), placed: { a: 'swing', b: 'pond' }, owned: [], leaves: 0 }, of = (id: PandaId) => s.family.find((p) => p.id === id)!; expect(able(s, of('gom'), 'ball')).toBe(false); expect(able(s, of('gom'), 'brush')).toBe(false); expect(able(s, of('gom'), 'feed', 'milk')).toBe(true); expect(able(s, of('first'), 'ride', 'swing')).toBe(false); expect(able(s, of('first'), 'ride', 'pond')).toBe(true); expect(able(s, of('dad'), 'feed', 'carrot')).toBe(false); expect(able(s, of('dad'), 'ride', 'hammock')).toBe(false); expect(able(s, of('dad'), 'place', 'lantern')).toBe(false); });
});
