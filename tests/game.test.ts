import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bus } from '../src/game/events';
import { Game, game } from '../src/game/game';
import { defineSlice } from '../src/game/slice';
import { newGame } from '../src/game/state';

const offs: (() => void)[] = []; afterEach(() => { offs.splice(0).forEach((f) => f()); });
describe('하루', () => {
  it('실제 하루에 한 칸, 며칠을 쉬어도 한 칸', () => { const g = new Game(); expect(g.openDay(new Date(2026, 11, 30, 9))).toBe(true); expect(g.day).toBe(1); expect(g.openDay(new Date(2026, 11, 30, 21))).toBe(false); g.openDay(new Date(2026, 11, 31)); expect(g.day).toBe(2); g.openDay(new Date(2027, 0, 20)); expect(g.day).toBe(3); });
  it('시계를 뒤로 돌려도 줄거나 늘지 않는다', () => { const g = new Game(); g.openDay(new Date(2026, 11, 30)); g.openDay(new Date(2026, 11, 1)); expect(g.day).toBe(1); g.openDay(new Date(2026, 11, 30)); expect(g.day).toBe(1); });
  it('새 하루와 새로운 일을 알린다', () => { const seen: string[] = []; offs.push(bus.on('dayEnded', (e) => seen.push('end' + e.day)), bus.on('dayStarted', (e) => seen.push('start' + e.day)), bus.on('milestone', (m) => seen.push(m.id))); const g = new Game(); for (let i = 0; i < 5; i++) g.advanceDay({ date: `2026-12-0${i + 1}` }); expect(seen).toEqual(['start1', 'meet', 'end1', 'start2', 'first-roll', 'end2', 'start3', 'first-bamboo', 'end3', 'start4', 'end4', 'start5', 'twins-born']); expect(g.family.map((p) => p.name)).toEqual(['파니', '판돌', '판디', '누누', '누룽지']); expect(g.state.milestones['twins-born']).toBe(5); });
});
describe('살림과 발견', () => {
  it('모자라면 쓰지 않는다', () => { const g = new Game(); g.addLeaves(5); expect(g.spend(6)).toBe(false); expect(g.state.leaves).toBe(5); expect(g.spend(5)).toBe(true); expect(g.state.leaves).toBe(0); });
  it('좋아하는 것은 한 번만 발견된다', () => { const g = new Game(), f = vi.fn(); offs.push(bus.on('discovered', f)); expect(g.discover('dad', 'pet:belly')).toBe(true); expect(g.discover('dad', 'pet:belly')).toBe(false); expect(f).toHaveBeenCalledTimes(1); });
  it('이름은 비울 수 없고 여덟 글자까지', () => { const g = new Game(); g.rename('gom', '  '); expect(g.panda('gom').name).toBe('누누'); g.rename('gom', ' 하나둘셋넷다섯여섯 '); expect(g.panda('gom').name).toBe('하나둘셋넷다섯여'); });
});
describe('기능별 조각', () => {
  beforeEach(() => game.load(newGame()));
  it('처음 값을 만들고 바뀌면 알린다', () => { const s = defineSlice('t1', { initial: () => ({ n: 0 }) }), f = vi.fn(); offs.push(game.subscribe(f)); s.change((d) => { d.n++; }); expect(s.get().n).toBe(1); expect(f).toHaveBeenCalledOnce(); });
  it('예전 조각을 옮긴다. 옮기다 실패하면 처음 값', () => { game.state.slices.t2 = { v: 1, data: { a: 3 } }; expect(defineSlice('t2', { version: 2, initial: () => ({ b: 0 }), migrate: (o) => ({ b: (o as { a: number }).a }) }).get().b).toBe(3); game.state.slices.t3 = { v: 1, data: null }; const err = vi.spyOn(console, 'error').mockImplementation(() => {}); expect(defineSlice('t3', { version: 2, initial: () => ({ b: 7 }), migrate: () => { throw new Error('x'); } }).get().b).toBe(7); err.mockRestore(); });
});
