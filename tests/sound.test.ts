import { describe, expect, it } from 'vitest';
import { PLAIN, pitchOf, recipeOf, RECIPES, softer } from '../src/features/sound/recipes';

const NAMES = 'tap pop purr found hug pat sleep crunch munch gulp nope bounce bubble splash slide swing sweep brush heartbeat stamp coin place gift fanfare page yawn step'.split(' ');
describe('효과음', () => {
  it('부탁받는 이름마다 소리가 있고, 모르는 이름은 조용한 기본음', () => { for (const n of NAMES) expect(RECIPES[n], n).toBeTruthy(); expect(recipeOf('모름')).toBe(PLAIN); expect(recipeOf('constructor')).toBe(PLAIN); });
  it('짧고, 너무 크거나 날카롭지 않다', () => { for (const [n, r] of Object.entries(RECIPES)) { expect(r.length, n).toBeLessThan(1.8); for (const v of r.voices) { expect(v.g, n).toBeLessThanOrEqual(0.85); expect(Math.max(v.f, v.to ?? 0), n).toBeLessThan(4000); expect(v.d, n).toBeGreaterThan(0.03); } } });
  it('연달아 나면 음높이가 바뀌고 조금씩 작아진다', () => { for (let i = 0; i < 20; i++) expect(pitchOf('tap', i)).not.toBe(pitchOf('tap', i + 1)); expect(pitchOf('fanfare', 3)).toBe(1); expect(softer(0)).toBe(1); expect(softer(50)).toBe(0.55); });
});
