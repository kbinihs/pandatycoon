// ui.ts — 화면(버튼·창)의 지금 상태
import type { ComponentChildren } from 'preact';
import { bus } from '../game/events';
import type { World } from '../world/world';
import { registry } from './registry';

class Ui {
  world!: World;
  /** 고른 도구. null이면 손 */
  tool: string | null = null;
  toast: { text: string; key: number } | null = null;
  /** 도구 줄과 위쪽 표시를 잠시 숨긴다(안아 주기, 축하 장면) */
  quiet = 0;
  scenes: { key: number; view: () => ComponentChildren }[] = [];
  private subs = new Set<() => void>(); private n = 0; private off: (() => void) | null = null; private timer: ReturnType<typeof setTimeout> | undefined;
  subscribe(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  changed() { for (const f of [...this.subs]) f(); }
  /** 도구 고르기. 같은 것을 다시 부르거나 null이면 손으로 돌아온다 */
  pick(id: string | null) {
    const old = registry.tools.find((t) => t.id === this.tool), next = id && id !== this.tool ? registry.tools.find((t) => t.id === id) : undefined;
    this.off?.(); this.off = null; this.tool = next?.id ?? null; old?.onClose?.(this.world); next?.onOpen?.(this.world);
    if (next?.pointer) this.off = this.world.pointer.add({ ...next.pointer, id: 'tool:' + next.id, priority: 100 });
    this.changed();
  }
  /** 짧은 한 문장을 잠깐 보여 준다 */
  /** 떠 있는 말을 거둔다 */ unsay() { if (!this.toast) return; clearTimeout(this.timer); this.toast = null; this.changed(); }
  say(text: string, sec = 2.6) { this.toast = { text, key: ++this.n }; clearTimeout(this.timer); this.timer = setTimeout(() => { this.toast = null; this.changed(); }, sec * 1000); this.changed(); }
  /** 도구 줄 숨기기. 돌려주는 함수로 되돌린다 */
  hush() { this.quiet++; this.pick(null); let on = true; return () => { if (on) { on = false; this.quiet--; this.changed(); } }; }
  /** 화면 전체 장면(축하, 선물)을 띄운다. 돌려주는 함수로 닫는다 */
  scene(view: (close: () => void) => ComponentChildren) { const key = ++this.n, close = () => { this.scenes = this.scenes.filter((s) => s.key !== key); this.changed(); }; this.scenes = [...this.scenes, { key, view: () => view(close) }]; this.changed(); return close; }
}
export const ui = new Ui();
export const tapSound = () => bus.emit('sfx', { name: 'tap' });
