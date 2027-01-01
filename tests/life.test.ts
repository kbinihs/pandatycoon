import { describe, expect, it } from 'vitest';
import { readBackup, writeBackup } from '../src/features/backup/file';
import { daysToNews } from '../src/features/day/time';
import { diaryText } from '../src/features/day/words';
import { pickWishes, possible, type Past, type Scene } from '../src/features/day/wishes';
import { favorites, since } from '../src/features/notebook/rules';
import { traitsOf } from '../src/game/family';
import { Game } from '../src/game/game';
import { ageOn, milestonesOn, stageOf } from '../src/game/growth';
import { makeTwins, spareNames, unlike } from '../src/game/life';
import { newGame } from '../src/game/state';
import { FAMILY, LIFE, MILESTONES } from '../src/game/tuning';
import { GENES, inherit, PRESETS, type GeneKey } from '../src/panda/dna';
import { migrate } from '../src/save/migrate';

const until = (day: number, g = new Game()) => { while (g.day < day) g.advanceDay({ date: '2026-12-30' }); return g; }, ids = (day: number) => milestonesOn(day).map((m) => m.id);
/** 다르게 셈해 본 기대값: 며칠째에 몇 번째 무리가 태어난 지 며칠째인지 */
const cohort = (day: number) => ({ n: Math.floor((day - 5) / 42), t: (((day - 5) % 42) + 42) % 42 });
describe('쌍둥이 자리의 순환', () => {
  it('첫 무리는 정해진 날 그대로, 그다음은 47일째부터 되풀이', () => {
    const news: [number, string][] = []; for (let d = 1; d <= 93; d++) for (const id of ids(d)) news.push([d, id]);
    expect(news).toEqual([[1, 'meet'], [2, 'first-roll'], [3, 'first-bamboo'], [5, 'twins-born'], [7, 'eyes-open'], [9, 'twins-baby'], [12, 'first-child'], [16, 'first-steps'], [25, 'first-grown'], [30, 'twins-child'], [43, 'twins-grown'], [45, 'twins-move'], [47, 'twins-new'], [49, 'eyes-open'], [51, 'twins-baby'], [58, 'first-steps'], [72, 'twins-child'], [85, 'twins-grown'], [87, 'twins-move'], [89, 'twins-new'], [91, 'eyes-open'], [93, 'twins-baby']]);
    expect(FAMILY.filter((m) => m.growth === 'twin').map((m) => m.bornDay)).toEqual([LIFE.first, LIFE.first]); for (const m of MILESTONES) expect(ids(m.day)).toContain(m.id);
  });
  it('1~200일째: 날마다 식구 수, 나이, 새로운 일, 부탁 넷', () => {
    const g = new Game(); let past: Past[] = [];
    for (let day = 1; day <= 200; day++) {
      g.advanceDay({ date: '2026-12-30' }); const { n, t } = cohort(day), away = day < 5 || t >= 40; expect([day, g.family.length]).toEqual([day, away ? 3 : 5]); expect(g.state.alumni.length).toBe(day < 45 ? 0 : 2 * (n + (t >= 40 ? 1 : 0)));
      expect(['mom', 'dad', 'first'].every((id) => g.family.some((p) => p.id === id))).toBe(true); if (!away) for (const id of ['gom', 'hu'] as const) expect([day, g.stage(id)]).toEqual([day, t < 4 ? 'newborn' : t < 25 ? 'baby' : t < 38 ? 'child' : 'adult']);
      const next = daysToNews(day, g.twinsBorn); expect(next).toBeGreaterThan(0); for (let i = 1; i < next; i++) expect(ids(day + i)).toEqual([]); expect(ids(day + next).length).toBeGreaterThan(0); expect(daysToNews(day)).toBe(next); // 처음 무리의 날로 물어도 같다
      const s: Scene = { day, family: g.family, placed: { a: 'slide', b: 'pond' }, owned: ['slide', 'pond'], leaves: 3 }, w = pickWishes(s, past).wishes; expect([day, w.length]).toEqual([day, 4]); for (const q of w) expect(possible(s, q)).toBe(true); past = [...past, { day, ids: w.map((q) => q.id) }].slice(-7);
    }
  });
  it('이사하면 옆 마을에 남고, 새 기록은 비어 있다. 지난날의 이름은 그날 살던 판다의 것', () => {
    const g = until(44); g.discover('gom', 'food:milk'); g.rename('hu', '누룽이'); until(45, g); expect(g.state.alumni.map((a) => [a.id, a.name, a.left, a.found])).toEqual([['gom', '누누', 45, ['food:milk']], ['hu', '누룽이', 45, []]]); expect(stageOf(ageOn(g.state.alumni[0], 200))).toBe('adult');
    expect(g.leaving.length).toBe(2); expect(g.discover('gom', 'pet:back')).toBe(false); until(47, g); expect(g.leaving).toEqual([]); const b = g.panda('gom'); expect([b.bornDay, b.found, b.unnamed]).toEqual([47, [], true]); g.rename('gom', '해님'); expect(g.panda('gom').unnamed).toBeUndefined();
    expect([g.nameOn('gom', 20), g.nameOn('gom', 45), g.nameOn('gom', 47), g.nameOn('first', 20)]).toEqual(['누누', '누누', '해님', '판디']); expect(since(47, 52)).toEqual({ 'twins-new': 47, 'eyes-open': 49, 'twins-baby': 51 });
  });
  it('지난 그림 일기는 그날 살던 판다의 이름과 얼굴로', () => {
    const g = until(47); g.rename('gom', '해님'); until(55, g); const say = (day: number) => diaryText({ day, deeds: [{ k: 'feed', p: 'gom', x: 'milk' }], news: [] }, (id, d) => g.nameOn(id, d)); expect([20, 45, 47, 53].map(say)).toEqual(['누누에게 우유를 주었어요', '누누에게 우유를 주었어요', '해님에게 우유를 주었어요', '해님에게 우유를 주었어요']);
    const age = (id: 'gom' | 'first', day: number) => ageOn(g.resident(id, day), day); expect([age('gom', 9), age('gom', 45), age('gom', 51), age('first', 1), age('first', 25)]).toEqual([1, 3, 1, 1, 3]); expect(g.resident('gom', 45).dna).toEqual(g.state.alumni[0].dna); expect(g.resident('gom', 53)).toBe(g.panda('gom')); expect(g.resident('gom', 45).dna.seed).not.toBe(g.panda('gom').dna.seed); expect(g.resident('mom', 20)).toBe(g.panda('mom'));
  });
});
describe('씨앗으로 만든 아기', () => {
  const pairs = Array.from({ length: 100 }, (_, i) => makeTwins(PRESETS.mom, PRESETS.dad, i + 1));
  it('생김새가 허용 범위 안이고 얼굴이 무너지지 않는다(씨앗 200개와 백 무리)', () => {
    for (const d of [...Array.from({ length: 200 }, (_, i) => inherit(PRESETS.mom, PRESETS.dad, i + 1)), ...pairs.flatMap((p) => [p.gom.dna, p.hu.dna])]) {
      for (const k of Object.keys(GENES) as GeneKey[]) { expect(d[k]).toBeGreaterThanOrEqual(GENES[k][0]); expect(d[k]).toBeLessThanOrEqual(GENES[k][1]); } expect(d.patchSize).toBeLessThanOrEqual(1.22 - 0.0035 * (52 - d.patchTilt) + 1e-9); if (d.patchSize < 0.88) expect(d.eyeSize).toBeLessThanOrEqual(1.04);
    }
  });
  it('둘은 서로 달라 보이고, 언제 만들어도 같다', () => { for (const p of pairs) expect(unlike(p.gom.dna, p.hu.dna)).toBeGreaterThan(LIFE.differ * 0.85); expect(makeTwins(PRESETS.mom, PRESETS.dad, 3)).toEqual(pairs[2]); expect(new Set(pairs.flatMap((p) => [p.gom.dna.seed, p.hu.dna.seed])).size).toBe(200); });
  it('성격과 취향: 우유와 또 하나를 아주 좋아하고, 둘의 취향이 다르고, 한마디가 있다', () => {
    for (const { gom, hu } of pairs) { for (const b of [gom, hu]) { const v = Object.values(b.taste); expect(b.taste.milk).toBe(2); expect(v.filter((t) => t === 2).length).toBe(2); expect(v.filter((t) => t === 0).length).toBeLessThanOrEqual(1); expect(b.about.length).toBeGreaterThan(5); for (const t of Object.values(b.temper)) { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(1); } } expect(gom.petSpot).not.toBe(hu.petSpot); expect(gom.taste).not.toEqual(hu.taste); expect(gom.temper.bold).toBeLessThan(hu.temper.bold); }
    expect(new Set(pairs.flatMap((p) => [p.gom.about, p.hu.about])).size).toBeGreaterThan(7);
  });
  it('기록에 있는 취향을 쓰고, 없으면 처음 식구의 표', () => { expect(traitsOf({ id: 'gom' }).about).toBe('생각이 많은 신중이'); const b = pairs[0].gom; expect(traitsOf({ id: 'gom', ...b })).toMatchObject({ petSpot: b.petSpot, taste: b.taste, about: b.about }); expect(favorites('gom', [], b).map((f) => f.key)).toContain('pet:' + b.petSpot); });
  it('비워 둔 이름은 겹치지 않고, 끝없이 줄 수 있다', () => { let taken = FAMILY.map((m) => m.name); for (let n = 1; n <= 30; n++) { const [a, b] = spareNames(n, taken); expect(a).toBeTruthy(); expect(a).not.toBe(b); expect(taken.slice(-8)).not.toContain(a); expect(taken.slice(-8)).not.toContain(b); if (n <= LIFE.names.length) expect(taken).not.toContain(a); taken = [...taken, a, b]; } });
});
describe('저장', () => {
  const old = (day: number) => { const { alumni: _, ...s } = newGame(); return JSON.parse(JSON.stringify({ ...s, schema: 1, keeper: '하늘', day, lastDate: '2026-12-30' })); }, step = (g: Game, n: number) => { for (let i = 0; i < n; i++) g.advanceDay({ date: '2026-12-30' }); return g; };
  it('예전 저장이 그대로 이어진다', () => { const g = new Game(); g.load(migrate(old(20))!); expect([g.state.schema, g.day, g.state.alumni, g.panda('gom').bornDay, g.family.length]).toEqual([2, 20, [], 5, 5]); step(g, 25); expect([g.day, g.state.alumni.length]).toEqual([45, 2]); });
  it('이사할 날이 지난 예전 저장은 다음 날 떠나고 이틀 뒤 태어난다', () => { for (const day of [45, 60, 131]) { const g = new Game(); g.load(migrate(old(day))!); expect([g.family.length, g.stage('gom')]).toEqual([5, 'adult']); expect(daysToNews(day, g.twinsBorn)).toBe(1); step(g, 1); expect([g.family.length, g.leaving.length]).toEqual([3, 2]); step(g, 2); expect([g.family.length, g.stage('hu')]).toEqual([5, 'newborn']); } });
  it('새 형식의 백업이 똑같이 돌아온다. 예전 백업도 받고, 망가진 것은 받지 않는다', () => {
    const g = until(60); Object.assign(g.state, { keeper: '하늘' }); const text = writeBackup(g.state), r = readBackup(text); expect(r.ok && r.state).toEqual(g.state); const wrap = (s: unknown) => JSON.stringify({ app: 'panda-village', kind: 'backup', version: 1, savedAt: '', state: s }); expect(readBackup(wrap(old(20))).ok).toBe(true);
    const bent = (fn: (s: ReturnType<typeof newGame>) => void) => { const o = JSON.parse(text); fn(o.state); return readBackup(JSON.stringify(o)).ok; }; expect(bent(() => {})).toBe(true); expect(bent((s) => { s.alumni[0].left = 'x' as never; })).toBe(false); expect(bent((s) => { s.pandas[3].taste!.milk = null as never; })).toBe(false); expect(bent((s) => { s.alumni = 3 as never; })).toBe(false);
  });
});
