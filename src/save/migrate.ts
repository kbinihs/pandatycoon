// migrate.ts — 예전 저장을 지금 형식으로. 저장이 조금 깨져 있어도 살릴 수 있는 것은 살린다.
import { newGame, SCHEMA, type GameState } from '../game/state';

type Raw = Record<string, unknown>;
/** 버전 n → n+1 로 바꾸는 함수를 n 자리에 둔다 */
export const STEPS: Record<number, (s: Raw) => Raw> = {};

const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
export function migrate(raw: unknown, steps = STEPS, target = SCHEMA): GameState | null {
  if (!isObj(raw) || typeof raw.schema !== 'number') return null;
  if (raw.schema > target) throw new Error('더 새로운 판에서 저장한 파일이에요');
  let s: Raw = structuredClone(raw);
  while ((s.schema as number) < target) { const v = s.schema as number, f = steps[v]; if (f) s = f(s); s.schema = v + 1; }
  const base = newGame(), out = { ...base } as unknown as Raw;
  for (const k of Object.keys(base) as (keyof GameState)[]) if (k in s && typeof s[k] === typeof base[k] && Array.isArray(s[k]) === Array.isArray(base[k])) out[k] = s[k];
  // 새 판에서 식구가 늘었거나 칸이 더 생겼으면 채운다
  const saved = (out.pandas as Raw[]).filter(isObj);
  out.pandas = base.pandas.map((p) => { const q = saved.find((o) => o.id === p.id); return q ? { ...p, ...q, dna: { ...p.dna, ...(isObj(q.dna) ? q.dna : {}) }, temper: { ...p.temper, ...(isObj(q.temper) ? q.temper : {}) } } : p; });
  return out as unknown as GameState;
}
