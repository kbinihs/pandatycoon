import { defineSitPose } from '../pose';

/** 앉기. 모든 앉은 포즈의 기본 */
defineSitPose({ id: 'sit', early: true, sit: () => ({}) });
