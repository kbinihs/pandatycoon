// eating.ts — 먹이마다 다른 먹는 소리. 한 입(bite) · 씹기(chew) · 삼키기(swallow). 숫자만 있는 자료이고, 소리는 crush.ts 가 만든다.
// 높이의 근거: 당근·사과처럼 단단하고 물기 있는 것을 씹는 소리는 1.25~2kHz에, 바삭한 과자는 5kHz 위에 힘이 몰린다(Dacremont). 대나무는 앞쪽에 맞춘다.
import { CHEW, jawTurn } from '../../panda/poses/eat-morsel';
import type { Bite, Mode } from './crush';

export type Part = 'bite' | 'chew' | 'swallow';
export const BAMBOO = [{ id: 1, label: '대나무 1', note: '단단하고 낮게' }, { id: 2, label: '대나무 2', note: '아삭하고 밝게' }, { id: 3, label: '대나무 3', note: '부드럽고 조용하게' }] as const;
export type BambooId = (typeof BAMBOO)[number]['id'];
export const BAMBOO_FIRST: BambooId = 1;
interface Sounds { bite: Bite; chew: Bite; swallow: Bite; /** 판다 목소리 높이를 따르는 정도. 먹이 소리는 조금, 목에서 나는 소리는 많이 */ voice: number }

const GULP: Bite = { d: 0.26, g: 0.3, soft: 2600, a: 0.006, slip: [{ t: 0.005, d: 0.08, g: 0.7, f: 420, to: 290, breath: 0.12 }, { t: 0.1, d: 0.13, g: 1, f: 330, to: 640, breath: 0.12 }] };
/** 속 빈 줄기의 울림 */
const tube = (k: number, long: number): Mode[] => [[560 * k, 0.024 * long, 1], [910 * k, 0.017 * long, 0.8], [1480 * k, 0.01 * long, 0.55], [2500 * k, 0.004, 0.4]];
const fiber = (k: number): Mode[] => [[780 * k, 0.005, 0.7], [1500 * k, 0.0034, 1], [2450 * k, 0.0022, 0.7]];

export const SOUNDS: Record<string, Sounds> = {
  // 빠각: 작은 금이 먼저 가고 곧바로 크게 쪼개진 다음, 잔가시가 잦아든다
  bamboo1: { voice: 0.4, swallow: GULP,
    bite: { d: 0.36, g: 0.5, soft: 4600, a: 0.003, snap: [{ t: 0.004, g: 0.7, modes: tube(1.12, 0.6) }, { t: 0.042, g: 1.7, modes: tube(1, 1) }], grit: [{ t: 0, d: 0.09, n: 40, g: 1.6, peak: 0.45, modes: fiber(1) }, { t: 0.045, d: 0.25, n: 95, g: 2.2, peak: 0.12, modes: fiber(1.05), hiss: [2300, 0.1] }] },
    chew: { d: 0.25, g: 0.36, soft: 4300, a: 0.012, grit: [{ t: 0, d: 0.1, n: 45, g: 0.9, peak: 0.5, modes: fiber(0.85), hiss: [1500, 0.1] }, { t: 0.035, d: 0.17, n: 85, g: 2, peak: 0.24, even: 1.8, modes: [[720, 0.009, 0.6], [1200, 0.005, 0.9], [1850, 0.003, 1], [2800, 0.0018, 0.6]], hiss: [2000, 0.1] }] } },
  bamboo2: { voice: 0.4, swallow: GULP,
    bite: { d: 0.32, g: 0.46, soft: 6200, a: 0.002, snap: [{ t: 0.003, g: 0.6, modes: tube(1.5, 0.4) }, { t: 0.03, g: 0.9, modes: tube(1.42, 0.55) }], grit: [{ t: 0, d: 0.08, n: 60, g: 2, peak: 0.4, modes: fiber(1.45) }, { t: 0.03, d: 0.24, n: 150, g: 2.8, peak: 0.16, modes: fiber(1.5), hiss: [3300, 0.16] }] },
    chew: { d: 0.23, g: 0.33, soft: 5600, a: 0.009, grit: [{ t: 0, d: 0.08, n: 50, g: 0.9, peak: 0.5, modes: fiber(1.15), hiss: [2400, 0.14] }, { t: 0.028, d: 0.16, n: 130, g: 2, peak: 0.25, modes: fiber(1.45), hiss: [3100, 0.16] }] } },
  bamboo3: { voice: 0.4, swallow: { ...GULP, g: 0.22 },
    bite: { d: 0.34, g: 0.32, soft: 2600, a: 0.008, snap: [{ t: 0.03, g: 0.45, modes: tube(0.92, 0.8) }], grit: [{ t: 0, d: 0.12, n: 80, g: 1.6, peak: 0.5, modes: fiber(0.8), hiss: [1200, 0.16] }, { t: 0.05, d: 0.25, n: 150, g: 2, peak: 0.2, even: 3, modes: fiber(0.8), hiss: [1500, 0.2] }] },
    chew: { d: 0.27, g: 0.25, soft: 2300, a: 0.02, grit: [{ t: 0, d: 0.24, n: 190, g: 2, peak: 0.33, even: 3.2, modes: fiber(0.72), hiss: [1100, 0.24] }] } },
  // 죽순: 여리고 물기 있게 사각
  shoot: { voice: 0.4, swallow: GULP,
    bite: { d: 0.26, g: 0.38, soft: 4400, a: 0.004, snap: [{ t: 0.012, g: 0.5, modes: [[760, 0.009, 1], [1300, 0.006, 0.8]] }], grit: [{ t: 0, d: 0.22, n: 150, g: 2, peak: 0.2, even: 3, modes: [[1100, 0.004, 0.8], [1900, 0.0026, 1], [2900, 0.0016, 0.5]], hiss: [2300, 0.24] }] },
    chew: { d: 0.22, g: 0.3, soft: 3400, a: 0.014, grit: [{ t: 0, d: 0.2, n: 130, g: 2, peak: 0.3, even: 3, modes: [[850, 0.004, 0.8], [1500, 0.003, 1], [2300, 0.0018, 0.5]], hiss: [1700, 0.3] }] } },
  // 당근: 짧고 단단하게 오독
  carrot: { voice: 0.4, swallow: GULP,
    bite: { d: 0.22, g: 0.5, soft: 4600, a: 0.002, snap: [{ t: 0.003, g: 1, modes: [[880, 0.011, 1], [1650, 0.007, 1], [2700, 0.003, 0.4]] }, { t: 0.055, g: 0.7, modes: [[1020, 0.009, 1], [1900, 0.005, 0.8]] }], grit: [{ t: 0, d: 0.16, n: 60, g: 1.8, peak: 0.2, even: 1.8, modes: [[1250, 0.004, 0.9], [1950, 0.003, 1], [3000, 0.0016, 0.4]] }] },
    chew: { d: 0.17, g: 0.38, soft: 4000, a: 0.009, grit: [{ t: 0, d: 0.14, n: 48, g: 2, peak: 0.26, even: 1.6, modes: [[950, 0.0065, 0.9], [1650, 0.0045, 1], [2500, 0.002, 0.4]], hiss: [1800, 0.06] }] } },
  // 사과: 물기 많게 아삭
  apple: { voice: 0.4, swallow: GULP,
    bite: { d: 0.34, g: 0.44, soft: 6000, a: 0.003, snap: [{ t: 0.006, g: 0.45, modes: [[720, 0.009, 1], [1500, 0.005, 1]] }], grit: [{ t: 0, d: 0.3, n: 210, g: 2.4, peak: 0.16, modes: [[1500, 0.0036, 0.9], [2500, 0.0024, 1], [3900, 0.0014, 0.6]], hiss: [3400, 0.34] }] },
    chew: { d: 0.26, g: 0.32, soft: 4600, a: 0.012, grit: [{ t: 0, d: 0.17, n: 120, g: 2, peak: 0.28, modes: [[1200, 0.0036, 0.9], [2000, 0.0026, 1], [3100, 0.0015, 0.5]], hiss: [2600, 0.34] }, { t: 0.14, d: 0.1, n: 25, g: 0.5, peak: 0.4, even: 3, modes: [[900, 0.005, 1]], hiss: [1500, 0.7] }] } },
  // 판다빵: 폭신해서 거의 소리가 없고, 냠
  bread: { voice: 0.8, swallow: { ...GULP, g: 0.24 },
    bite: { d: 0.36, g: 0.26, soft: 2400, a: 0.02, yum: [{ t: 0.03, d: 0.3, g: 1, f: 285 }], grit: [{ t: 0, d: 0.14, n: 60, g: 0.5, peak: 0.4, even: 4, modes: [[520, 0.006, 1]], hiss: [700, 0.2] }] },
    chew: { d: 0.2, g: 0.11, soft: 1500, a: 0.03, grit: [{ t: 0, d: 0.19, n: 90, g: 2, peak: 0.35, even: 4, modes: [[480, 0.007, 1], [850, 0.004, 0.5]], hiss: [800, 0.35] }] } },
  // 우유: 젖병을 쪽쪽 빨고 꿀꺽. bite는 처음 무는 쪽
  milk: { voice: 0.7, swallow: { ...GULP, g: 0.34 },
    bite: { d: 0.2, g: 0.2, soft: 3000, a: 0.015, slip: [{ t: 0, d: 0.18, g: 0.5, f: 520, to: 980, breath: 1.5 }] },
    chew: { d: 0.2, g: 0.18, soft: 2800, a: 0.03, slip: [{ t: 0, d: 0.17, g: 0.35, f: 430, to: 820, breath: 1.8 }] } },
};
/** 예전 이름으로 불러도 알맞은 소리가 난다 */
const ALIAS: Record<string, string> = { crunch: 'bite-bamboo', munch: 'chew-bamboo', gulp: 'swallow-milk' };
export interface EatSound { food: string; part: Part; /** 조금씩 갉는 소리는 씹는 소리를 작고 짧게 */ small: boolean; key: string; spec: Bite; voice: number }
/** 'chew-apple' 같은 이름을 푼다. 먹는 소리가 아니면 null */
export function eatSound(name: string, bamboo: number = BAMBOO_FIRST): EatSound | null {
  const m = /^(bite|chew|nibble|swallow)-(\w+)$/.exec(Object.hasOwn(ALIAS, name) ? ALIAS[name] : name); if (!m) return null; const food = m[2] === 'bamboo' ? 'bamboo' + (BAMBOO.some((b) => b.id === bamboo) ? bamboo : BAMBOO_FIRST) : m[2]; if (!Object.hasOwn(SOUNDS, food)) return null;
  const small = m[1] === 'nibble', part = (small ? 'chew' : m[1]) as Part; return { food, part, small, key: part + '-' + food, spec: SOUNDS[food][part], voice: part === 'swallow' ? 1 : SOUNDS[food].voice };
}
/** 한 장면의 소리와 때(초): 한 입, 판다가 앉아서 씹는 박자 그대로 네 번, 꿀꺽 */
export function mealTimes(food: string): [name: string, at: number][] {
  const list: [string, number][] = [['bite-' + food, 0]]; let t = 0.42, turn = Math.floor(jawTurn(t, CHEW['eat-one']) + 0.25); while (list.length < 5) { t += 0.005; const n = Math.floor(jawTurn(t, CHEW['eat-one']) + 0.25); if (n > turn) list.push(['chew-' + food, t]); turn = n; }
  list.push(['swallow-' + food, t + 0.55]); return list;
}
