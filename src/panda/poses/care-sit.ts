// 돌봄을 받을 때의 앉은 모습들
import { defineSitPose, definePose, holdArm, place, restArm, sitFrame } from '../pose';

const { sin, abs } = Math;
/** 가슴 내밀기: 청진기를 대라고 턱을 들고 숨을 크게 쉰다 */
defineSitPose({ id: 'care-chest', sit: (k) => { const b = k.breath(0.4); return { armL: restArm(0.3 + b * 0.05, 5 * k.p.armS, 2), armR: restArm(0.3 + b * 0.05, 5 * k.p.armS, 2), hy: -5 - b * 4, pitch: -0.45, feet: 0.05 }; } });
/** 발밑의 숫자를 내려다보기 */
defineSitPose({ id: 'care-peek', sit: ({ t }) => ({ armL: restArm(-0.2, -4), armR: restArm(-0.2, -4), hy: 15, pitch: 1, hrot: sin(t * 1.6) * 0.05 }) });
/** 얼굴을 두 손으로 가리고 부끄러워하기 */
defineSitPose({ id: 'care-shy', sit: ({ t }) => ({ armL: holdArm(-10, -26 + sin(t * 3) * 2), armR: holdArm(-10, -26 + sin(t * 3 + 0.4) * 2), hy: 8, hrot: sin(t * 2.6) * 0.07, pitch: 0.45 }) });
/** 빗자루를 꼭 껴안고 흔들흔들. held가 빗자루다 */
definePose({ id: 'care-broom', view: 'front', lively: true, frame(k) {
  const { t, p } = k, w = sin(t * 5), f = sitFrame(k, { armL: holdArm(-16, 34 * p.armS, 0.05), armR: holdArm(-16, 44 * p.armS, 0.05), lean: w * 0.05, hrot: 0.12 + w * 0.04, hx: 6, feet: 0.12 + abs(w) * 0.12 }), i = f.places.findIndex((q) => q.slot === 'handL'), s = 1.05 + 0.4 * p.armS;
  f.places.splice(i < 0 ? f.places.length : i, 0, place('held', k.held, 34 * p.armS, p.footY + 14, -0.5 + w * 0.08, s)); return f;
} });
