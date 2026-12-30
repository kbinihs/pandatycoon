// art.ts — 지붕 색과 가게 그림
import { brush, COLOR as C, defineProp, prop, spline, type RGB } from '../../kit';
import { ROOF } from './rules';

export const ROOFS: Record<string, RGB> = { 'roof-blue': [146, 186, 218], 'roof-green': [156, 190, 126], 'roof-plum': [192, 160, 206] };
export const roofColor = (id: string | null | undefined): RGB => ROOFS[id ?? ''] ?? C.red;
for (const [id, rgb] of Object.entries({ ...ROOFS, 'roof-red': C.red as RGB })) defineProp(id, (g) => {
  prop(g, 'house'); brush(g, 'dc-' + ROOF, () => spline([[8, 48], [28, 28], [50, 12], [72, 28], [94, 48], [86, 53], [50, 50], [16, 53]], 1.6), rgb, { flow: () => 1.2 });
});
