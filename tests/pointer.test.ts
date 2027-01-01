// 손가락: 화면이 느려 움직임이 한 번에 묶여 와도 문지른 길을 잃지 않는다
import { expect, it } from 'vitest';
import { Pointer, type Touch } from '../src/world/pointer';
import type { World } from '../src/world/world';

/** 좌우로 왕복하는 손가락을 n번씩 묶어 보내고, 기능이 받은 길의 길이를 잰다 */
function rubbed(n: number, coalesced = true) {
  const on: Record<string, (e: unknown) => void> = {}, el = { addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const w = { camera: { toWorld: (x: number, y: number) => ({ x, y }) }, gaze() {}, touched() {}, actorAt: () => null, busy: false }, p = new Pointer(el as unknown as HTMLElement, w as unknown as World);
  let px = 0, lx = 0, calls = 0; p.add({ id: 't', priority: 1, down: (t) => { lx = t.sx; return true; }, move: (t: Touch) => { calls++; for (const q of t.path) { px += Math.abs(q.sx - lx); lx = q.sx; } expect(t.path.at(-1)!.sx).toBe(t.sx); } });
  const at = (i: number) => ({ pointerId: 1, clientX: 100 + Math.abs((i % 20) - 10) * 9, clientY: 50 }), all = Array.from({ length: 120 }, (_, i) => at(i)); on.pointerdown(all[0]);
  for (let i = n; i < 120; i += n) { const l = all.slice(i - n + 1, i + 1); on.pointermove({ ...l.at(-1)!, ...(coalesced ? { getCoalescedEvents: () => l } : {}) }); } return { px, calls };
}
it('묶여 온 움직임도 지나온 자리를 다 센다', () => { const fast = rubbed(1), slow = rubbed(10); expect(slow.calls).toBeLessThan(fast.calls / 8); expect(slow.px).toBeGreaterThan(fast.px * 0.9); });
it('묶음을 알려 주지 않는 브라우저에서도 그대로 움직인다', () => { expect(rubbed(1, false).px).toBe(rubbed(1).px); });
