// expressions.ts — 표정 데이터. 새 표정은 여기에 한 줄 더하면 된다.
//  open 눈뜸, smile 눈웃음, lid 윗눈꺼풀 기울기(-처짐 +삐침), pupil 눈 크기, mouth 입꼬리, gape 입벌림, puff 볼, ear 귀, tilt 고개, lx/ly 시선
export interface Expr {
  open: number; smile: number; lid: number; pupil: number; mouth: number; gape: number; puff: number; ear: number;
  tilt: number; lx: number; ly: number; blush: number; yaw: number; pitch: number;
}
const def = <T extends Record<string, Expr>>(e: T) => e;
export const EXPR = def({
  calm:    { open: 1, smile: 0, lid: 0, pupil: 1, mouth: 0.55, gape: 0, puff: 0, ear: 0, tilt: 0, lx: 0, ly: 0, blush: 0.75, yaw: 0, pitch: 0 },
  happy:   { open: 1, smile: 1, lid: 0, pupil: 1, mouth: 1, gape: 0.85, puff: 0.35, ear: 0.25, tilt: -5, lx: 0, ly: 0, blush: 1.5, yaw: 0, pitch: -0.25 },
  sleepy:  { open: 0.3, smile: 0, lid: -0.5, pupil: 1.06, mouth: 0, gape: 0.75, puff: 0.2, ear: -1.1, tilt: 6, lx: 0, ly: 0.4, blush: 1.1, yaw: 0, pitch: 0.95 },
  curious: { open: 1.12, smile: 0, lid: 0, pupil: 1.16, mouth: 0.3, gape: 0.3, puff: 0, ear: 0.6, tilt: 13, lx: 0.45, ly: -0.35, blush: 0.7, yaw: 0.35, pitch: -0.3 },
  sulky:   { open: 0.93, smile: 0, lid: 0.34, pupil: 1.1, mouth: -0.75, gape: 0, puff: 1.5, ear: -0.8, tilt: -7, lx: -0.9, ly: 0.35, blush: 1.7, yaw: -0.75, pitch: 0.35 },
  surprised: { open: 1.15, smile: 0, lid: 0, pupil: 1.24, mouth: 0, gape: 0.5, puff: 0, ear: 1.1, tilt: 0, lx: 0, ly: 0, blush: 0.8, yaw: 0, pitch: -0.35 },
  composed: { open: 0.92, smile: 0, lid: -0.12, pupil: 1.02, mouth: 0.35, gape: 0, puff: 0, ear: -0.15, tilt: 3, lx: 0, ly: 0, blush: 0.8, yaw: 0, pitch: 0.12 },
  shy:     { open: 0.95, smile: 0, lid: -0.15, pupil: 1.12, mouth: 1, gape: 0, puff: 0.35, ear: 0.2, tilt: 7, lx: 0, ly: 0.1, blush: 2, yaw: 0.1, pitch: 0.3 },
  cheery:  { open: 1.04, smile: 0, lid: 0, pupil: 1.1, mouth: 1, gape: 0.62, puff: 0.3, ear: 0.4, tilt: -4, lx: 0, ly: 0, blush: 1.2, yaw: 0, pitch: -0.15 },
  tender:  { open: 0, smile: 0, lid: 0, pupil: 1.05, mouth: 0.95, gape: 0, puff: 0.2, ear: 0, tilt: 8, lx: 0, ly: 0.7, blush: 1.5, yaw: -0.1, pitch: 0.95 },
  asleep:  { open: 0, smile: 0, lid: 0, pupil: 1, mouth: 0.35, gape: 0, puff: 0.2, ear: -0.3, tilt: 0, lx: 0, ly: 0, blush: 0.9, yaw: 0, pitch: 0.2 },
  // 쓰다듬을 때: 눈을 지그시 감고 귀가 눕는다
  soothed: { open: 0, smile: 0, lid: 0, pupil: 1, mouth: 0.9, gape: 0, puff: 0.45, ear: -0.9, tilt: 0, lx: 0, ly: 0, blush: 1.7, yaw: 0, pitch: 0.1 },
  // 제일 좋아하는 곳: 황홀
  bliss:   { open: 1, smile: 1, lid: 0, pupil: 1, mouth: 1, gape: 0.5, puff: 0.7, ear: -0.7, tilt: 0, lx: 0, ly: 0, blush: 2.1, yaw: 0, pitch: -0.1 },
  // 멍: 눈은 떴는데 생각이 없다
  blank:   { open: 0.98, smile: 0, lid: -0.1, pupil: 1.14, mouth: 0.05, gape: 0.24, puff: 0, ear: -0.2, tilt: 0, lx: 0, ly: -0.25, blush: 0.9, yaw: 0, pitch: -0.1 },
  // 재채기: 코가 간질간질 → 숨이 차오름 → 에취
  sniff:   { open: 0.9, smile: 0, lid: 0.1, pupil: 1.05, mouth: -0.3, gape: 0, puff: 0.5, ear: 0.3, tilt: 5, lx: 0, ly: 0.8, blush: 0.9, yaw: 0, pitch: -0.1 },
  presneeze: { open: 0.24, smile: 0, lid: -0.3, pupil: 1, mouth: 0, gape: 0.95, puff: 0.2, ear: -0.9, tilt: 0, lx: 0, ly: -0.5, blush: 1.1, yaw: 0, pitch: -0.5 },
  sneeze:  { open: 0, smile: 1, lid: 0, pupil: 1, mouth: 0, gape: 1.1, puff: 0.8, ear: -1.2, tilt: 0, lx: 0, ly: 0, blush: 1.4, yaw: 0, pitch: 0.7 },
  dizzy:   { open: 0.72, smile: 0, lid: -0.4, pupil: 1.05, mouth: 0.6, gape: 0.5, puff: 0.2, ear: -0.4, tilt: 0, lx: 0, ly: 0, blush: 1.3, yaw: 0, pitch: 0 },
  yawn:    { open: 0, smile: 0, lid: 0, pupil: 1, mouth: 0, gape: 1.35, puff: 0.1, ear: -1, tilt: 4, lx: 0, ly: 0, blush: 1, yaw: 0, pitch: -0.5 },
});
export type ExprName = keyof typeof EXPR;
export const EXPR_KEYS = Object.keys(EXPR.calm) as (keyof Expr)[];
