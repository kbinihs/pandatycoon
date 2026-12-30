import type { SaveStore } from './store';

/** 바뀐 뒤 잠깐 모았다가 저장한다. flush 는 바로 저장(화면이 가려질 때) */
export class Saver {
  private timer: ReturnType<typeof setTimeout> | null = null; private dirty = false; private busy: Promise<void> = Promise.resolve();
  constructor(private store: SaveStore, private snapshot: () => unknown, private delay = 700) {}
  touch() { this.dirty = true; this.timer ??= setTimeout(() => void this.flush(), this.delay); }
  flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer); this.timer = null; if (!this.dirty) return this.busy;
    this.dirty = false; const data = structuredClone(this.snapshot());
    return (this.busy = this.busy.then(() => this.store.save(data)).catch((e) => { this.dirty = true; console.warn('저장 실패', e); }));
  }
}
