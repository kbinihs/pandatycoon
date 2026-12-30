import { describe, expect, it } from 'vitest';
import { factsOf, FIRST_DAY, granted, wish, type Fact, type Wish } from '../src/features/day/rules';
import { beginDay, countSkip, emptyDay, maySkip, migrateDay, note, openGift, stamp, writeDiary } from '../src/features/day/state';
import { clockOf, daysToNews, newsSoon, nextText } from '../src/features/day/time';
import { diaryText, fill } from '../src/features/day/words';
import { DIARY, type PandaId } from '../src/game/tuning';

const names: Record<PandaId, string> = { mom: '파니', dad: '판돌', first: '판디', gom: '누누', hu: '누룽지' }, nameOf = (id: PandaId) => names[id];
const plan = { wishes: FIRST_DAY() }, start = (day = 1, wishes: Wish[] = FIRST_DAY()) => { const s = emptyDay(); beginDay(s, day, `2026-12-${String(day).padStart(2, '0')}`, { wishes }); return s; };
const all = (s: { tasks: Wish[] }): Fact[] => s.tasks.map((t) => ({ what: t.what, p: 'mom' })), ids = (facts: Fact[]) => granted((['pet', 'feed', 'hug', 'play', 'weigh', 'brush', 'clean', 'check', 'twins'] as const).map((w) => wish(w)), facts).map((g) => g.id.replace('any:', ''));

describe('도장', () => {
  it('사건마다 맞는 도장', () => {
    expect(ids(factsOf('fed', { panda: 'dad', food: 'apple', taste: 2 }))).toEqual(['feed']); expect(ids(factsOf('cleaned', { what: 'poop' }))).toEqual(['clean']); expect(ids(factsOf('hugged', { panda: 'gom' }))).toEqual(['hug', 'twins']);
    expect(ids(factsOf('played', { panda: 'gom', toy: 'ball' }))).toEqual(['play']); expect(ids(factsOf('placed', { slot: 'a', item: null }))).toEqual([]);
  });
  it('문지르기가 어려우면 톡톡 눌러도 된다', () => { expect(ids(factsOf('tapped', { panda: 'dad' }, { taps: 1 }))).toEqual([]); expect(ids(factsOf('tapped', { panda: 'dad' }, { taps: 4 }))).toEqual(['pet']); });
  it('넷이 차면 선물 하나, 두 번 찍히지 않는다', () => { const s = start(), pet: Fact[] = [{ what: 'pet', p: 'mom' }]; expect(stamp(s, pet)).toEqual(['any:pet']); expect(stamp(s, [...pet, { what: 'weigh', p: 'mom' }])).toEqual([]); stamp(s, [{ what: 'feed', x: 'apple', p: 'dad' }]); stamp(s, [{ what: 'hug', p: 'dad' }]); expect([s.phase, s.gifts]).toEqual(['care', 0]); stamp(s, [{ what: 'play', p: 'dad' }]); expect([s.phase, s.gifts]).toEqual(['gift', 1]); expect(stamp(s, [{ what: 'play', p: 'dad' }])).toEqual([]); expect(s.gifts).toBe(1); });
  it('모두에게 하는 부탁은 한 마리씩 채워진다', () => { const s = start(8, [wish('feed', undefined, { who: ['mom', 'dad'] })]); expect(stamp(s, [{ what: 'feed', x: 'apple', p: 'dad' }])).toEqual([]); expect(s.tasks[0].got).toEqual(['dad']); expect(stamp(s, [{ what: 'feed', x: 'apple', p: 'dad' }])).toEqual([]); expect(stamp(s, [{ what: 'feed', x: 'bamboo', p: 'mom' }])).toEqual(['all:feed']); });
  it('선물을 열면 해가 지고, 두 번 열 수 없다', () => { const s = start(); stamp(s, all(s)); expect(openGift(s)).toBe(true); expect([s.phase, s.gifts]).toEqual(['dusk', 0]); expect(openGift(s)).toBe(false); });
});
describe('새 하루', () => {
  it('도장은 새로 생기고, 못 연 선물과 못 본 축하는 남는다', () => { const s = start(4); s.pending.push('first-bamboo'); stamp(s, all(s)); beginDay(s, 5, '2027-01-20', plan); expect([s.day, s.phase, s.done.length, s.gifts, s.pending[0]]).toEqual([5, 'care', 0, 1, 'first-bamboo']); expect(openGift(s)).toBe(true); expect(s.phase).toBe('care'); });
  it('다 못 한 날도 한 일이 있으면 일기가 남고, 아무것도 안 한 날은 남지 않는다', () => { const s = start(1); note(s, { k: 'feed', p: 'dad', x: 'apple' }); beginDay(s, 2, 'x', plan); beginDay(s, 3, 'y', plan); expect(s.diary.map((e) => e.day)).toEqual([1]); });
  it('지난 부탁은 엿새 치만 적어 둔다', () => { const s = emptyDay(); for (let d = 1; d <= 20; d++) beginDay(s, d, 'x', plan); expect(s.past.map((p) => p.day)).toEqual([14, 15, 16, 17, 18, 19, 20]); });
  it('다음 날로 넘기기는 0이면 제한이 없고, 정하면 실제 날짜마다 센다', () => { const s = start(); for (let i = 0; i < 9; i++) countSkip(s, 'a'); expect(maySkip(s, 'a', 0)).toBe(true); expect(maySkip(s, 'a', 9)).toBe(false); expect(maySkip(s, 'a', 10)).toBe(true); expect(maySkip(s, 'b', 1)).toBe(true); countSkip(s, 'b'); expect(s.skips).toEqual({ date: 'b', n: 1 }); });
});
describe('예전 저장 옮기기', () => {
  const v1 = (p: object) => ({ day: 6, date: '2026-12-29', tasks: ['pet', 'feed', 'twins', 'weigh'], done: ['pet'], phase: 'care', taps: 3, gifts: 0, pending: [], deeds: [{ k: 'pet', p: 'mom' }], news: ['twins-eyes'], photo: 'data:,', diary: [{ day: 5, date: 'x', photo: '', deeds: [], news: [] }], read: 5, ...p });
  it('낮에 하던 하루가 그대로 이어지고, 남은 것을 마저 하면 선물이 온다', () => { const s = migrateDay(v1({}), 1); expect(s.tasks.map((t) => t.id)).toEqual(['any:pet', 'any:feed', 'any:twins', 'any:weigh']); expect(s.done).toEqual(['any:pet']); expect([s.day, s.taps, s.diary.length, s.read]).toEqual([6, {}, 1, 5]); stamp(s, factsOf('fed', { panda: 'dad', food: 'apple', taste: 2 })); stamp(s, factsOf('weighed', { panda: 'gom', kg: 1 })); expect([s.done.length, s.phase, s.gifts]).toEqual([4, 'gift', 1]); });
  it('선물·해질녘·밤 단계도 그대로', () => { const four = ['pet', 'feed', 'twins', 'weigh']; for (const [phase, gifts] of [['gift', 1], ['dusk', 0], ['night', 0]] as const) { const s = migrateDay(v1({ phase, gifts, done: four }), 1); expect([s.phase, s.gifts, s.done.length, s.tasks.length]).toEqual([phase, gifts, 4, 4]); if (phase === 'gift') { expect(openGift(s)).toBe(true); expect(s.phase).toBe('dusk'); } beginDay(s, 7, 'x', plan); expect([s.day, s.phase, s.done.length]).toEqual([7, 'care', 0]); } });
  it('망가진 저장도 읽힌다', () => { for (const old of [null, undefined, {}, 'x', { day: 3 }, { day: 3, tasks: ['없는것', 4], done: null, phase: '?', diary: null }]) { const s = migrateDay(old, 1); expect(Array.isArray(s.tasks) && Array.isArray(s.diary) && s.phase === 'care').toBe(true); if (s.day) expect(s.tasks.length).toBe(4); } });
});
describe('시간 표시', () => {
  it('도장을 모을수록 해가 간다', () => { const at = [0, 1, 2, 3, 4].map((n) => clockOf(n === 4 ? 'gift' : 'care', n, 4).at); expect([...at].sort((a, b) => a - b)).toEqual(at); expect(new Set(at).size).toBe(5); expect(clockOf('dusk', 4, 4).at).toBeGreaterThan(at[4]); expect([clockOf('care', 0, 4), clockOf('care', 1, 4), clockOf('dusk', 4, 4), clockOf('night', 4, 4)].map((c) => c.hour)).toEqual(['morning', 'noon', 'evening', 'night']); });
  it('다음 일과 좋은 날까지', () => { expect(nextText('care', 0, 4)).toBe('도장 넷을 모으면 저녁이 와요'); expect(nextText('care', 3, 4)).toBe('도장 하나만 더 모으면 저녁이 와요'); expect(daysToNews(1)).toBe(1); expect(daysToNews(9)).toBe(3); expect(daysToNews(999)).toBeNull(); expect([newsSoon(1), newsSoon(2), newsSoon(9)]).toEqual(['내일 좋은 일이 있어요', '이틀 뒤에 좋은 일이 있어요', '9일 뒤에 좋은 일이 있어요']); });
});
describe('그림 일기', () => {
  it('같은 날은 한 쪽만', () => { const s = start(1); note(s, { k: 'pet', p: 'mom' }); note(s, { k: 'pet', p: 'mom' }); writeDiary(s); note(s, { k: 'hug', p: 'mom' }); writeDiary(s); expect(s.diary.length).toBe(1); expect(s.diary[0].deeds.length).toBe(2); });
  it('오래된 날은 사진만 빠진다', () => { const s = emptyDay(); for (let d = 1; d <= DIARY.keep + 2; d++) { beginDay(s, d, 'x', plan); s.photo = 'p'; note(s, { k: 'clean' }); } writeDiary(s); expect(s.diary.length).toBe(DIARY.keep + 2); expect(s.diary.filter((e) => e.photo).length).toBe(DIARY.keep); expect(s.diary[0].deeds.length).toBe(1); });
  it('한 문장. 새로운 일이 먼저고, 바꾼 이름의 받침에 맞춘다', () => {
    expect(diaryText({ day: 2, deeds: [{ k: 'feed', p: 'dad', x: 'apple' }], news: [] }, nameOf)).toBe('판돌에게 사과를 주었어요'); expect(diaryText({ day: 2, deeds: [{ k: 'play', p: 'dad', x: 'ball' }], news: [] }, nameOf)).toBe('판돌이랑 공놀이를 했어요');
    expect(diaryText({ day: 2, deeds: [], news: ['first-roll'] }, () => '콩')).toBe('콩이 처음으로 굴렀어요'); expect(fill('{first}가 왔고 {mom}를 봤어요', nameOf)).toBe('판디가 왔고 파니를 봤어요');
  });
});
