// reactions.ts — 톡 눌렀을 때의 반응들. 귀와 눈은 누르는 즉시, 몸은 0.4~0.8초 뒤에 움직인다.
// 새 반응은 defineReaction 으로 더한다. u = 몸이 움직이기 시작한 뒤 흐른 시간(초).
import { smooth } from './paint';
import type { ExprName } from './expressions';
import type { Panda } from './panda';

const { sin, PI, abs, floor } = Math;
/** 몸 전체에 주는 움직임. y 위로, sq 눌림, roll 옆으로 구르기, lean 기울기, rock 누워서 흔들기, arm 만세 0~1, spin 데굴데굴 한 바퀴(라디안) */
export interface BodyMove { y: number; sq: number; roll: number; lean: number; rock: number; arm: number; spin: number; x: number }
export interface Act {
  name: string; t: number;
  /** 몸이 움직이기까지의 뜸 */ d: number;
  /** 매번 새로 뽑는 값: 방향, 세기, 횟수, 변주(0~2, 연달아 같지 않다), 빠르기 */
  dir: number; amp: number; n: number; v: number; f: number;
  /** 표정을 단계별로 한 번씩만 바꾸기 */
  stage: number; expr?: ExprName;
}
export interface Reaction { quick?: boolean; /** 몸을 움직이고, 끝나는 시각을 돌려준다 */ run(u: number, a: Act, B: BodyMove, panda: Panda): number }
const registry = new Map<string, Reaction>();
export const defineReaction = (name: string, r: Reaction) => { registry.set(name, r); };
export const getReaction = (name: string) => registry.get(name);

export const bump = (x: number, w: number) => (x > 0 && x < w ? sin((x / w) * PI) : 0);
const on = (a: Act, stage: number, e: ExprName) => { if (a.stage < stage) { a.stage = stage; a.expr = e; } };

// 파니: 깜짝! → 휴, 미소
defineReaction('startle', { run(u, a, B) {
  on(a, 0, 'surprised'); B.y = bump(u, 0.26) * 17 * a.amp + (a.v === 1 ? bump(u - 0.3, 0.2) * 7 : 0); B.sq = bump(u - 0.26, 0.2) * 0.05 - bump(u, 0.2) * 0.03; B.lean = a.dir * 0.05 * bump(u, 0.8) * a.amp;
  B.arm = a.v === 2 ? 0.5 * bump(u, 1.2) : bump(u, 0.7) * 0.55; if (u > 0.85) on(a, 1, a.v === 0 ? 'happy' : a.v === 1 ? 'shy' : 'cheery'); return 2.9;
} });
// 판돌: 느긋하게 발라당. 이미 누워 있으면 뒹굴뒹굴
defineReaction('flop', { run(u, a, B, panda) {
  on(a, 0, 'cheery'); const end = 2.7 + a.amp * 0.8 + (a.v === 1 ? 1 : 0);
  if (u < end - 0.9 && !panda.lying) panda.visit('roll', 0.75 / a.f);
  if (u > end - 0.7) panda.visit(null, 0.8);
  B.rock = sin(u * 3.1 * a.f) * 0.24 * a.amp * a.dir * smooth(0.5, 1.1, u) * (1 - smooth(end - 1.1, end - 0.6, u));
  if (u > 0.55) on(a, 1, 'happy'); return end;
} });
// 판디: 반가워 폴짝폴짝
defineReaction('hop', { run(u, a, B) {
  on(a, 0, a.v === 1 ? 'cheery' : 'happy'); const T = 0.38 * a.f, i = floor(u / T), x = (u - i * T) / T, dur = (a.n + 1) * T;
  if (i <= a.n) { const h = (1 - i * 0.12) * a.amp; B.y = sin(x * PI) * 34 * h; B.sq = (x < 0.12 ? 0.12 : x > 0.9 ? 0.1 : -0.05) * h; B.lean = (a.v === 0 ? (i % 2 ? 1 : -1) * 0.07 : a.v === 2 ? a.dir * 0.05 : 0) * sin(x * PI); }
  B.arm = u < dur ? 1 : 0; return dur + 1.1;
} });
// 누누: 눈이 동그래졌다가 살짝 웃음
defineReaction('wonder', { run(u, a, B, panda) {
  on(a, 0, 'surprised'); const k = smooth(0, 0.15, u) * (1 - smooth(0.9, 1.5, u)); B.lean = -a.dir * 0.035 * k; B.sq = -0.02 * k; panda.S.tilt.t = a.dir * (a.v === 0 ? 11 : 5) * a.amp;
  if (u > 0.95 + 0.25 * a.amp) on(a, 1, a.v === 2 ? 'cheery' : 'shy'); if (a.v === 1) B.arm = 0.16 * smooth(1.2, 1.6, u) * (1 - smooth(2.4, 2.8, u)); return 3.2;
} });
// 누룽지: 바로 신나서 흔들흔들
defineReaction('wiggle', { quick: true, run(u, a, B) {
  on(a, 0, 'happy'); const k = smooth(0, 0.12, u) * (1 - smooth(1.4, 1.9, u)), w = u * 2 * PI * 2.7 * a.f; B.lean = sin(w) * 0.13 * a.amp * k; B.y = abs(sin(w)) * (a.v === 1 ? 16 : 6) * k; B.sq = a.v === 2 ? sin(u * 30) * 0.03 * k : 0; B.arm = k * (a.v === 0 ? 1 : 0.75); return 2.1;
} });
// ----- 누구나 가끔 하는 반응 -----
const gesture = (name: string, pose: string, e: ExprName, sec: number) => defineReaction(name, { run(u, a, _B, panda) { on(a, 0, e); if (u < sec) panda.visit(pose, 0.32); else panda.visit(null, 0.4); return sec + 0.5; } });
gesture('wave', 'wave', 'cheery', 1.5);
gesture('giggle', 'giggle', 'happy', 1.5);
gesture('cheer', 'cheer', 'happy', 1.3);
gesture('scratch', 'scratch', 'shy', 1.5);
defineReaction('nod', { run(u, a, B, panda) { on(a, 0, 'cheery'); panda.S.pitch.t = 0.55 * Math.max(0, sin(u * 9 * a.f)) * (u < 1.1 ? 1 : 0); B.sq = 0.02 * bump(u, 0.35); return 1.6; } });
// 자는 중: 귀만 쫑긋, 잠꼬대
defineReaction('mumble', { run(u, a, B, panda) { panda.S.tilt.t = a.dir * 4 * bump(u, 1.4); B.sq = -0.035 * bump(u, 1.1); return 1.6; } });
// 갓난아기: 꼬물꼬물 뺙
defineReaction('squeak', { quick: true, run(u, _a, B, panda) { panda.squeak = bump(u, 0.9); B.sq = sin(u * 22) * 0.03 * bump(u, 0.9); return 1; } });
// 데굴데굴 한 바퀴. 움직인 거리만큼 B.x 로 함께 이동한다
defineReaction('tumble', { quick: true, run(u, a, B, panda) {
  on(a, 0, 'happy'); const T = 0.95 / a.f, k = smooth(0.18, 0.18 + T, u); if (u < 0.2 + T) panda.visit('ball', 0.26); else panda.visit(null, 0.34);
  B.spin = panda.dir * k * PI * 2 * (u < 0.3 + T ? 1 : 0); B.y = bump(u - 0.18, T) * 12; B.sq = bump(u - 0.16 - T, 0.26) * 0.1; return T + 0.7;
} });
