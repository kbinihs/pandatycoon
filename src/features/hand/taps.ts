// taps.ts — 톡 눌렀을 때 판다마다 다른 반응. 첫 번째는 그 판다의 간판 반응, 이어서 누르면 다른 것도 섞인다.
import type { PandaId } from '../../game/tuning';

export const TAPS: Record<PandaId, [main: string, ...rest: string[]]> = {
  mom: ['startle', 'nod', 'giggle', 'wave'],
  dad: ['flop', 'giggle', 'scratch', 'nod'],
  first: ['hop', 'cheer', 'wave', 'giggle'],
  gom: ['wonder', 'nod', 'scratch', 'giggle'],
  hu: ['wiggle', 'cheer', 'hop', 'wave'],
};
/** 바로 앞 반응과 겹치지 않게 고른다. fresh면 간판 반응부터 */
export function nextTap(id: PandaId, last: string | null, fresh: boolean, rand = Math.random): string {
  const [main, ...rest] = TAPS[id]; if (fresh && last !== main) return main; if (last !== main && rand() < 0.45) return main;
  const l = rest.filter((n) => n !== last); return l[(rand() * l.length) | 0];
}
