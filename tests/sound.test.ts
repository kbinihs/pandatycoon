import { describe, expect, it } from 'vitest';
import { crush, RATE, seeded } from '../src/features/sound/crush';
import { BAMBOO, eatSound, mealTimes, SOUNDS } from '../src/features/sound/eating';
import { LABEL, PLAIN, pitchOf, recipeOf, RECIPES, softer } from '../src/features/sound/recipes';
import { FOODS } from '../src/game/tuning';

const NAMES = 'tap pop purr found hug pat sleep nope bounce bubble splash slide swing sweep brush heartbeat stamp coin place gift fanfare page yawn step'.split(' ');
describe('효과음', () => {
  it('부탁받는 이름마다 소리가 있고, 모르는 이름은 조용한 기본음', () => { for (const n of NAMES) expect(RECIPES[n], n).toBeTruthy(); expect(recipeOf('모름')).toBe(PLAIN); expect(recipeOf('constructor')).toBe(PLAIN); });
  it('짧고, 너무 크거나 날카롭지 않다', () => { for (const [n, r] of Object.entries(RECIPES)) { expect(r.length, n).toBeLessThan(1.8); for (const v of r.voices) { expect(v.g, n).toBeLessThanOrEqual(0.85); expect(Math.max(v.f, v.to ?? 0), n).toBeLessThan(4000); expect(v.d, n).toBeGreaterThan(0.03); } } });
  it('연달아 나면 음높이가 바뀌고 조금씩 작아진다', () => { for (let i = 0; i < 20; i++) expect(pitchOf('tap', i)).not.toBe(pitchOf('tap', i + 1)); expect(pitchOf('fanfare', 3)).toBe(1); expect(softer(0)).toBe(1); expect(softer(50)).toBe(0.55); });
  it('들어 보기 목록에 모두 이름이 있다', () => { for (const n of Object.keys(RECIPES)) expect(LABEL[n], n).toBeTruthy(); });
});

const every = Object.entries(SOUNDS).flatMap(([food, s]) => (['bite', 'chew', 'swallow'] as const).map((p) => [`${p}-${food}`, s[p]] as const));
const power = (d: Float32Array, from: number, to: number) => { let s = 0; for (let i = Math.round(from * RATE); i < Math.min(d.length, to * RATE); i++) s += d[i] ** 2; return Math.sqrt(s / ((to - from) * RATE)); };
describe('먹는 소리', () => {
  it('먹이마다 한 입·씹기·갉기·삼키기가 있고, 예전 이름도 통한다', () => {
    for (const f of FOODS) for (const p of ['bite', 'chew', 'nibble', 'swallow']) expect(eatSound(`${p}-${f.id}`), p + f.id).toBeTruthy();
    expect(eatSound('crunch')!.key).toBe('bite-bamboo1'); expect(eatSound('munch', 2)!.key).toBe('chew-bamboo2'); expect(eatSound('gulp')!.key).toBe('swallow-milk'); for (const n of ['tap', 'chew-모름', 'constructor', 'chew-constructor']) expect(eatSound(n)).toBeNull();
  });
  it('대나무 소리는 고른 것으로 나고, 이상한 값이면 처음 것', () => { for (const b of BAMBOO) expect(eatSound('chew-bamboo', b.id)!.food).toBe('bamboo' + b.id); expect(eatSound('chew-bamboo', 9)!.food).toBe('bamboo1'); });
  it('소리마다 끝이 0이고 정한 크기를 넘지 않는다', () => { for (const [n, q] of every) for (let s = 1; s < 5; s++) { const d = crush(q, seeded(s)); expect(d.every(Number.isFinite), n).toBe(true); expect(Math.abs(d[0]), n).toBeLessThan(0.02); expect(Math.abs(d[d.length - 1]), n).toBeLessThan(0.001); const top = d.reduce((a, v) => Math.max(a, Math.abs(v)), 0); expect(top, n).toBeLessThanOrEqual(q.g + 1e-6); expect(top, n).toBeGreaterThan(q.g * 0.8); } });
  it('같은 소리도 만들 때마다 다르고, 같은 씨앗이면 같다', () => { const q = SOUNDS.bamboo1.chew, a = crush(q, seeded(1)), b = crush(q, seeded(2)); expect(crush(q, seeded(1))).toEqual(a); let ab = 0, aa = 0, bb = 0; a.forEach((v, i) => { ab += v * b[i]; aa += v * v; bb += b[i] ** 2; }); expect(Math.abs(ab) / Math.sqrt(aa * bb)).toBeLessThan(0.4); });
  it('씹는 소리는 부드럽게 시작하고, 딱 소리처럼 짧게 끊기지 않는다', () => { for (const [n, q] of every) if (n.startsWith('chew-bamboo')) for (let s = 1; s < 9; s++) { const d = crush(q, seeded(s)), all = power(d, 0, q.d); expect(power(d, 0, 0.006), n).toBeLessThan(all * 0.6); expect(power(d, 0.04, 0.16), n).toBeGreaterThan(all * 0.8); } });
  it('한 끼는 한 입, 느긋하고 고르지 않은 씹기, 꿀꺽', () => { const l = mealTimes('bamboo'), at = l.filter(([n]) => n === 'chew-bamboo').map(([, t]) => t), gap = at.slice(1).map((t, i) => t - at[i]); expect(l[0]).toEqual(['bite-bamboo', 0]); expect(l.at(-1)![0]).toBe('swallow-bamboo'); expect(at).toHaveLength(4); for (const g of gap) { expect(g).toBeGreaterThan(0.33); expect(g).toBeLessThan(0.65); } expect(new Set(gap.map((g) => g.toFixed(2))).size).toBeGreaterThan(1); });
});
