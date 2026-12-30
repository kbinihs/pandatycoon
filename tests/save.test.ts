import { afterEach, describe, expect, it, vi } from 'vitest';
import { newGame } from '../src/game/state';
import { migrate } from '../src/save/migrate';
import { Saver } from '../src/save/saver';
import { MemoryStore, type SaveStore } from '../src/save/store';

afterEach(() => { vi.useRealTimers(); });
describe('저장 옮기기', () => {
  it('저장이 아니면 null', () => { for (const x of [null, 3, 'a', {}, []]) expect(migrate(x)).toBeNull(); });
  it('빠진 칸은 채우고 있는 값은 지킨다', () => { const s = migrate({ schema: 1, keeper: '하늘', day: 7, leaves: 'x', pandas: [{ id: 'first', name: '콩이', found: ['food:apple'] }] })!; expect([s.keeper, s.day, s.leaves, s.pandas.length]).toEqual(['하늘', 7, 0, 5]); const f = s.pandas.find((p) => p.id === 'first')!; expect([f.name, f.found[0], f.dna.tuft]).toEqual(['콩이', 'food:apple', 1]); });
  it('단계를 차례로 밟는다', () => { const s = migrate({ schema: 1, day: 1 }, { 1: (o) => ({ ...o, day: (o.day as number) + 10 }), 2: (o) => ({ ...o, day: (o.day as number) * 2 }) }, 3)!; expect([s.day, s.schema]).toEqual([22, 3]); });
  it('더 새로운 판의 저장은 건드리지 않는다', () => { expect(() => migrate({ schema: 99 })).toThrow(); });
});
describe('모아서 저장', () => {
  it('여러 번 바꿔도 한 번 저장하고, flush는 바로', async () => { vi.useFakeTimers(); const store = new MemoryStore(), save = vi.spyOn(store, 'save'), s = newGame(), saver = new Saver(store, () => s, 500); saver.touch(); saver.touch(); s.leaves = 3; await vi.advanceTimersByTimeAsync(500); expect(save).toHaveBeenCalledTimes(1); expect((await store.load() as typeof s).leaves).toBe(3); s.leaves = 4; saver.touch(); await saver.flush(); expect((await store.load() as typeof s).leaves).toBe(4); });
  it('실패하면 다음에 다시 저장한다', async () => { let n = 0; const store: SaveStore = { kind: 't', load: async () => null, clear: async () => {}, save: async () => { if (n++ === 0) throw new Error('꽉 참'); } }, w = vi.spyOn(console, 'warn').mockImplementation(() => {}), saver = new Saver(store, () => ({}), 10); saver.touch(); await saver.flush(); await saver.flush(); expect(n).toBe(2); w.mockRestore(); });
});
