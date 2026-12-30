// idle-tricks.ts — 재롱에 쓰는 앉은 몸짓들. 그림은 모두 이미 구운 팔다리를 쓴다(메모리가 늘지 않는다).
import { lerp } from '../paint';
import { definePose, defineSitPose, holdArm, raised, restArm, sitFrame } from '../pose';

const { sin, abs, max } = Math;
/** 귀 뒤 벅벅: 한 손을 머리 위로 올리고, 시원해서 뒷발까지 떤다 */
defineSitPose({ id: 'idle-itch', sit: ({ t, p }) => { const s = sin(t * 21); return { armR: { ...raised(p, 2.3 + s * 0.05, 3.75 + s * 0.17), over: true }, hrot: 0.2 + s * 0.012, hx: 7, hy: 5, lean: 0.03, footR: s * 0.3, feet: 0.06 + max(0, s) * 0.12 }; } });
/** 배 옆구리 긁적긁적 */
defineSitPose({ id: 'idle-belly', sit: ({ t, p }) => { const s = sin(t * 15); return { armL: restArm(-0.1 + s * 0.13, -5 * p.armS, 6 * p.armS + s * 4), hrot: 0.05, pitch: -0.15, lean: -0.025, footL: s * 0.1 }; } });
/** 두 손으로 얼굴 비비기: 세수 */
defineSitPose({ id: 'idle-rub', sit: ({ t }) => { const a = t * 8.5; return { armL: holdArm(-10 + sin(a) * 7, -30 + sin(a + 1.6) * 9, -0.1), armR: holdArm(-10 - sin(a) * 7, -30 + sin(a + 1.6) * 9, -0.1), hy: 5 + sin(a + 1.6) * 2, hrot: sin(a) * 0.035, pitch: 0.3 }; } });
/** 두 손으로 눈 가리기 */
defineSitPose({ id: 'idle-peek', expr: 'soothed', sit: ({ t, p }) => { const grown = (p.armS - 0.42) * 2, x = lerp(9, -6, grown), y = lerp(-51, -34, grown); return { armL: holdArm(x, y + sin(t * 2) * 1.5, 0.05), armR: holdArm(x, y + sin(t * 2) * 1.5, 0.05), hy: 6, pitch: 0.15, feet: 0.1 }; } });
/** 발 들고 흔들흔들: 뒤로 살짝 기대 두 발을 번쩍 들고 까딱인다. 아이들의 재주 */
defineSitPose({ id: 'idle-toes', fits: (age) => age < 2.4, sit: ({ t, p }) => { const s = sin(t * 2.6); return { armL: restArm(-0.5, 9 * p.armS, 22 * p.armS), armR: restArm(-0.5, 9 * p.armS, 22 * p.armS), feet: 1.15 + s * 0.12, footL: 0.3 + s * 0.3, footR: -0.3 + s * 0.3, lean: s * 0.085, hrot: -s * 0.1, hy: 2, pitch: 0.42 }; } });
/** 꾸벅꾸벅: 고개가 천천히 떨어졌다가 화들짝 올라온다 */
defineSitPose({ id: 'idle-doze', expr: 'sleepy', sit: ({ t }) => { const u = (t * 0.27) % 1, d = u < 0.78 ? (u / 0.78) ** 2 : max(0, 1 - (u - 0.78) / 0.05), up = u > 0.8 ? sin(((u - 0.8) / 0.2) * 3.1416) : 0; return { hy: d * 24 - up * 6, hx: d * 7, hrot: d * 0.13, pitch: d * 0.35 - up * 0.2, lean: d * 0.06, footL: -0.1, footR: 0.1 }; } });
/** 기대앉기: 짝에게 몸을 기울이고 고개를 얹는다. dir 쪽으로 기댄다 */
defineSitPose({ id: 'idle-lean', sit: (k) => { const d = k.panda.dir, s = sin(k.t * 0.9); return { lean: d * (0.085 + s * 0.012), hrot: d * (0.15 + s * 0.02), hx: d * 6, hy: 6, pitch: 0.12, footL: s * 0.12, footR: -s * 0.12 }; } });
/** 몸을 낮추고 노려보기: 덮치기 직전 엉덩이가 씰룩씰룩 */
defineSitPose({ id: 'idle-ready', sit: ({ t, p }) => { const s = sin(t * 13); return { armL: restArm(0.5, 4 * p.armS, 26 * p.armS), armR: restArm(0.5, 4 * p.armS, 26 * p.armS), hy: p.bodyH * 0.17, pitch: -0.2, lean: s * 0.045, hrot: -s * 0.05, footL: 0.2, footR: -0.2 }; } });
/** 발라당(정면): 발바닥과 배를 이쪽으로 하고 벌러덩 누웠다. 얼굴은 배 너머로 보인다 */
definePose({ id: 'idle-flop', view: 'front', frame(k) {
  const { p, t } = k, s = sin(t * 1.3), f = sitFrame(k, { armL: { ...raised(p, 1.75 + s * 0.05, 1.95), over: false }, armR: { ...raised(p, 1.75 - s * 0.05, 1.95), over: false }, feet: 0.75 + abs(s) * 0.1, footL: s * 0.14, footR: s * 0.14 }), q = 0.6;
  const head = f.places.find((o) => o.slot === 'head')!, rest = f.places.filter((o) => o !== head && !/^(uarm|hand)/.test(o.slot)), arms = f.places.filter((o) => /^(uarm|hand)/.test(o.slot));
  for (const o of rest) if (o.slot === 'body') { o.sy *= q; o.sx *= 1.05; } for (const o of arms) o.y *= q + 0.06; head.y = -p.bodyH * q - p.headH * 0.5; head.x = 0; if (head.head) head.head = { ...head.head, pitch: -0.55, sq: 0.95 };
  return { shade: [0, p.footX + p.footR * 2, 24], places: [...arms, head, ...rest] };
} });
