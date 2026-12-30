// items.ts — 마을에 놓인 물건을 스스로 쓰러 간다. 물건마다의 want 가 마음의 크기다.
import { defineBehavior } from '../brain';
import type { Actor } from '../../world/actor';
import type { World } from '../../world/world';

const wanted = (a: Actor, w: World) => [...w.placed.values()].filter((p) => p.def.use && p.def.want && !p.user).map((item) => ({ item, v: Math.max(0, item.def.want!(a, item)) })).filter((o) => o.v > 0).sort((p, q) => q.v - p.v);
defineBehavior({ id: 'useitem', cool: 0.8, weight: (a, w) => (a.around ? wanted(a, w)[0]?.v ?? 0 : 0), *run(a, w) {
  const l = wanted(a, w); if (!l.length) return; let r = Math.random() * l.reduce((s, o) => s + o.v, 0); const it = l.find((o) => (r -= o.v) <= 0) ?? l[0]; yield* w.using(a, it.item);
} });
