import { describe, expect, it } from 'vitest';
import { factsOf, FIRST_DAY, granted, wish, type Fact, type Wish } from '../src/features/day/rules';
import { beginDay, emptyDay, migrateDay, note, openGift, renew, stamp, writeDiary, type DayState } from '../src/features/day/state';
import { clockOf, daysToNews, dueWave, finished, FREE, hourText, idle, newsSoon, nextText, nowText, waveAt } from '../src/features/day/time';
import { diaryText, fill } from '../src/features/day/words';
import { CLOCK, DIARY, GIFT_LEAVES, GIFT_MORE, type PandaId } from '../src/game/tuning';

const names: Record<PandaId, string> = { mom: '파니', dad: '판돌', first: '판디', gom: '누누', hu: '누룽지' }, nameOf = (id: PandaId) => names[id];
const plan = { wishes: FIRST_DAY() }, start = (day = 1, wishes: Wish[] = FIRST_DAY()) => { const s = emptyDay(); beginDay(s, day, `2026-12-${String(day).padStart(2, '0')}`, { wishes }); return s; };
const all = (s: { tasks: Wish[] }): Fact[] => s.tasks.map((t) => ({ what: t.what, p: 'mom' })), ids = (facts: Fact[]) => granted((['pet', 'feed', 'hug', 'play', 'weigh', 'brush', 'clean', 'check', 'twins'] as const).map((w) => wish(w)), facts).map((g) => g.id.replace('any:', ''));

describe('도장', () => {
  it('사건마다 맞는 도장', () => {
    expect(ids(factsOf('fed', { panda: 'dad', food: 'apple', taste: 2 }))).toEqual(['feed']); expect(ids(factsOf('cleaned', { what: 'poop' }))).toEqual(['clean']); expect(ids(factsOf('hugged', { panda: 'gom' }))).toEqual(['hug', 'twins']);
    expect(ids(factsOf('played', { panda: 'gom', toy: 'ball' }))).toEqual(['play']); expect(ids(factsOf('placed', { slot: 'a', item: null }))).toEqual([]);
  });
  it('문지르기가 어려우면 톡톡 눌러도 된다', () => { expect(ids(factsOf('tapped', { panda: 'dad' }, { taps: 1 }))).toEqual([]); expect(ids(factsOf('tapped', { panda: 'dad' }, { taps: 4 }))).toEqual(['pet']); });
  it('넷이 차면 선물 하나, 두 번 찍히지 않는다', () => { const s = start(), pet: Fact[] = [{ what: 'pet', p: 'mom' }]; expect(stamp(s, pet)).toEqual(['any:pet']); expect(stamp(s, [...pet, { what: 'weigh', p: 'mom' }])).toEqual([]); stamp(s, [{ what: 'feed', x: 'apple', p: 'dad' }]); stamp(s, [{ what: 'hug', p: 'dad' }]); expect(s.gifts).toBe(0); stamp(s, [{ what: 'play', p: 'dad' }]); expect(s.gifts).toBe(1); expect(stamp(s, [{ what: 'play', p: 'dad' }])).toEqual([]); expect(s.gifts).toBe(1); });
  it('모두에게 하는 부탁은 한 마리씩 채워진다', () => { const s = start(8, [wish('feed', undefined, { who: ['mom', 'dad'] })]); expect(stamp(s, [{ what: 'feed', x: 'apple', p: 'dad' }])).toEqual([]); expect(s.tasks[0].got).toEqual(['dad']); expect(stamp(s, [{ what: 'feed', x: 'apple', p: 'dad' }])).toEqual([]); expect(stamp(s, [{ what: 'feed', x: 'bamboo', p: 'mom' }])).toEqual(['all:feed']); });
  it('선물을 열어도 해는 지지 않고, 두 번 열 수 없다', () => { const s = start(); stamp(s, all(s)); expect(openGift(s)).toBe(GIFT_LEAVES); expect([s.phase, s.gifts, s.hour]).toEqual(['care', 0, CLOCK.start]); expect(openGift(s)).toBe(0); });
  it('시각마다 새 부탁을 다 들어주면 하루에 선물이 네 번, 첫 선물이 가장 크다', () => { const s = start(), got: number[] = []; for (const wave of CLOCK.wishes) { if (wave > CLOCK.start) renew(s, wave, [wish('pet', 'mom', { x: String(wave) })]); stamp(s, s.tasks.map((t) => ({ what: t.what, p: 'mom', x: t.x }))); got.push(openGift(s)); } expect(got).toEqual([GIFT_LEAVES, GIFT_MORE, GIFT_MORE, GIFT_MORE]); expect(s.past[0].ids.length).toBe(7); beginDay(s, 2, 'x', plan); s.gifts = 1; expect(openGift(s)).toBe(GIFT_LEAVES); });
  it('밤에는 도장이 찍히지 않는다', () => { const s = start(); s.phase = 'night'; expect(stamp(s, all(s))).toEqual([]); expect(s.gifts).toBe(0); });
});
describe('다음 부탁이 오는 때', () => {
  const clear = (s: DayState) => { stamp(s, s.tasks.map((t) => ({ what: t.what, p: 'mom', x: t.x }))); };
  it('정해진 시각이 되거나, 다 들어주고 선물을 연 뒤 조금 지나면', () => {
    const s = start(3); expect(dueWave(s, 999)).toBeNull(); s.hour = 10; expect(dueWave(s, 0)).toBe(10); s.hour = 7.2; clear(s); expect([idle(s), dueWave(s, 999)]).toEqual([false, null]); openGift(s); expect([idle(s), dueWave(s, CLOCK.soon - 1), dueWave(s, CLOCK.soon)]).toEqual([true, null, 10]);
    s.phase = 'dusk'; s.hour = 18; expect(dueWave(s, 999)).toBeNull(); s.phase = 'night'; expect([dueWave(s, 999), finished(s)]).toEqual([null, false]);
  });
  it('일찍 온 부탁은 그 시각에 또 오지 않고, 다음 시각에는 온다', () => { const s = start(3); renew(s, 10, [wish('pet', 'mom')]); s.hour = 10.5; expect(dueWave(s, 999)).toBeNull(); s.hour = 13; expect(dueWave(s, 0)).toBe(13); });
  it('아무리 빨리 끝내도 하루 네 번, 잎은 그대로', () => {
    const s = start(3); let n = 1, leaves = 0; for (let i = 0; i < 20; i++) { clear(s); leaves += openGift(s); const wave = dueWave(s, 999); expect(finished(s)).toBe(wave === null); if (!wave) continue; n++; renew(s, wave, [wish('pet', 'mom', { x: String(wave) })]); } expect([n, leaves]).toEqual([CLOCK.wishes.length, GIFT_LEAVES + GIFT_MORE * 3]);
    s.hour = 16.5; expect(dueWave(s, 999)).toBeNull(); s.gifts = 1; expect(finished(s)).toBe(false);
  });
  it('지금 쓰는 저장(3판)은 그대로 읽혀서, 기다리던 부탁이 곧 온다', () => { const s = start(3); clear(s); s.hour = 7.6; const wait = migrateDay(JSON.parse(JSON.stringify(s)), 3); expect([wait, idle(wait)]).toEqual([s, false]); openGift(wait); expect(dueWave(wait, CLOCK.soon)).toBe(10); });
});
describe('새 하루', () => {
  it('도장은 새로 생기고, 못 연 선물과 못 본 축하는 남는다', () => { const s = start(4); s.pending.push('first-bamboo'); stamp(s, all(s)); beginDay(s, 5, '2027-01-20', plan); expect([s.day, s.phase, s.done.length, s.gifts, s.pending[0]]).toEqual([5, 'care', 0, 1, 'first-bamboo']); expect(openGift(s)).toBe(GIFT_LEAVES); expect(s.phase).toBe('care'); });
  it('새 하루는 아침 7시에 시작하고, 고른 빠르기는 남는다', () => { const s = start(3); Object.assign(s, { hour: 19, phase: 'night', wave: 16, speed: 4, opened: 3 }); beginDay(s, 4, 'x', plan); expect([s.hour, s.phase, s.wave, s.speed, s.opened]).toEqual([7, 'care', 7, 4, 0]); });
  it('다 못 한 날도 한 일이 있으면 일기가 남고, 아무것도 안 한 날은 남지 않는다', () => { const s = start(1); note(s, { k: 'feed', p: 'dad', x: 'apple' }); beginDay(s, 2, 'x', plan); beginDay(s, 3, 'y', plan); expect(s.diary.map((e) => e.day)).toEqual([1]); });
  it('지난 부탁은 엿새 치만 적어 둔다', () => { const s = emptyDay(); for (let d = 1; d <= 20; d++) beginDay(s, d, 'x', plan); expect(s.past.map((p) => p.day)).toEqual([14, 15, 16, 17, 18, 19, 20]); });
});
describe('예전 저장 옮기기', () => {
  const v1 = (p: object) => ({ day: 6, date: '2026-12-29', tasks: ['pet', 'feed', 'twins', 'weigh'], done: ['pet'], phase: 'care', taps: 3, gifts: 0, pending: [], deeds: [{ k: 'pet', p: 'mom' }], news: ['twins-eyes'], photo: 'data:,', diary: [{ day: 5, date: 'x', photo: '', deeds: [], news: [] }], read: 5, ...p });
  it('낮에 하던 하루가 그대로 이어지고, 남은 것을 마저 하면 선물이 온다', () => { const s = migrateDay(v1({}), 1); expect(s.tasks.map((t) => t.id)).toEqual(['any:pet', 'any:feed', 'any:twins', 'any:weigh']); expect(s.done).toEqual(['any:pet']); expect([s.day, s.taps, s.diary.length, s.read]).toEqual([6, {}, 1, 5]); stamp(s, factsOf('fed', { panda: 'dad', food: 'apple', taste: 2 })); stamp(s, factsOf('weighed', { panda: 'gom', kg: 1 })); expect([s.done.length, s.phase, s.gifts, s.hour, s.wave]).toEqual([4, 'care', 1, 9, 7]); });
  it('선물·해질녘·밤 단계도 그대로', () => { const four = ['pet', 'feed', 'twins', 'weigh']; for (const [phase, gifts, now, hour] of [['gift', 1, 'care', 12], ['dusk', 0, 'dusk', 18], ['night', 0, 'night', 19]] as const) { const s = migrateDay(v1({ phase, gifts, done: four }), 1); expect([s.phase, s.gifts, s.done.length, s.tasks.length, s.hour]).toEqual([now, gifts, 4, 4, hour]); if (phase === 'gift') expect(openGift(s)).toBe(GIFT_LEAVES); beginDay(s, 7, 'x', plan); expect([s.day, s.phase, s.done.length]).toEqual([7, 'care', 0]); } });
  it('2판: 하던 부탁과 도장은 그대로, 단계에서 시각을 정한다', () => { const l = [wish('hug', 'mom'), wish('feed', 'dad', { x: 'apple', who: ['dad'] }), wish('ball', 'first'), wish('check', 'dad')]; for (const [phase, now, hour, wave] of [['care', 'care', 9, 7], ['gift', 'care', 12, 10], ['dusk', 'dusk', 18, 16], ['night', 'night', 19, 16]] as const) { const s = migrateDay({ ...emptyDay(), hour: undefined, day: 9, tasks: l, done: ['mom:hug'], phase, skips: { date: 'a', n: 2 }, gifts: 1, past: [{ day: 9, ids: ['mom:hug'] }] }, 2) as DayState & { skips?: object }; expect([s.day, s.phase, s.hour, s.wave, s.speed, s.gifts, s.done, s.tasks, s.skips, s.past.length]).toEqual([9, now, hour, wave, 1, 1, ['mom:hug'], l, undefined, 1]); } });
  it('망가진 저장도 읽힌다', () => { for (const old of [null, undefined, {}, 'x', { day: 3 }, { day: 3, tasks: ['없는것', 4], done: null, phase: '?', diary: null }]) { const s = migrateDay(old, 1); expect(Array.isArray(s.tasks) && Array.isArray(s.diary) && s.phase === 'care').toBe(true); if (s.day) expect(s.tasks.length).toBe(4); } });
});
describe('시간 표시', () => {
  it('시각을 따라 해가 간다', () => { const at = [7, 9, 12, 18, 19].map((h) => clockOf(h, 'care').at); expect([at[0], at[4]]).toEqual([0, 1]); expect([...at].sort((a, b) => a - b)).toEqual(at); expect([clockOf(7, 'care'), clockOf(12, 'care'), clockOf(18, 'dusk'), clockOf(19, 'night')].map((c) => c.sky)).toEqual(['morning', 'noon', 'evening', 'night']); });
  it('쉬운 말로, 분은 말하지 않는다', () => { expect([7, 9.9, 12.5, 14, 17.99, 18, 19].map(hourText)).toEqual(['아침 7시', '아침 9시', '낮 12시', '낮 2시', '낮 5시', '저녁 6시', '저녁 7시']); expect(nowText(19, 'night')).toBe('밤'); expect([7, 9.9, 10, 15, 18].map(waveAt)).toEqual([7, 7, 10, 13, 16]); });
  it('다음 일과 좋은 날까지. 좋은 일은 끝없이 돌아온다', () => { const say = (hour: number, phase: DayState['phase'], wave: number, done: number, gifts = 0) => { const s = start(3); Object.assign(s, { hour, phase, wave, gifts, done: s.tasks.slice(0, done).map((t) => t.id) }); return nextText(s); };
    expect([say(11, 'care', 10, 2), say(8, 'care', 10, 2), say(11, 'care', 10, 0), say(16.5, 'care', 16, 3), say(18.2, 'dusk', 16, 1), say(19, 'dusk', 16, 1), say(19, 'night', 16, 4)]).toEqual(['낮 1시에 새 부탁이 와요', '낮 1시에 새 부탁이 와요', '저녁 6시에 해가 져요', '저녁 6시에 해가 져요', '저녁 7시에 모두 자러 가요', '모두 자러 가고 있어요', '모두 자고 있어요']);
    expect([say(8, 'care', 7, 4, 1), say(8, 'care', 7, 4), say(9, 'care', 16, 4, 1), say(9, 'care', 16, 4)]).toEqual(['선물을 열면 새 부탁이 와요', '조금 뒤에 새 부탁이 와요', '선물이 기다리고 있어요', FREE]); expect(daysToNews(1)).toBe(1); expect(daysToNews(9)).toBe(3); expect(daysToNews(999)).toBe(10); /* 스물네 번째 무리(971일째 탄생)가 28일째, 다 자라는 38일째까지 열흘 */ expect([newsSoon(1), newsSoon(2), newsSoon(9)]).toEqual(['내일 좋은 일이 있어요', '이틀 뒤에 좋은 일이 있어요', '9일 뒤에 좋은 일이 있어요']); });
});
describe('그림 일기', () => {
  it('같은 날은 한 쪽만', () => { const s = start(1); note(s, { k: 'pet', p: 'mom' }); note(s, { k: 'pet', p: 'mom' }); writeDiary(s); note(s, { k: 'hug', p: 'mom' }); writeDiary(s); expect(s.diary.length).toBe(1); expect(s.diary[0].deeds.length).toBe(2); });
  it('오래된 날은 사진만 빠진다', () => { const s = emptyDay(); for (let d = 1; d <= DIARY.keep + 2; d++) { beginDay(s, d, 'x', plan); s.photo = 'p'; note(s, { k: 'clean' }); } writeDiary(s); expect(s.diary.length).toBe(DIARY.keep + 2); expect(s.diary.filter((e) => e.photo).length).toBe(DIARY.keep); expect(s.diary[0].deeds.length).toBe(1); });
  it('한 문장. 새로운 일이 먼저고, 바꾼 이름의 받침에 맞춘다', () => {
    expect(diaryText({ day: 2, deeds: [{ k: 'feed', p: 'dad', x: 'apple' }], news: [] }, nameOf)).toBe('판돌에게 사과를 주었어요'); expect(diaryText({ day: 2, deeds: [{ k: 'play', p: 'dad', x: 'ball' }], news: [] }, nameOf)).toBe('판돌이랑 공놀이를 했어요');
    expect(diaryText({ day: 2, deeds: [], news: ['first-roll'] }, () => '콩')).toBe('콩이 처음으로 굴렀어요'); expect(fill('{first}가 왔고 {mom}를 봤어요', nameOf)).toBe('판디가 왔고 파니를 봤어요');
  });
});
