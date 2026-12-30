// life.ts — 쌍둥이 자리의 순환: 다 자란 쌍둥이가 떠나고, 파니와 판돌을 닮은 새 쌍둥이가 들어온다. 같은 무리는 언제 셈해도 같다.
import { inherit, GENES, type DNA, type GeneKey } from '../panda/dna';
import { rng } from '../panda/paint';
import type { Zone } from '../panda/panda';
import type { GameState, PandaRecord } from './state';
import { LIFE, TWINS, type FoodId, type PandaId, type Taste, type Temper, type ToyId, type TwinId } from './tuning';

/** 멀리서도 눈에 띄는 유전자와, 그것이 끝에서 끝까지 다를 때의 무게 */
const SEEN: Partial<Record<GeneKey, number>> = { patchSize: 1, patchTilt: 0.8, patchShape: 0.8, earSize: 1, tint: 1, tuft: 1, faceWide: 0.7, chub: 0.5, ink: 0.4 };
/** 두 판다의 생김새가 얼마나 다른지 */
export const unlike = (a: DNA, b: DNA) => (Object.keys(SEEN) as GeneKey[]).reduce((n, k) => n + (Math.abs(a[k] - b[k]) / (GENES[k][1] - GENES[k][0])) * SEEN[k]!, 0);
/** 성격에서 나온 한마디 */
const ABOUT: Record<TwinId, [ok: (t: Temper) => boolean, text: string][]> = {
  gom: [[(t) => t.bold < 0.2, '생각이 많은 신중이'], [(t) => t.bold < 0.3, '살금살금 다가오는 조심쟁이'], [(t) => t.social > 0.75, '곁에 꼭 붙어 있는 다정이'], [(t) => t.hungry > 0.75, '먹을 때 제일 행복한 먹보'], [(t) => t.active < 0.32, '천천히 움직이는 느긋이'], [() => true, '가만히 웃는 순둥이']],
  hu: [[(t) => t.bold > 0.9, '먼저 뛰어드는 행동대장'], [(t) => t.active > 0.88, '잠시도 가만있지 않는 개구쟁이'], [(t) => t.social > 0.85, '누구하고나 친해지는 친구쟁이'], [(t) => t.hungry > 0.85, '뭐든 잘 먹는 먹보'], [() => true, '노는 게 제일 좋은 씩씩이']],
};
export type Newborn = Pick<PandaRecord, 'dna' | 'temper'> & Required<Pick<PandaRecord, 'petSpot' | 'taste' | 'about' | 'toys'>>;
/** gen번째 무리(1부터)의 두 아기. 생김새·성격·좋아하는 것이 서로 다르다 */
export function makeTwins(mom: DNA, dad: DNA, gen: number): Record<TwinId, Newborn> {
  const r = rng(gen * 97 + 11), mix = <T,>(l: readonly T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const born = (id: TwinId, n: number) => inherit(mom, dad, gen * 100 + n, { id, sex: r() < 0.5 ? 'f' : 'm' }), gom = born('gom', 0); let hu = born('hu', 1);
  for (let n = 2; n <= LIFE.tries && unlike(gom, hu) < LIFE.differ; n++) { const o = born('hu', n); if (unlike(gom, o) > unlike(gom, hu)) hu = o; }
  const spots = mix<Zone>(['head', 'cheek', 'belly', 'back']), foods = mix<FoodId>(['shoot', 'carrot', 'apple', 'bread']), first = mix<ToyId>(['ball', 'bubble']), later = mix<ToyId>(['hammock', 'slide', 'swing', 'pond', 'flowers']);
  const make = (id: TwinId, i: 0 | 1, dna: DNA): Newborn => {
    const temper = {} as Temper; for (const k of ['bold', 'active', 'social', 'hungry'] as const) { const [a, b] = LIFE.temper[id][k]; temper[k] = Math.round((a + r() * (b - a)) * 100) / 100; }
    const taste: Record<FoodId, Taste> = { bamboo: 1, shoot: 1, carrot: 1, apple: 1, bread: 1, milk: 2 }; taste[foods[i]] = 2; if (r() < 0.6) taste[foods[2 + i]] = 0; // 우유와 또 하나는 아주 좋아하고, 시큰둥한 것은 많아야 하나
    const said = ABOUT[id].filter(([ok]) => ok(temper)).map(([, t]) => t), about = said[(r() * Math.max(1, said.length - 1)) | 0]; return { dna, temper, petSpot: spots[i], taste, about, toys: [first[i], later[i]] };
  };
  return { gom: make('gom', 0, gom), hu: make('hu', 1, hu) };
}
/** 아이가 이름을 비워 두었을 때의 이름 둘. 마을과 옆 마을에 있는 이름은 피한다. 다 썼으면 오래전 이름부터 다시 쓴다 */
export function spareNames(gen: number, taken: readonly string[]): [string, string] {
  const all = LIFE.names, turn = (gen - 1) % all.length, list = [...all.slice(turn), ...all.slice(0, turn)].flat(), free = list.filter((n) => !taken.includes(n)), old = [...list].sort((a, b) => taken.lastIndexOf(a) - taken.lastIndexOf(b)).filter((n) => !free.includes(n)), [a, b] = [...free, ...old]; return [a, b];
}
/** 다 자란 쌍둥이가 옆 마을로 떠나고, 곧 태어날 아기들의 기록이 그 자리에 들어온다. 바뀐 자리를 돌려준다 */
export function moveOut(s: GameState, day: number): PandaId[] {
  const gen = s.alumni.filter((a) => a.id === TWINS[0]).length + 1, of = (id: PandaId) => s.pandas.find((p) => p.id === id)!, twins = makeTwins(of('mom').dna, of('dad').dna, gen), away = TWINS.map(of);
  const names = spareNames(gen, [...s.alumni.map((a) => a.name), ...s.pandas.map((p) => p.name)]); s.alumni.push(...away.map((p) => ({ ...p, left: day })));
  s.pandas = s.pandas.map((p) => { const i = TWINS.indexOf(p.id as TwinId); return i < 0 ? p : { id: p.id, name: names[i], role: p.role, growth: p.growth, bornDay: day + LIFE.next - LIFE.move, found: [], unnamed: true, ...twins[TWINS[i]] }; }); return [...TWINS];
}
