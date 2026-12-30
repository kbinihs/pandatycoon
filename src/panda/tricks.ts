// tricks.ts — 스스로 부리는 재롱의 몸놀림. reactions.ts 와 같은 방식으로 등록한다.
import { smooth } from './paint';
import { bump, defineReaction, type Act } from './reactions';
import type { ExprName } from './expressions';

const { sin, PI, abs, exp } = Math;
const on = (a: Act, stage: number, e: ExprName) => { if (a.stage < stage) { a.stage = stage; a.expr = e; } };

/** 크으으게 하품: 숨을 들이마시며 길어지고, 부르르 떨고, 푹 꺼지고, 입맛을 다신다 */
defineReaction('bigyawn', { quick: true, run(u, a, B, q) {
  on(a, 0, 'sleepy'); const up = smooth(0.35, 1.25, u) * (1 - smooth(2.1, 2.45, u)); if (u > 0.35) on(a, 1, 'yawn'); if (u > 0.4 && u < 2.1) q.visit('stretch', 0.7); if (u >= 2.1) q.visit(null, 0.45);
  B.sq = -0.085 * up + bump(u - 2.3, 0.5) * 0.09 + (u > 1.3 && u < 2 ? sin(u * 48) * 0.007 : 0); B.lean = a.dir * 0.035 * up; q.S.pitch.t = -0.45 * up; if (u > 1.4 && u < 2) { q.S.earL.d -= 0.9; q.S.earR.d += 0.9; }
  if (u > 2.35) on(a, 2, 'soothed'); if (u > 2.6) q.S.pitch.t = 0.25 * abs(sin((u - 2.6) * 8)); if (u > 3.4) on(a, 3, 'cheery'); return 4.2;
} });
/** 아… 아… 에취! 제 소리에 제가 놀라 엉덩방아. 그리고 두리번두리번 시치미 */
export const SNEEZE_AT = 1.62;
defineReaction('sneeze', { quick: true, run(u, a, B, q) {
  on(a, 0, 'sniff'); const s = u - SNEEZE_AT, in1 = bump(u - 0.25, 0.55), in2 = smooth(0.85, 1.5, u) * (1 - smooth(SNEEZE_AT - 0.04, SNEEZE_AT + 0.04, u));
  if (s < 0) { if (u > 0.85) on(a, 1, 'presneeze'); B.sq = -0.03 * in1 - 0.07 * in2; q.S.pitch.t = -0.35 * in1 - 0.9 * in2; B.lean = -a.dir * 0.02 * in2; q.S.wig.d += u > 1.2 ? 0.8 : 0; return 9; }
  if (s < 0.3) { on(a, 2, 'sneeze'); q.S.pitch.t = 1.2; q.S.pitch.v += (1.1 - q.S.pitch.v) * 0.4; } else if (s < 1.15) { on(a, 3, 'surprised'); q.S.pitch.t = -0.2; if (a.v === 0) q.S.yaw.t = 0; } else if (s < 2.5) { on(a, 4, 'surprised'); q.S.yaw.t = sin((s - 1.15) * 4.8) * 0.75; q.S.lx.t = q.S.yaw.t * 1.3; } else on(a, 5, 'shy');
  B.sq = 0.15 * exp(-s * 9) * (s < 0.3 ? 1 : 0) - 0.05 * bump(s - 0.3, 0.3) + 0.11 * bump(s - 0.6, 0.22); B.y = 26 * a.amp * bump(s - 0.3, 0.3); B.arm = bump(s - 0.26, 0.75) * 0.9; if (s > 0.28 && s < 0.36) { q.S.earL.d -= 5; q.S.earR.d += 5; } return SNEEZE_AT + 3.5;
} });
/** 딸꾹! 딸꾹! */
defineReaction('hiccup', { quick: true, run(u, a, B, q) {
  const T = 0.95, i = Math.floor(u / T), x = u - i * T, n = Math.min(4, a.n + 1); on(a, 0, 'calm'); if (i < n) { B.y = 15 * bump(x, 0.17); B.sq = 0.055 * bump(x - 0.17, 0.16) - 0.03 * bump(x, 0.12); if (x < 0.05) { q.S.earL.d -= 2.4; q.S.earR.d += 2.4; } on(a, 1 + i * 2, 'surprised'); if (x > 0.42) on(a, 2 + i * 2, i % 2 ? 'curious' : 'composed'); } else on(a, 20, 'shy'); return n * T + 1.1;
} });
/** 엉덩이 씰룩씰룩 */
defineReaction('shimmy', { quick: true, run(u, a, B, q) {
  const k = smooth(0, 0.2, u) * (1 - smooth(1.9, 2.3, u)), stop = a.v === 1 && u > 1 && u < 1.35 ? 0 : 1, w = u * 2 * PI * 2.1 * a.f; B.x = sin(w) * 13 * k * stop; B.lean = -sin(w) * 0.05 * k * stop; B.sq = 0.03 * abs(sin(w)) * k; q.S.wig.t = sin(w) * 0.9 * k; if (u > 2.3) q.S.wig.t = 0; return 2.5;
} });
/** 어질어질: 몸이 빙그르르 돌고 눈이 풀린다 */
defineReaction('dizzy', { quick: true, run(u, a, B, q) {
  const k = 1 - smooth(1.6, 2.5, u); on(a, 0, 'dizzy'); B.lean = sin(u * 5.2) * 0.13 * k * a.dir; B.x = sin(u * 5.2 + 1.2) * 9 * k; q.S.yaw.t = sin(u * 5.2 + 0.8) * 0.5 * k; q.S.lx.t = sin(u * 10) * 0.9 * k; q.S.ly.t = Math.cos(u * 10) * 0.7 * k; if (u > 2.4) on(a, 1, 'happy'); return 3.1;
} });
/** 옆으로 스르르: 앉은 채 기울다가 그대로 엎드려 잔다. 부르는 쪽에서 기울기가 다 되면 sleep 으로 바꾼다 */
export const TIP_AT = 1.5;
defineReaction('tip', { quick: true, run(u, a, B, q) { on(a, 0, 'asleep'); const e = smooth(0, 1, u / TIP_AT); B.lean = -q.dir * -0.36 * e * e * (1 - smooth(TIP_AT, TIP_AT + 0.75, u)); q.S.pitch.t = 0.4; return TIP_AT + 0.8; } });
/** 뒤로 벌러덩: 잠깐 버둥거리다 넘어간다 */
export const FALL_AT = 0.55;
defineReaction('fallback', { quick: true, run(u, a, B, q) {
  on(a, 0, 'surprised'); B.arm = bump(u, 0.75); B.y = 14 * bump(u - 0.3, 0.3); B.sq = -0.05 * bump(u, 0.55) + 0.13 * bump(u - 0.72, 0.28) + 0.04 * bump(u - 1.05, 0.25); if (u > 0.35 && u < 0.7) q.S.leg.d += sin(u * 40) * 2.2; if (u > 1.3) on(a, 1, 'blank'); return 1.6;
} });
