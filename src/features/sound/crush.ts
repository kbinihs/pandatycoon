// crush.ts — 부서지고, 빨고, 삼키는 소리를 숫자 배열로 만든다. 오디오도 화면도 모르는 순수한 셈이라 시험에서도 그대로 돌린다.
// 부서짐: 크기가 제각각인 작은 충격이 불규칙한 때에 쏟아지고, 충격마다 조금씩 다른 높이로 짧게 울린다(PhISEM 계열).
// 충격이 1초에 수백 개라 하나하나 들리지 않고 한 덩어리의 거친 질감이 된다.

/** 만드는 소리의 표본 수(1초). 8kHz 위로는 거의 쓰지 않으므로 이만하면 되고, 셈과 기억 공간이 줄어든다 */
export const RATE = 32000;
/** 울림 하나: 높이(Hz), 사라지는 시간(초), 크기 */
export type Mode = [f: number, tau: number, g: number];
/** 부스러짐 한 무더기 */
export interface Grit {
  t: number; d: number; /** 충격 수 */ n: number; g: number; /** 가장 거셀 때(0~1). 클수록 부드럽게 시작한다 */ peak: number;
  modes: Mode[]; /** 충격마다 높이가 흩어지는 정도 */ stray?: number; /** 크기 차이. 작을수록 큰 조각이 섞인다 */ even?: number;
  /** 물기·섬유가 스치는 소리: 높이(Hz)와 크기 */ hiss?: [f: number, g: number];
}
/** 큰 쪼개짐 한 번. 속 빈 줄기나 단단한 살이 통째로 울린다 */
export interface Snap { t: number; g: number; modes: Mode[] }
/** 꿀꺽·쪽: 높이가 미끄러지는 물방울 같은 소리. breath는 섞이는 숨소리 */
export interface Slip { t: number; d: number; g: number; f: number; to: number; breath?: number }
/** 냠: 목소리. 입이 열렸다 닫힌다 */
export interface Yum { t: number; d: number; g: number; f: number }
export interface Bite { /** 길이(초) */ d: number; /** 다듬은 뒤의 최대 크기 0~1 */ g: number; /** 이보다 높은 소리는 깎는다(Hz) */ soft: number; /** 처음 커지는 시간(초) */ a?: number; grit?: Grit[]; snap?: Snap[]; slip?: Slip[]; yum?: Yum[] }

/** 씨앗이 같으면 늘 같은 순서 */
export const seeded = (s: number) => { s = (s * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const { PI, exp, sin, cos, min, max, round } = Math;
/** 울림 하나를 더한다. 천천히 부푸는 모양(t·e^-t)이라 톡 튀지 않는다 */
function ring(o: Float32Array, at: number, f: number, tau: number, g: number, soft: boolean) {
  const n = min(o.length, round(at * RATE) + round(tau * 7 * RATE)), w = (2 * PI * f) / RATE, k = exp(-1 / (tau * RATE)), c = 2 * k * cos(w), up = Math.E / (tau * RATE); let y1 = 0, y0 = sin(w) * k, j = 0;
  for (let i = max(0, round(at * RATE)); i < n; i++, j++) { o[i] += y1 * g * (soft ? j * up : 1); const y = c * y0 - k * k * y1; y1 = y0; y0 = y; }
}
const bell = (x: number, p: number) => (x <= 0 || x >= 1 ? 0 : (x / p) * exp(1 - x / p) * min(1, (1 - x) * 5));
function grit(o: Float32Array, q: Grit, r: () => number) {
  const stray = q.stray ?? 0.16, even = q.even ?? 2.2; let sum = 0; const hits: [number, number][] = [];
  for (let i = 0; i < q.n; i++) { let x: number; do x = r(); while (r() > bell(x, q.peak)); const a = min(5, r() ** (-1 / even)) * (0.12 + 0.88 * bell(x, q.peak)); /* 끝에 홀로 남는 조각은 작게. 딱 소리로 튀지 않는다 */ hits.push([x, a]); sum += a * a; }
  const k = q.g / Math.sqrt(sum || 1);
  for (const [x, a] of hits) { const sh = 1 + (r() + r() - 1) * stray * 2, s = r() < 0.5 ? -k * a : k * a; for (const [f, tau, g] of q.modes) if (r() < 0.8) ring(o, q.t + x * q.d, f * sh * (1 + (r() - 0.5) * stray), tau * (0.6 + r() * 0.8), g * s, true); }
  if (q.hiss) { const [f, g] = q.hiss, w = (2 * PI * f) / RATE, R = 0.8, c = 2 * R * cos(w); let y1 = 0, y2 = 0, wob = 0; const s = round(q.t * RATE), n = round(q.d * RATE); for (let i = 0; i < n && s + i < o.length; i++) { const y = (r() * 2 - 1) * 0.4 + c * y1 - R * R * y2; y2 = y1; y1 = y; wob += (r() - 0.5 - wob) * 0.02; /* 고르지 않게 스친다 */ if (s + i >= 0) o[s + i] += y * g * q.g * bell(i / n, q.peak) * (0.55 + max(-0.45, wob * 9)); } }
}
function slip(o: Float32Array, q: Slip, r: () => number) {
  const s = round(q.t * RATE), n = round(q.d * RATE); let ph = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < n && s + i < o.length; i++) { const x = i / n, f = q.f * (q.to / q.f) ** (x * x), e = min(1, x * 6) * (1 - x) ** 1.4; ph += (2 * PI * f) / RATE; const w = (4 * PI * f) / RATE, y = (r() * 2 - 1) * 0.3 + 1.86 * cos(w) * y1 - 0.8649 * y2; y2 = y1; y1 = y; o[s + i] += q.g * e * (sin(ph) + 0.45 * sin(ph * 2) + 0.16 * sin(ph * 3) + (q.breath ?? 0) * y); }
}
const PART = [[270, 1900], [820, 1450], [300, 900]]; // ㄴ → ㅑ → ㅁ 의 입 모양
function yum(o: Float32Array, q: Yum) {
  const s = round(q.t * RATE), n = round(q.d * RATE), H = Math.floor(2800 / q.f), amp = new Float32Array(H + 1); let ph = 0;
  for (let i = 0; i < n && s + i < o.length; i++) {
    const x = i / n; if (i % 64 === 0) { const u = x < 0.4 ? x / 0.4 : 1 + (x - 0.4) / 0.6, a = PART[min(1, Math.floor(u))], b = PART[min(2, Math.floor(u) + 1)], v = u % 1, e = v * v * (3 - 2 * v); for (let h = 1; h <= H; h++) { let z = 0; for (const m of [0, 1]) { const F = a[m] + (b[m] - a[m]) * e, bw = 90 + 60 * m; z += (m ? 0.5 : 1) / (1 + ((h * q.f - F) / bw) ** 2); } amp[h] = (z + 0.03) / h ** 0.4; } }
    ph += (2 * PI * q.f * (1.06 - 0.16 * x)) / RATE; let y = 0; for (let h = 1; h <= H; h++) y += amp[h] * sin(ph * h); o[s + i] += y * q.g * min(1, x * 7) * min(1, (1 - x) * 3.2);
  }
}
/** 한 번 분량을 만든다. r 이 다르면 충격의 때·크기·높이·길이가 모두 달라진다 */
export function crush(q: Bite, r: () => number): Float32Array<ArrayBuffer> {
  const o = new Float32Array(round(q.d * RATE)), hi = 1 + (r() - 0.5) * 0.18, long = 1 + (r() - 0.5) * 0.3, j = (t: number) => t * long, up = (l: Mode[]): Mode[] => l.map(([f, tau, g]) => [f * hi, tau, g * (0.75 + r() * 0.5)]);
  for (const g of q.grit ?? []) grit(o, { ...g, t: j(g.t), d: g.d * long, n: round(g.n * (0.8 + r() * 0.4)), modes: up(g.modes), g: g.g * (0.85 + r() * 0.3) }, r);
  for (const s of q.snap ?? []) for (const [f, tau, g] of up(s.modes)) ring(o, j(s.t) + r() * 0.0012, f, tau, g * s.g * (0.8 + r() * 0.4), false);
  for (const s of q.slip ?? []) slip(o, { ...s, t: j(s.t), f: s.f * hi, to: s.to * hi }, r); for (const y of q.yum ?? []) yum(o, { ...y, f: y.f * hi });
  // 다듬기: 작은 스피커가 못 내는 낮은 소리와 날카로운 높은 소리를 깎고, 튀는 꼭대기를 둥글린다
  const lp = 1 - exp((-2 * PI * q.soft * (0.85 + r() * 0.3)) / RATE), hp = exp((-2 * PI * 230) / RATE); let l1 = 0, l2 = 0, x1 = 0, h1 = 0, top = 0, rms = 0;
  for (let i = 0; i < o.length; i++) { l1 += (o[i] - l1) * lp; l2 += (l1 - l2) * lp; h1 = hp * (h1 + l2 - x1); x1 = l2; o[i] = h1; top = max(top, Math.abs(h1)); rms += h1 * h1; }
  rms = Math.sqrt(rms / o.length); const drive = 1 / max(rms * 4.6, top * 0.6, 1e-6), a = max(1, round((q.a ?? 0.002) * RATE)), z = round(0.012 * RATE); top = 0;
  for (let i = 0; i < o.length; i++) { const v = Math.tanh(o[i] * drive) * min(1, 0.5 - 0.5 * cos(PI * min(1, i / a))) * min(1, (o.length - 1 - i) / z); o[i] = v; top = max(top, Math.abs(v)); }
  const k = (q.g * (0.85 + r() * 0.15)) / (top || 1); for (let i = 0; i < o.length; i++) o[i] *= k; return o;
}
