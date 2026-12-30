// game.ts — 게임의 상태와 핵심 동작. 그림을 전혀 모른다.
import { bus } from './events';
import { residentOn } from './family';
import { ageOn, can, isBorn, milestonesOn, stageOf, weightOn } from './growth';
import { moveOut } from './life';
import { newGame, type Alumnus, type GameState, type PandaRecord } from './state';
import { TWINS, type Ability, type PandaId } from './tuning';

export const dateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export class Game {
  state: GameState = newGame();
  private subs = new Set<() => void>();
  /** 상태를 바꿀 때는 언제나 이 함수로. 화면과 저장이 따라온다 */
  change(fn: (s: GameState) => void) { fn(this.state); for (const f of [...this.subs]) f(); }
  subscribe(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  load(s: GameState) { this.state = s; for (const f of [...this.subs]) f(); }

  // ---------- 식구 ----------
  get day() { return this.state.day; }
  panda(id: PandaId): PandaRecord { return this.state.pandas.find((p) => p.id === id)!; }
  /** 이미 태어난 식구 */
  get family() { return this.state.pandas.filter((p) => isBorn(p, this.day)); }
  /** 그날 그 자리에 살던 판다. 떠난 판다도 찾는다 */
  resident(id: PandaId, day: number): PandaRecord { return residentOn(this.state, id, day); }
  nameOn(id: PandaId, day: number) { return this.resident(id, day).name; }
  /** 쌍둥이 자리의 무리가 태어난 날(이사한 뒤에는 새 무리가 태어날 날) */
  get twinsBorn() { return this.panda(TWINS[0]).bornDay; }
  /** 이사하는 날의 쌍둥이. 식구에서는 빠졌지만 떠나는 장면을 볼 때까지 마을에 있다 */
  get leaving(): Alumnus[] { return this.state.alumni.filter((a) => !a.waved && !isBorn(this.panda(a.id), this.day)); }
  age(id: PandaId) { return ageOn(this.panda(id), this.day); }
  stage(id: PandaId) { return stageOf(this.age(id)); }
  can(id: PandaId, what: Ability) { return can(this.panda(id), what, this.day); }
  weight(id: PandaId, day = this.day) { return weightOn(this.panda(id), day); }
  rename(id: PandaId, name: string) { const n = name.trim().slice(0, 8); if (!n) return; this.change(() => { const p = this.panda(id); p.name = n; delete p.unnamed; }); bus.emit('renamed', { panda: id, name: n }); }
  /** 좋아하는 것을 알아냈다. 처음이면 true. 떠나는 날의 쌍둥이 것은 다음 아기의 기록에 적지 않는다 */
  discover(id: PandaId, key: string): boolean { if (this.leaving.some((a) => a.id === id) || this.panda(id).found.includes(key)) return false; this.change(() => { this.panda(id).found.push(key); }); bus.emit('discovered', { panda: id, key }); return true; }

  // ---------- 살림 ----------
  addLeaves(n: number) { this.change((s) => { s.leaves = Math.max(0, s.leaves + n); }); bus.emit('leaves', { count: this.state.leaves, change: n }); }
  /** 값을 치른다. 모자라면 아무것도 바꾸지 않고 false */
  spend(n: number): boolean { if (n > this.state.leaves) return false; this.addLeaves(-n); return true; }
  place(slot: string, item: string | null) { this.change((s) => { s.placed[slot] = item; }); bus.emit('placed', { slot, item }); }

  // ---------- 하루 ----------
  /** 앱을 열 때 부른다. 실제 날짜가 바뀌었으면 돌본 날이 한 칸 올라간다. 몇 날을 쉬어도 한 칸이다 */
  openDay(now = new Date()): boolean {
    const today = dateKey(now); if (this.day > 0 && today <= this.state.lastDate) return false;
    this.advanceDay({ date: today }); return true;
  }
  advanceDay({ date = dateKey(new Date()), skipped = false }: { date?: string; skipped?: boolean } = {}) {
    if (this.day > 0) bus.emit('dayEnded', { day: this.day });
    const day = this.day + 1, news = milestonesOn(day, this.twinsBorn); let moved: PandaId[] = [];
    this.change((s) => { s.day = day; if (date > s.lastDate) s.lastDate = date; for (const m of news) s.milestones[m.id] ??= day; if (news.some((m) => m.id === 'twins-move')) moved = moveOut(s, day); });
    for (const panda of moved) bus.emit('replaced', { panda });
    bus.emit('dayStarted', { day, first: day === 1, skipped }); for (const m of news) bus.emit('milestone', m);
  }
}
export const game = new Game();
