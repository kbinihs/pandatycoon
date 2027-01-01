// pointer.ts — 손가락 하나를 받아 "누가 받을지"를 정한다. 먼저 받겠다고 한 쪽이 뗄 때까지 다 받는다.
import type { Zone } from '../panda/panda';
import type { Actor } from './actor';
import type { World } from './world';

export interface Touch {
  /** 화면 위치(px)와 마을 위치 */ sx: number; sy: number; x: number; y: number;
  /** 처음 누른 화면 위치, 누른 뒤 흐른 시간(초), 움직인 거리(px) */ sx0: number; sy0: number; age: number; moved: number;
  /** 지금 손가락 아래의 판다와 부위 */ actor: Actor | null; zone: Zone | null;
  /** 지난 소식 뒤로 지나온 자리들(맨 끝이 지금). 화면이 느리면 브라우저가 여러 움직임을 하나로 묶어 알려 주므로, 문지른 거리는 이것으로 잰다 */ path: { sx: number; sy: number; x: number; y: number }[];
}
export interface PointerHandler {
  id: string;
  /** 큰 것부터 먼저 묻는다. 도구 100, 손 10, 마을 밀기 0 */
  priority: number;
  /** true를 돌려주면 이 손가락은 내 것 */
  down(t: Touch, w: World): boolean | void;
  move?(t: Touch, w: World): void;
  /** tap: 거의 움직이지 않고 뗐다 */
  up?(t: Touch, w: World, tap: boolean): void;
  cancel?(w: World): void;
}
export const TAP_SLOP = 12;

export class Pointer {
  private list: PointerHandler[] = []; private owner: PointerHandler | null = null; private id: number | null = null; private t0 = 0; private last: Touch | null = null;
  constructor(private el: HTMLElement, private w: World) {
    el.addEventListener('pointerdown', (e) => {
      if (this.id !== null) return; this.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } this.t0 = performance.now(); const t = (this.last = this.make(e, null)); w.gaze(t.x, t.y); if (t.actor && !w.busy) w.touched(t.actor);
      this.owner = this.list.find((h) => h.down(t, w)) ?? null;
    });
    el.addEventListener('pointermove', (e) => { if (e.pointerId !== this.id) { if (e.pointerType === 'mouse') { const p = this.at(e); w.gaze(p.x, p.y); } return; } const t = this.make(e, this.last), l = e.getCoalescedEvents?.() ?? []; if (l.length > 1) t.path = l.map((c) => this.at(c)); this.last = t; w.gaze(t.x, t.y); this.owner?.move?.(t, w); });
    el.addEventListener('pointerup', (e) => { if (e.pointerId !== this.id) return; const t = this.make(e, this.last), o = this.owner; this.id = null; this.owner = null; this.last = null; o?.up?.(t, w, t.moved < TAP_SLOP && t.age < 0.6); });
    el.addEventListener('pointercancel', (e) => { if (e.pointerId !== this.id) return; const o = this.owner; this.id = null; this.owner = null; this.last = null; o?.cancel?.(w); });
  }
  /** 등록. 돌려주는 함수를 부르면 빠진다 */
  add(h: PointerHandler) { this.list.push(h); this.list.sort((a, b) => b.priority - a.priority); return () => { this.list = this.list.filter((o) => o !== h); if (this.owner === h) this.owner = null; }; }
  get active() { return this.last; }
  /** 손가락이 가만히 있어도 시간은 흐른다(길게 누르기용) */
  tick() { if (this.last) this.last.age = (performance.now() - this.t0) / 1000; }
  private at(e: PointerEvent) { const b = this.el.getBoundingClientRect(), sx = e.clientX - b.left, sy = e.clientY - b.top; return { sx, sy, ...this.w.camera.toWorld(sx, sy) }; }
  private make(e: PointerEvent, prev: Touch | null): Touch { const p = this.at(e), a = this.w.actorAt(p.x, p.y); return { ...p, path: [p], sx0: prev?.sx0 ?? p.sx, sy0: prev?.sy0 ?? p.sy, age: (performance.now() - this.t0) / 1000, moved: (prev?.moved ?? 0) + (prev ? Math.hypot(p.sx - prev.sx, p.sy - prev.sy) : 0), actor: a?.actor ?? null, zone: a?.zone ?? null }; }
}
