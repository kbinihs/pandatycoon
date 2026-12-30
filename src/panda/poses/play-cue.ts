// play-cue.ts — 놀이 포즈가 읽는 살아 있는 값. 대본이나 놀이기구가 매 장면 값을 넣고, 포즈는 읽어서 그리기만 한다.
import type { Drawable } from '../parts';
import type { Panda } from '../panda';

/** u·v·w의 뜻은 포즈마다 다르다(각 포즈의 설명 참고). toy는 몸에 닿아 함께 그리는 장난감(원점이 한가운데) */
export interface Cue { u: number; v: number; w: number; toy: Drawable }
const none: Drawable = { draw() {} }, cues = new WeakMap<Panda, Cue>();
export const cue = (p: Panda): Cue => { let c = cues.get(p); if (!c) cues.set(p, (c = { u: 0, v: 0, w: 0, toy: none })); return c; };
/** 값을 처음으로 돌리고 새 값을 넣는다 */
export const setCue = (p: Panda, o: Partial<Cue> = {}): Cue => Object.assign(cue(p), { u: 0, v: 0, w: 0, toy: none }, o);
