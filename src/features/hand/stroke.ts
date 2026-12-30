// stroke.ts — 문지른 거리로 쓰다듬기의 진행을 셈한다. 그림을 모르는 순수한 규칙.
import { HAND } from '../../game/tuning';

export interface StrokeResult { /** 하트를 하나 띄울 때 */ heart: boolean; /** 이번 쓰다듬기를 "쓰다듬었다"고 칠 때(한 번) */ petted: boolean; /** 좋아하는 곳을 알아챘을 때(한 번) */ found: boolean }
export class StrokeMeter {
  private heart = 0; private total = 0; private fav = 0; private quiet = 0; private done = false; private noticed = false;
  /** 손을 뗀 지 오래되면 처음부터 */
  idle(dt: number) { this.quiet += dt; if (this.quiet > HAND.keep) this.reset(); }
  /** 손을 뗐지만 아직 이어지는 중인지 */
  get going() { return this.total > 0; }
  reset() { this.heart = this.total = this.fav = this.quiet = 0; this.done = this.noticed = false; }
  /** px만큼 문질렀다. favorite: 좋아하는 곳인지 */
  add(px: number, favorite: boolean): StrokeResult {
    this.quiet = 0; this.total += px; this.heart += px; if (favorite) this.fav += px; const r = { heart: false, petted: false, found: false };
    const need = favorite ? HAND.heartEveryFav : HAND.heartEvery; if (this.heart >= need) { this.heart = 0; r.heart = true; }
    if (!this.done && this.total >= HAND.pettedAt) r.petted = this.done = true;
    if (!this.noticed && this.fav >= HAND.foundAt) r.found = this.noticed = true;
    return r;
  }
}
