// registry.ts — 기능이 스스로 등록하는 곳. 공용 화면은 여기 등록된 것만 보고 그린다.
import type { ComponentType } from 'preact';
import type { Behavior } from '../behavior/brain';
import { defineBehavior } from '../behavior/brain';
import type { PandaId } from '../game/tuning';
import { defineItem, type ItemDef } from '../world/items';
import type { PointerHandler } from '../world/pointer';
import type { World } from '../world/world';

/** 아래 도구 줄의 버튼 하나. 권장 순서: 밥 10, 놀이 20, 돌봄 30, 꾸미기 40, 수첩 50 */
export interface Tool {
  id: string; label: string; /** 소품 이름(defineProp) */ icon: string; order: number;
  /** 도구를 고른 동안 도구 줄 위에 뜨는 쟁반 */
  tray?: ComponentType<{ close(): void }>;
  /** 도구를 고른 동안 화면 가운데 뜨는 창 */
  window?: ComponentType<{ close(): void }>;
  /** 도구를 고른 동안 마을을 누르면 손보다 먼저 받는다. down에서 true를 돌려주면 내 것 */
  pointer?: Omit<PointerHandler, 'id' | 'priority'>;
  onOpen?(w: World): void; onClose?(w: World): void;
}
/** 위쪽 표시. side는 왼쪽·가운데·오른쪽 */
export interface Hud { id: string; order: number; side: 'left' | 'center' | 'right'; view: ComponentType }
/** 마을 위에 늘 떠 있는 층(버튼, 안내). 비어 있을 때는 null을 그린다 */
export interface Overlay { id: string; view: ComponentType }
/** 수첩의 쪽. per가 'panda'면 판다마다 한 쪽씩, 'book'이면 수첩에 하나 */
export interface NotePage { id: string; order: number; label: string; icon: string; per: 'panda' | 'book'; view: ComponentType<{ panda: PandaId }> }
/** 보호자 메뉴의 한 줄 */
export interface GuardianItem { id: string; order: number; view: ComponentType<{ close(): void }> }

export interface Feature {
  id: string; tools?: Tool[]; hud?: Hud[]; overlays?: Overlay[]; pages?: NotePage[]; guardian?: GuardianItem[]; behaviors?: Behavior[]; items?: ItemDef[];
  /** 저장을 읽은 뒤, 새 하루를 열기 전에 한 번 부른다. 여기서 bus를 듣고, 마을에 포인터·그리기를 붙인다. 이때 판다는 아직 없다 */
  setup?(w: World): void;
}
const by = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
class Registry {
  features = new Map<string, Feature>(); private subs = new Set<() => void>(); private world: World | null = null;
  add(f: Feature) {
    if (this.features.has(f.id)) console.warn(`[feature] ${f.id} 를 두 번 등록했습니다`); this.features.set(f.id, f);
    f.behaviors?.forEach(defineBehavior); f.items?.forEach(defineItem); if (this.world) f.setup?.(this.world); for (const s of [...this.subs]) s();
  }
  private all<K extends 'tools' | 'hud' | 'overlays' | 'pages' | 'guardian'>(k: K) { return [...this.features.values()].flatMap((f) => (f[k] ?? []) as NonNullable<Feature[K]>[number][]); }
  get tools() { return (this.all('tools') as Tool[]).sort(by); }
  get hud() { return (this.all('hud') as Hud[]).sort(by); }
  get overlays() { return this.all('overlays') as Overlay[]; }
  get pages() { return (this.all('pages') as NotePage[]).sort(by); }
  get guardian() { return (this.all('guardian') as GuardianItem[]).sort(by); }
  subscribe(f: () => void) { this.subs.add(f); return () => { this.subs.delete(f); }; }
  /** 앱이 한 번 부른다 */
  start(w: World) { this.world = w; for (const f of this.features.values()) try { f.setup?.(w); } catch (e) { console.error(`[feature:${f.id}]`, e); } }
}
export const registry = new Registry();
export const registerFeature = (f: Feature) => registry.add(f);
