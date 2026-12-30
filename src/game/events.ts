// events.ts — 기능끼리는 이 버스로만 알린다.
// 새 사건은 자기 기능 파일에서 더할 수 있다:
//   declare module '../../game/events' { interface GameEvents { bathed: { panda: PandaId } } }
import type { Zone } from '../panda/panda';
import type { FoodId, Milestone, PandaId, Taste } from './tuning';

export interface GameEvents {
  tapped: { panda: PandaId };
  petted: { panda: PandaId; zone: Zone; favorite: boolean };
  /** 좋아하는 곳을 기분 좋게 쓰다듬어 주었다 */
  soothed: { panda: PandaId };
  hugged: { panda: PandaId };
  /** 품에서 재워 주었다 */
  lulled: { panda: PandaId };
  fed: { panda: PandaId; food: FoodId | string; taste: Taste };
  played: { panda: PandaId; toy: string };
  weighed: { panda: PandaId; kg: number };
  brushed: { panda: PandaId };
  checked: { panda: PandaId };
  cleaned: { what: string };
  /** 마을 자리에 물건을 놓았다(null이면 치웠다) */
  placed: { slot: string; item: string | null };
  /** 좋아하는 것을 처음 알아냈다. key 예: 'pet:head', 'food:apple' */
  discovered: { panda: PandaId; key: string };
  renamed: { panda: PandaId; name: string };
  /** 이 자리에 새 아기가 들어온다. 앞에 살던 판다의 기록(먹어 본 것, 몸무게 …)은 비운다 */
  replaced: { panda: PandaId };
  leaves: { count: number; change: number };
  /** 돌본 날이 올라갔다. first: 처음 시작, skipped: 보호자가 넘김 */
  dayStarted: { day: number; first: boolean; skipped: boolean };
  dayEnded: { day: number };
  /** 다음 날 아침으로 넘겨 달라는 부탁. 앱이 듣고 보호자 메뉴와 같은 길로 넘긴다 */
  skipDay: object;
  milestone: Milestone;
  /** 판다들이 반기기를 마치고 놀 준비가 됐다 */
  greeted: { day: number };
  /** 소리 내 달라는 부탁. 소리 기능이 듣는다. 예: tap, heart, purr, pop, hug, step */
  sfx: { name: string; panda?: PandaId };
}
type Fn<K extends keyof GameEvents> = (e: GameEvents[K]) => void;
const map = new Map<keyof GameEvents, Set<(e: never) => void>>();
export const bus = {
  /** 듣기. 돌려주는 함수를 부르면 그만 듣는다 */
  on<K extends keyof GameEvents>(k: K, fn: Fn<K>): () => void { let s = map.get(k); if (!s) map.set(k, (s = new Set())); s.add(fn as never); return () => s.delete(fn as never); },
  emit<K extends keyof GameEvents>(k: K, e: GameEvents[K]) { for (const f of [...(map.get(k) ?? [])]) try { (f as Fn<K>)(e); } catch (err) { console.error(`[bus:${k}]`, err); } },
};
