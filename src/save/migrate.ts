// migrate.ts — 예전 저장을 지금 형식으로. 저장이 조금 깨져 있어도 살릴 수 있는 것은 살린다.
import { newGame, SCHEMA, type GameState } from '../game/state';
import { LIFE, TWINS, type TwinId } from '../game/tuning';

type Raw = Record<string, unknown>;
/** 버전 n → n+1 로 바꾸는 함수를 n 자리에 둔다 */
export const STEPS: Record<number, (s: Raw) => Raw> = {
  /** 2판: 다 자란 쌍둥이가 옆 마을로 이사한다. 이사할 날이 이미 지난 마을에서는 다음 날 떠나게 태어난 날을 맞춘다(사는 모습은 그대로 어른이다) */
  1: (s) => ({ ...s, alumni: [], ...(typeof s.day === 'number' && s.day >= LIFE.first + LIFE.move && Array.isArray(s.pandas) ? { pandas: s.pandas.map((p) => (isObj(p) && isTwin(p) ? { ...p, bornDay: (s.day as number) + 1 - LIFE.move } : p)) } : {}) }),
};

const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v), isTwin = (p: Raw) => TWINS.includes(p.id as TwinId);
export function migrate(raw: unknown, steps = STEPS, target = SCHEMA): GameState | null {
  if (!isObj(raw) || typeof raw.schema !== 'number') return null;
  if (raw.schema > target) throw new Error('더 새로운 판에서 저장한 파일이에요');
  let s: Raw = structuredClone(raw);
  while ((s.schema as number) < target) { const v = s.schema as number, f = steps[v]; if (f) s = f(s); s.schema = v + 1; }
  const base = newGame(), out = { ...base } as unknown as Raw;
  for (const k of Object.keys(base) as (keyof GameState)[]) if (k in s && typeof s[k] === typeof base[k] && Array.isArray(s[k]) === Array.isArray(base[k])) out[k] = s[k];
  // 새 판에서 식구가 늘었거나 칸이 더 생겼으면 채운다
  const saved = (out.pandas as Raw[]).filter(isObj);
  const whole = (p: GameState['pandas'][number], q: Raw) => ({ ...p, ...q, dna: { ...p.dna, ...(isObj(q.dna) ? q.dna : {}) }, temper: { ...p.temper, ...(isObj(q.temper) ? q.temper : {}) } });
  out.pandas = base.pandas.map((p) => { const q = saved.find((o) => o.id === p.id); return q ? whole(p, q) : p; });
  out.alumni = (out.alumni as Raw[]).filter((q) => isObj(q) && isTwin(q) && typeof q.left === 'number').map((q) => whole(base.pandas.find((p) => p.id === q.id)!, q));
  return out as unknown as GameState;
}
