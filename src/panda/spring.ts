/** 감쇠 스프링. v 현재값, t 목표값, d 속도, f 빠르기(Hz), z 감쇠(1이면 출렁임 없음) */
export class Spring {
  v: number; t: number; d = 0;
  constructor(v = 0, public f = 3, public z = 0.6) { this.v = this.t = v; }
  step(dt: number): number {
    const w = this.f * 2 * Math.PI;
    for (let n = 2, h = dt / n; n--; ) { this.d += (w * w * (this.t - this.v) - 2 * this.z * w * this.d) * h; this.v += this.d * h; }
    return this.v;
  }
}
