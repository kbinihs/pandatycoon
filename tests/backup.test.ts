import { describe, expect, it } from 'vitest';
import { newGame } from '../src/game/state';
import { backupName, readBackup, writeBackup } from '../src/features/backup/file';

const village = () => { const s = newGame(); Object.assign(s, { keeper: '하늘', day: 7, lastDate: '2026-12-30', leaves: 12, placed: { a: 'slide', b: null }, milestones: { meet: 1 }, slices: { food: { v: 1, data: { eaten: 3 } } } }); s.pandas[2].name = '콩'; s.pandas[2].found.push('food:apple'); return s; };
const why = (t: string) => { const r = readBackup(t); return r.ok ? 'ok' : r.why; }, bent = (fn: (s: Record<string, unknown> & ReturnType<typeof village>) => void) => { const o = JSON.parse(writeBackup(village())); fn(o.state); return why(JSON.stringify(o)); };
describe('백업', () => {
  it('내보낸 것을 가져오면 똑같다', () => { const s = village(), r = readBackup(writeBackup(s, new Date(0))); expect(r).toEqual({ ok: true, state: s, info: { day: 7, keeper: '하늘', savedAt: '1970-01-01T00:00:00.000Z' } }); });
  it('다른 파일은 받지 않는다', () => { for (const t of ['', '안녕', '[]', '3', 'null', '{"schema":1,"day":3}', '{"app":"other","kind":"backup"}']) expect(why(t)).toBe('notbackup'); expect(why(writeBackup(village()).slice(0, 400))).toBe('notbackup'); expect(why('{"app":"panda-village","kind":"backup","version":1}')).toBe('broken'); });
  it('더 새로운 판의 파일은 알려 준다', () => { expect(bent((s) => { s.schema = 99; })).toBe('newer'); });
  it('값이 망가진 파일은 받지 않는다', () => {
    expect(bent(() => {})).toBe('ok'); expect(bent((s) => { s.day = -3; })).toBe('broken'); expect(bent((s) => { (s as { day: unknown }).day = '7'; })).toBe('broken'); expect(bent((s) => { (s as { leaves: unknown }).leaves = null; })).toBe('broken'); expect(bent((s) => { s.pandas = []; })).toBe('broken');
    expect(bent((s) => { (s.pandas[0].dna as unknown as Record<string, unknown>).chub = 'x'; })).toBe('broken'); expect(bent((s) => { s.pandas[1] = s.pandas[0]; })).toBe('broken'); expect(bent((s) => { (s.slices as Record<string, unknown>).food = 3; })).toBe('broken'); expect(bent((s) => { s.lastDate = '어제'; })).toBe('broken');
  });
  it('파일 이름에 날짜가 들어간다', () => expect(backupName(new Date(2026, 0, 5))).toBe('판다마을-2026-01-05.json'));
});
