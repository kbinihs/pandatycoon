import { describe, expect, it } from 'vitest';
import { pickTasks, stampsFor, TASKS } from '../src/features/day/rules';
import { beginDay, emptyDay, note, openGift, stamp, writeDiary } from '../src/features/day/state';
import { diaryText, fill } from '../src/features/day/words';
import { DIARY, type PandaId } from '../src/game/tuning';

const names: Record<PandaId, string> = { mom: '파니', dad: '판돌', first: '판디', gom: '누누', hu: '누룽지' }, nameOf = (id: PandaId) => names[id];
const start = (day = 1, twins = false) => { const s = emptyDay(); beginDay(s, day, `2026-12-${String(day).padStart(2, '0')}`, twins); return s; };

describe('오늘의 돌봄 고르기', () => {
  it('첫날은 쉬운 네 가지', () => expect(pickTasks(1, false)).toEqual(['pet', 'feed', 'hug', 'play']));
  it('언제나 서로 다른 네 가지이고, 같은 날이면 같고, 어제와는 다르다', () => { let last = ''; for (let d = 1; d <= 80; d++) { const t = pickTasks(d, d >= 5); expect(new Set(t).size).toBe(4); expect(pickTasks(d, d >= 5)).toEqual(t); expect(t.every((k) => TASKS[k])).toBe(true); const key = [...t].sort().join(); expect(key).not.toBe(last); last = key; } });
  it('날마다 밥이나 손길이 있고, 쌍둥이 돌보기는 태어난 뒤에만', () => { for (let d = 2; d <= 40; d++) { const t = pickTasks(d, d >= 5); expect(t.includes('twins')).toBe(d >= 5); expect(t.includes('feed') || t.includes('pet')).toBe(true); } });
  it('나흘이면 건강 살피기 네 가지를 다 해 본다', () => { const seen = new Set([2, 3, 4, 5].flatMap((d) => pickTasks(d, d >= 5))); for (const k of ['weigh', 'brush', 'clean', 'check'] as const) expect(seen.has(k)).toBe(true); });
});
describe('도장', () => {
  it('사건마다 맞는 도장', () => {
    expect(stampsFor('fed', { panda: 'dad', food: 'apple', taste: 2 })).toEqual(['feed']); expect(stampsFor('cleaned', { what: 'poop' })).toEqual(['clean']); expect(stampsFor('hugged', { panda: 'gom' })).toEqual(['hug', 'twins']);
    expect(stampsFor('played', { panda: 'gom', toy: 'ball' })).toEqual(['play']); expect(stampsFor('discovered', { panda: 'hu', key: 'pet:belly' })).toEqual([]);
  });
  it('문지르기가 어려우면 톡톡 눌러도 된다', () => { expect(stampsFor('tapped', { panda: 'dad' }, { taps: 1 })).toEqual([]); expect(stampsFor('tapped', { panda: 'dad' }, { taps: 4 })).toEqual(['pet']); });
  it('품에 안긴 쌍둥이는 엄마째로 돌본다', () => { expect(stampsFor('petted', { panda: 'mom', zone: 'head', favorite: true }, { cradling: true })).toEqual(['pet', 'twins']); expect(stampsFor('petted', { panda: 'mom', zone: 'head', favorite: true })).toEqual(['pet']); });
  it('넷이 차면 선물 하나, 두 번 찍히지 않는다', () => { const s = start(); expect(stamp(s, ['pet'])).toEqual(['pet']); expect(stamp(s, ['pet', 'weigh'])).toEqual([]); stamp(s, ['feed']); stamp(s, ['hug']); expect([s.phase, s.gifts]).toEqual(['care', 0]); stamp(s, ['play']); expect([s.phase, s.gifts]).toEqual(['gift', 1]); expect(stamp(s, ['play'])).toEqual([]); expect(s.gifts).toBe(1); });
  it('선물을 열면 해가 지고, 두 번 열 수 없다', () => { const s = start(); stamp(s, [...s.tasks]); expect(openGift(s)).toBe(true); expect([s.phase, s.gifts]).toEqual(['dusk', 0]); expect(openGift(s)).toBe(false); });
});
describe('새 하루', () => {
  it('도장은 새로 생기고, 못 연 선물과 못 본 축하는 남는다', () => { const s = start(4); s.pending.push('first-bamboo'); stamp(s, [...s.tasks]); beginDay(s, 5, '2027-01-20', true); expect([s.day, s.phase, s.done.length, s.gifts, s.pending[0]]).toEqual([5, 'care', 0, 1, 'first-bamboo']); expect(openGift(s)).toBe(true); expect(s.phase).toBe('care'); });
  it('다 못 한 날도 한 일이 있으면 일기가 남고, 아무것도 안 한 날은 남지 않는다', () => { const s = start(1); note(s, { k: 'feed', p: 'dad', x: 'apple' }); beginDay(s, 2, 'x', false); beginDay(s, 3, 'y', false); expect(s.diary.map((e) => e.day)).toEqual([1]); });
});
describe('그림 일기', () => {
  it('같은 날은 한 쪽만', () => { const s = start(1); note(s, { k: 'pet', p: 'mom' }); note(s, { k: 'pet', p: 'mom' }); writeDiary(s); note(s, { k: 'hug', p: 'mom' }); writeDiary(s); expect(s.diary.length).toBe(1); expect(s.diary[0].deeds.length).toBe(2); });
  it('오래된 날은 사진만 빠진다', () => { const s = emptyDay(); for (let d = 1; d <= DIARY.keep + 2; d++) { beginDay(s, d, 'x', false); s.photo = 'p'; note(s, { k: 'clean' }); } writeDiary(s); expect(s.diary.length).toBe(DIARY.keep + 2); expect(s.diary.filter((e) => e.photo).length).toBe(DIARY.keep); expect(s.diary[0].deeds.length).toBe(1); });
  it('한 문장. 새로운 일이 먼저고, 바꾼 이름의 받침에 맞춘다', () => {
    expect(diaryText({ day: 2, deeds: [{ k: 'feed', p: 'dad', x: 'apple' }], news: [] }, nameOf)).toBe('판돌에게 사과를 주었어요'); expect(diaryText({ day: 2, deeds: [{ k: 'play', p: 'dad', x: 'ball' }], news: [] }, nameOf)).toBe('판돌이랑 공놀이를 했어요');
    expect(diaryText({ day: 2, deeds: [], news: ['first-roll'] }, () => '콩')).toBe('콩이 처음으로 굴렀어요'); expect(fill('{first}가 왔고 {mom}를 봤어요', nameOf)).toBe('판디가 왔고 파니를 봤어요');
  });
});
