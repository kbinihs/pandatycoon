// file.ts — 백업 파일의 모양과 검사. 순수 함수. 조금이라도 이상하면 받지 않는다.
import { newGame, type GameState } from '../../game/state';
import { traitsOf } from '../../game/family';
import { migrate } from '../../save/migrate';

const APP = 'panda-village', KIND = 'backup';
export interface BackupInfo { day: number; keeper: string; savedAt: string }
export type ReadResult = { ok: true; state: GameState; info: BackupInfo } | { ok: false; why: 'notbackup' | 'broken' | 'newer' };
export const WHY: Record<Exclude<ReadResult, { ok: true }>['why'], string> = { notbackup: '판다 마을 백업 파일이 아니에요', broken: '파일이 망가져서 읽을 수 없어요', newer: '앱을 새로 연 다음 다시 해 주세요' };

export const writeBackup = (state: GameState, now = new Date()): string => JSON.stringify({ app: APP, kind: KIND, version: 1, savedAt: now.toISOString(), state });
export const backupName = (d = new Date()) => `판다마을-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v), whole = (v: unknown, min: number) => Number.isInteger(v) && (v as number) >= min;
/** 견본과 같은 칸에 같은 종류의 값이 들어 있는지(숫자는 셀 수 있는 값이어야 한다) */
const alike = (v: unknown, like: unknown): boolean => (typeof like === 'number' ? Number.isFinite(v) : Array.isArray(like) ? Array.isArray(v) : isObj(like) ? isObj(v) && Object.keys(like).every((k) => !(k in v) || alike(v[k], like[k])) : typeof v === typeof like);
/** 판다 한 마리의 기록. 새로 태어난 쌍둥이에게만 있는 칸은 있을 때만 살핀다 */
const panda = (p: unknown, base: GameState): boolean => { const like = base.pandas.find((q) => isObj(p) && q.id === p.id); return !!like && alike(p, { ...like, ...traitsOf(like), unnamed: true }) && 'dna' in (p as Raw) && whole((p as Raw).bornDay, 1) && ((p as Raw).found as unknown[]).every((f) => typeof f === 'string') && (p as Raw).growth === like.growth && (p as Raw).role === like.role; };
function sound(s: Raw): boolean {
  const base = newGame(); if (!whole(s.day, 1) || !whole(s.leaves, 0) || typeof s.keeper !== 'string' || typeof s.sound !== 'boolean' || typeof s.lastDate !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(s.lastDate)) return false;
  if (!Array.isArray(s.pandas) || !s.pandas.length || !s.pandas.every((p) => panda(p, base))) return false;
  if (!Array.isArray(s.alumni) || !s.alumni.every((p) => panda(p, base) && whole((p as Raw).left, 1))) return false;
  if (new Set(s.pandas.map((p) => (p as Raw).id)).size !== s.pandas.length) return false;
  return isObj(s.placed) && Object.values(s.placed).every((v) => v === null || typeof v === 'string') && isObj(s.milestones) && Object.values(s.milestones).every((v) => whole(v, 1)) && isObj(s.slices) && Object.values(s.slices).every((v) => isObj(v) && whole(v.v, 1) && isObj(v.data));
}
export function readBackup(text: string): ReadResult {
  let raw: unknown; try { raw = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return { ok: false, why: 'notbackup' }; }
  if (!isObj(raw) || raw.app !== APP || raw.kind !== KIND) return { ok: false, why: 'notbackup' }; if (typeof raw.version !== 'number' || !isObj(raw.state)) return { ok: false, why: 'broken' }; if (raw.version > 1) return { ok: false, why: 'newer' };
  // 옮기는 과정은 이상한 칸을 처음 값으로 메워 버리므로, 메우기 전의 파일도 함께 살핀다
  let state: GameState | null; try { state = migrate(raw.state); } catch { return { ok: false, why: 'newer' }; } if (!state) return { ok: false, why: 'broken' };
  const s = raw.state as Raw, same = s.schema === state.schema; if ((same && !sound(s)) || !sound(state as unknown as Raw)) return { ok: false, why: 'broken' };
  return { ok: true, state, info: { day: state.day, keeper: state.keeper, savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '' } };
}
