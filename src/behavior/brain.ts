// brain.ts — 판다가 스스로 할 일을 고르고, 한 번에 한 가지 일(대본)을 이어 가게 한다.
import type { Actor } from '../world/actor';
import type { World } from '../world/world';
import { PACE } from '../game/tuning';
import { smooth } from '../panda/paint';

/** 대본: yield 할 때마다 한 장면이 지나가고, 지난 시간(초)을 돌려받는다 */
export type Script = Generator<void, void, number>;
export const PRIO = { /** 스스로 고른 일 */ idle: 0, /** 다른 판다가 부른 일 */ social: 1, /** 아이가 시킨 일 */ asked: 2, /** 꼭 해야 하는 연출 */ scene: 3 } as const;

export interface Behavior {
  id: string;
  /** 지금 얼마나 하고 싶은지. 0이면 안 한다. 보통 0~1, 꼭 하고 싶으면 그보다 크게 */
  weight(a: Actor, w: World): number;
  run(a: Actor, w: World): Script;
  /** 한 번 하고 나서 다시 하고 싶어지는 데 걸리는 시간 배율(기본 1) */
  cool?: number;
}
const registry = new Map<string, Behavior>();
export const defineBehavior = (b: Behavior) => { registry.set(b.id, b); };
export const allBehaviors = () => [...registry.values()];

/** 무게대로 하나 뽑는다. 방금 한 일일수록 무게가 줄어 같은 일이 되풀이되지 않는다 */
export function choose<T extends { id: string; cool?: number }>(list: { b: T; w: number }[], since: (id: string) => number, rand: () => number): T | null {
  const scored = list.map(({ b, w }) => ({ b, w: Math.max(0, w) * (0.03 + 0.97 * smooth(4, PACE.bored * (b.cool ?? 1), since(b.id))) })).filter((o) => o.w > 0.0001);
  let sum = 0; for (const o of scored) sum += o.w; let r = rand() * sum;
  for (const o of scored) if ((r -= o.w) <= 0) return o.b; return scored[scored.length - 1]?.b ?? null;
}

interface Job { id: string; script: Script; prio: number; done(ok: boolean): void; begun: boolean }
export class Brain {
  private job: Job | null = null; private last = new Map<string, number>(); private clock = 0; private gap = Math.random() * 1.5;
  /** 스스로 고르기를 멈춘다(하던 일과 시킨 일은 계속) */
  paused = false;
  constructor(private a: Actor) {}
  get doing() { return this.job?.id ?? null; }
  get prio() { return this.job?.prio ?? -1; }
  /** 일을 시킨다. 더 중요한 일을 하는 중이면 거절(false). 끝까지 하면 true로 끝난다 */
  perform(id: string, script: Script | ((a: Actor) => Script), prio: number = PRIO.asked): Promise<boolean> {
    if (this.job && this.job.prio > prio) return Promise.resolve(false);
    this.stop(); return new Promise((done) => { this.job = { id, script: typeof script === 'function' ? script(this.a) : script, prio, done, begun: false }; });
  }
  free(prio: number = PRIO.social) { return !this.job || this.job.prio < prio; }
  stop() { const j = this.job; if (!j) return; this.job = null; try { j.script.return(); } catch (e) { console.error(e); } this.last.set(j.id, this.clock); j.done(false); }
  /** 다음 일을 고르기까지 쉬는 시간 */
  rest(sec: number) { this.gap = Math.max(this.gap, sec); }
  since(id: string) { return this.clock - (this.last.get(id) ?? -1e4); }
  update(dt: number, w: World) {
    this.clock += dt;
    if (!this.job) {
      if (this.paused || (this.gap -= dt) > 0) return;
      const b = choose(allBehaviors().map((q) => ({ b: q, w: q.weight(this.a, w) })), (id) => this.since(id), Math.random); if (!b) { this.gap = 1; return; }
      void this.perform(b.id, b.run(this.a, w), PRIO.idle); this.gap = PACE.rest[0] + Math.random() * (PACE.rest[1] - PACE.rest[0]);
    }
    const j = this.job!; let r: IteratorResult<void, void>;
    try { r = j.begun ? j.script.next(dt) : ((j.begun = true), (j.script as Generator<void, void, unknown>).next()); } catch (e) { console.error(`[behavior:${j.id}]`, e); r = { done: true, value: undefined }; }
    if (r.done && this.job === j) { this.job = null; this.last.set(j.id, this.clock); j.done(true); }
  }
}
