import { describe, expect, it } from 'vitest';
import { errand, isFavorite, needsRide, passTo, toyWish, wantsAgain, type Player } from '../src/features/play/rules';
import { FAMILY, PLAY, TOY_FAVORITE, type PandaId } from '../src/game/tuning';

const player = (id: PandaId, o: Partial<Player> = {}): Player => ({ id, temper: FAMILY.find((p) => p.id === id)!.temper, ride: true, walk: true, ...o });
const calm = { hour: 'day' as const, age: 1e3, since: 1e4 };
describe('놀이기구를 쓰고 싶은 마음', () => {
  it('좋아하는 놀이는 더 하고 싶다', () => { const p = player('hu'); expect(isFavorite('hu', 'pond')).toBe(true); expect(toyWish(p, 'pond', calm)).toBeGreaterThan(toyWish(p, 'swing', calm)); });
  it('방금 쓴 것은 시들하고 시간이 지나면 다시 하고 싶다', () => { const p = player('first'); expect(toyWish(p, 'swing', { ...calm, since: 2 })).toBe(0); expect(toyWish(p, 'swing', { ...calm, since: PLAY.want.again })).toBeCloseTo(toyWish(p, 'swing', calm)); });
  it('밤에는 뛰노는 기구는 쉬고 등불과 해먹만', () => { const p = player('first'); for (const t of ['swing', 'slide', 'pond', 'flowers', 'fence'] as const) expect(toyWish(p, t, { ...calm, hour: 'night' })).toBe(0); for (const t of ['lantern', 'hammock'] as const) expect(toyWish(p, t, { ...calm, hour: 'night' })).toBeGreaterThan(0.2); });
  it('새로 놓으면 씩씩한 판다가 먼저, 조심스러운 판다는 구경부터', () => { const now = { ...calm, age: 5 }; expect(toyWish(player('hu'), 'slide', now)).toBeGreaterThan(toyWish(player('hu'), 'slide', calm)); expect(toyWish(player('gom'), 'slide', now)).toBeLessThan(0.15); expect(toyWish(player('gom'), 'slide', { ...calm, age: 40 })).toBeGreaterThan(0.3); });
  it('못 타는 아기도 가끔은 올라가 보려 한다', () => { const v = toyWish(player('first', { ride: false }), 'swing', calm); expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(toyWish(player('first'), 'swing', calm)); expect(needsRide('fence')).toBe(false); });
});
describe('또! 와 공 주고받기', () => {
  it('활발할수록 다시 타고, 끝없이 타지는 않는다', () => { expect(wantsAgain(player('hu'), 'pond', 1, 0.5)).toBe(true); expect(wantsAgain(player('mom'), 'slide', 1, 0.5)).toBe(false); expect(wantsAgain(player('hu'), 'pond', PLAY.again.max + 1, 0)).toBe(false); });
  it('판다끼리 정해진 만큼 주고받으면 아이에게 돌아온다', () => { const others = [{ p: player('hu'), far: 200 }]; expect(passTo(player('dad'), others, PLAY.rally, () => 0.99)).toBe('child'); expect(passTo(player('dad'), [], 0, () => 0.99)).toBe('child'); expect(passTo(player('dad'), others, 0, () => 0.9)).toBe('hu'); });
  it('기구를 누르면 가깝고 탈 수 있는 판다가 간다', () => { expect(errand(player('mom'), 'swing', 100)).toBeLessThan(errand(player('mom'), 'swing', 300)); expect(errand(player('first'), 'swing', 200)).toBeLessThan(errand(player('first', { ride: false }), 'swing', 200)); });
  it('첫날부터 알아낼 수 있는 놀이가 판다마다 하나는 있다', () => { for (const l of Object.values(TOY_FAVORITE)) expect(['ball', 'bubble']).toContain(l[0]); });
});
