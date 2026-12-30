// 앉은 채로 하는 몸짓들. 포즈 하나가 숫자 몇 개다.
import { defineSitPose, holdArm, raised, restArm } from '../pose';

const { sin, abs } = Math;
/** 손 흔들기 */
defineSitPose({ id: 'wave', sit: ({ t, p }) => ({ armR: raised(p, 2.05, 2.55 + sin(t * 11) * 0.42), hrot: 0.07 + sin(t * 5.5) * 0.02, hx: 5, lean: -0.02 }) });
/** 만세 */
defineSitPose({ id: 'cheer', sit: ({ t, p }) => ({ armL: raised(p, 2.3 + sin(t * 9) * 0.1, 2.75 + sin(t * 9 + 0.6) * 0.2), armR: raised(p, 2.3 - sin(t * 9) * 0.1, 2.75 - sin(t * 9 + 0.6) * 0.2), hy: abs(sin(t * 4.5)) * -5, feet: 0.12 + abs(sin(t * 9)) * 0.1 }) });
/** 볼 긁적긁적 */
defineSitPose({ id: 'scratch', sit: ({ t }) => ({ armL: holdArm(18 + sin(t * 17) * 2.5, -8 + sin(t * 17) * 5, -0.12), hrot: -0.12, hx: -6, hy: 3 }) });
/** 배 통통 두드리기 */
defineSitPose({ id: 'pat', sit: ({ t, p }) => ({ armL: restArm(0.28 - abs(sin(t * 7)) * 0.3, -4 * p.armS), armR: restArm(0.28 - abs(sin(t * 7 + 1.5)) * 0.3, -4 * p.armS), hy: -2, pitch: 0.25, lean: sin(t * 7) * 0.008 }) });
/** 두 손으로 입 가리고 쿡쿡 */
defineSitPose({ id: 'giggle', sit: ({ t }) => ({ armL: holdArm(-27, 6 + sin(t * 16) * 2), armR: holdArm(-27, 6 + sin(t * 16) * 2), hy: 4 + sin(t * 16) * 1.6, pitch: 0.2 }) });
/** 기지개: 두 팔을 쭉 */
defineSitPose({ id: 'stretch', expr: 'yawn', sit: ({ t, p }) => ({ armL: raised(p, 2.0 + sin(t * 3) * 0.06, 2.35), armR: raised(p, 2.45 + sin(t * 3 + 1) * 0.06, 2.95), hy: -4, hrot: -0.05, pitch: -0.3 }) });
/** 손 내밀기: 잡고 싶은 것 쪽으로 두 손을 뻗는다 */
defineSitPose({ id: 'reach', sit: ({ t, p }) => ({ armL: raised(p, 1.5, 1.9 + sin(t * 6) * 0.12), armR: raised(p, 1.5, 1.9 - sin(t * 6) * 0.12), hy: -5, pitch: -0.35, feet: 0.1 }) });

/** 품에 안긴 아기: 앞발을 가슴에 모으고 발을 까딱인다. 화면을 가까이 당겼을 때 쓴다 */
defineSitPose({ id: 'held', sit: ({ t, p, breath }) => ({ armL: restArm(-0.42, -10 * p.armS, -breath() * 2), armR: restArm(-0.42, -10 * p.armS, -breath() * 2), feet: 0.3, footL: sin(t * 1.9) * 0.14, footR: sin(t * 1.9 + 1.2) * 0.14, lean: sin(t * 0.9) * 0.03, hrot: sin(t * 0.9 - 0.6) * 0.05 }) });
/** 큰 몸으로 꼭 안기: 두 팔을 앞으로 벌려 감싼다 */
defineSitPose({ id: 'hug', fits: (age) => age >= 1.5, sit: ({ t, breath }) => ({ armL: { up: 0.95, fore: 0.1 + sin(t * 0.8) * 0.04, long: 1.25, over: true }, armR: { up: 0.95, fore: 0.1 + sin(t * 0.8 + 0.4) * 0.04, long: 1.25, over: true }, hrot: 0.13 + sin(t * 0.8) * 0.025, hy: 10 - breath() * 3, hx: 8, pitch: 0.25, lean: 0.02 }) });
