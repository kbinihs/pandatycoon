// store.ts — 저장하는 곳의 약속. 나중에 계정 저장을 더할 때는 이 약속을 지키는 저장소를 하나 더 만들면 된다.
export interface SaveStore {
  readonly kind: string;
  load(): Promise<unknown | null>;
  save(data: unknown): Promise<void>;
  clear(): Promise<void>;
}
export class MemoryStore implements SaveStore {
  readonly kind = 'memory'; private data: unknown = null;
  async load() { return this.data === null ? null : structuredClone(this.data); }
  async save(d: unknown) { this.data = structuredClone(d); }
  async clear() { this.data = null; }
}
/** IndexedDB 저장. 바로 앞 저장본도 하나 남겨 둔다 */
export class IdbStore implements SaveStore {
  readonly kind = 'indexeddb'; private db: Promise<IDBDatabase> | null = null;
  constructor(private name = 'panda-village') {}
  private open() {
    return (this.db ??= new Promise((ok, no) => {
      const q = indexedDB.open(this.name, 1); q.onupgradeneeded = () => q.result.createObjectStore('save');
      q.onsuccess = () => { q.result.onclose = () => { this.db = null; }; q.result.onversionchange = () => { q.result.close(); this.db = null; }; ok(q.result); }; q.onerror = () => { this.db = null; no(q.error); };
    }));
  }
  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const go = async () => { const db = await this.open(); return new Promise<T>((ok, no) => { const tx = db.transaction('save', mode), r = fn(tx.objectStore('save')); tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
    try { return await go(); } catch (e) { this.db = null; if ((e as Error)?.name === 'QuotaExceededError') throw e; return go(); } // iOS는 뒤에 있던 앱의 연결을 끊는다. 한 번 더 연다
  }
  async load() { return (await this.run('readonly', (s) => s.get('now'))) ?? (await this.run('readonly', (s) => s.get('prev'))) ?? null; }
  loadPrev() { return this.run('readonly', (s) => s.get('prev')); }
  private kept = false;
  async save(d: unknown) {
    if (!this.kept) { const old = await this.run('readonly', (s) => s.get('now')); if (old) await this.run('readwrite', (s) => s.put(old, 'prev')); this.kept = true; }
    await this.run('readwrite', (s) => s.put(d, 'now'));
  }
  async clear() { await this.run('readwrite', (s) => s.clear()); }
}
export async function openStore(): Promise<SaveStore> {
  try { const s = new IdbStore(); await s.load(); return s; } catch (e) { console.warn('저장소를 열지 못해 이번에는 저장하지 않습니다', e); return new MemoryStore(); }
}
