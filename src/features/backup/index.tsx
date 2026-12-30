// 백업 — 보호자 메뉴에서 마을을 파일 하나로 내보내고 다시 가져온다. 서버로는 아무것도 보내지 않는다.
import { useRef, useState } from 'preact/hooks';
import { village } from '../../app/village';
import { Button, game, registerFeature } from '../../kit';
import './backup.css';
import { backupName, readBackup, WHY, writeBackup, type BackupInfo } from './file';
import type { GameState } from '../../game/state';

/** 공유 시트로 보낸다. 안 되는 기기에서는 내려받는다 */
async function send(): Promise<string> {
  const file = new File([writeBackup(game.state)], backupName(), { type: 'application/json' }), touch = navigator.maxTouchPoints > 0;
  if (touch && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file] }); return '백업 파일을 보냈어요'; } catch (e) { if ((e as Error).name === 'AbortError') return ''; } // 그만두었으면 그대로 둔다
  const url = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: url, download: file.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); return '백업 파일을 내려받았어요';
}
/** 저장까지 된 것을 확인한 다음에만 바꾼다. 안 되면 지금 마을을 그대로 둔다 */
async function restore(state: GameState): Promise<boolean> {
  if (village.store.kind === 'memory') return false; const old = game.state;
  try { game.load(state); await village.store.save(structuredClone(state)); const back = readBackup(writeBackup((await village.store.load()) as GameState)); if (!back.ok || back.state.day !== state.day) throw new Error('확인하지 못했습니다'); location.reload(); return true; }
  catch (e) { console.warn('백업을 가져오지 못했습니다', e); game.load(old); await village.store.save(structuredClone(old)).catch(() => {}); return false; }
}
function Backup() {
  const input = useRef<HTMLInputElement>(null), [found, setFound] = useState<{ state: GameState; info: BackupInfo } | null>(null), [note, setNote] = useState(''), [busy, setBusy] = useState(false);
  const pick = async (f: File | undefined) => { setNote(''); setFound(null); if (!f) return; if (f.size > 40e6) return setNote(WHY.notbackup); const r = await f.text().then(readBackup, () => ({ ok: false, why: 'broken' }) as const); if (r.ok) setFound(r); else setNote(WHY[r.why]); };
  if (found) return <div class="backup ask" role="alertdialog"><p><b>{found.info.keeper || '사육사'}의 {found.info.day}일째 마을</b>을 가져올까요?</p><p class="warn">지금 마을({game.day}일째)은 없어져요.</p><div><Button class="soft" onTap={() => setFound(null)}>그만두기</Button><Button disabled={busy} onTap={() => { setBusy(true); void restore(found.state).then((ok) => { if (!ok) { setBusy(false); setFound(null); setNote('저장하지 못해서 그대로 두었어요'); } }); }}>가져오기</Button></div></div>;
  return <div class="backup"><span>백업</span><div><Button class="soft" onTap={() => { setNote(''); void send().then(setNote); }}>내보내기</Button><Button class="soft" onTap={() => input.current?.click()}>가져오기</Button></div><input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => { const el = e.currentTarget; void pick(el.files?.[0]).finally(() => { el.value = ''; }); }} />{note && <p class="told" role="status">{note}</p>}</div>;
}
registerFeature({ id: 'backup', guardian: [{ id: 'backup', order: 10, view: Backup }] });
