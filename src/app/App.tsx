// App.tsx — 앱 껍데기. 기능이 등록한 버튼·창·표시를 제자리에 놓기만 한다.
import { useEffect, useReducer, useRef, useState } from 'preact/hooks';
import { Button, Icon, Typing, useGame, useRegistry, useUi, Window } from '../kit/parts';
import { tapSound } from '../kit/ui';
import { game } from '../game/game';
import { isInstalled, isIos } from './platform';
import { village } from './village';

const useVillage = () => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => village.subscribe(() => f(undefined as never)), []); return village; };

export function App() {
  const v = useVillage(), ui = useUi(), [menu, setMenu] = useState(false), play = v.stage === 'play', quiet = ui.quiet > 0;
  return <>
    {play && <div class={`bars ${quiet ? 'away' : ''}`}><TopBar onMenu={() => setMenu(true)} /><ToolBar /></div>}
    {play && <Overlays />}
    {ui.scenes.map((s) => <div class="scene" key={s.key}>{s.view()}</div>)}
    {ui.toast && <p class="toast" key={ui.toast.key}>{ui.toast.text}</p>}
    {v.stage === 'loading' && <Loading />}
    {v.stage === 'install' && <InstallGuide close={() => v.next()} />}
    {v.stage === 'name' && <NameForm />}
    {showFps && <Fps />}
    {menu && <Guardian close={() => setMenu(false)} />}
    <div class={`curtain ${v.veil ? 'down' : ''}`} aria-hidden={!v.veil}><i class="dawn" /><Icon id="sun" size={110} /><p>{v.curtain}</p></div>
  </>;
}
/** ?debug 로 열면 보호자가 기기에서 속도를 읽을 수 있다. 자동 시험에서는 화면을 가리지 않게 숨기고, &fps 를 붙이면 언제나 보인다 */
const query = new URLSearchParams(location.search), showFps = query.has('fps') || (query.has('debug') && !navigator.webdriver);
function Fps() {
  const [t, set] = useState(''); useEffect(() => { const id = setInterval(() => { const P = village.perf, f = P.frames.slice(-120), w = P.work.slice(-120), q = (a: number[], p: number) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)] ?? 0; if (f.length > 10) set(`1초에 ${Math.round(1000 / q(f, 0.5))}장 · 느릴 때 ${q(f, 0.95).toFixed(0)}ms · 그리기 ${q(w, 0.5).toFixed(1)}ms · 화소 ${village.world.camera.dpr.toFixed(2)} · 첫 화면 ${(P.readyMs / 1000).toFixed(1)}초`); }, 500); return () => clearInterval(id); }, []);
  return <output class="fps">{t}</output>;
}
function Overlays() { const r = useRegistry(); return <>{r.overlays.map((o) => <o.view key={o.id} />)}</>; }

// ---------- 위쪽 ----------
function TopBar({ onMenu }: { onMenu(): void }) {
  const r = useRegistry(), g = useGame(), at = (side: string) => r.hud.filter((h) => h.side === side).map((h) => <h.view key={h.id} />);
  const bar = useRef<HTMLElement>(null); useEffect(() => { const el = bar.current!, tell = () => { village.world.camera.inset = { top: el.offsetTop, gap: (Math.max(...[...el.querySelectorAll('.left > *')].map((e) => e.getBoundingClientRect().right)) + (el.querySelector('.center > *') ?? el).getBoundingClientRect().left) / 2 }; }; tell(); const o = new ResizeObserver(tell); for (const e of [el, ...el.querySelectorAll('.left > *, .center')]) o.observe(e); return () => o.disconnect(); }, []); // 달이 위쪽 표시를 피해 뜨게
  return <header class="top" ref={bar}><div class="left"><HoldButton onHold={onMenu} /><h1>{g.state.keeper}의 판다 마을</h1>{at('left')}</div><div class="center">{at('center')}</div><div class="right">{at('right')}</div></header>;
}
/** 아이가 실수로 열지 않게 길게 눌러야 열리는 버튼 */
function HoldButton({ onHold }: { onHold(): void }) {
  const [on, setOn] = useState(false), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), start = useRef(0), ui = useUi();
  const down = () => { setOn(true); start.current = Date.now(); clearTimeout(timer.current); timer.current = setTimeout(() => { setOn(false); start.current = 0; tapSound(); onHold(); }, 1100); }, up = () => { if (!start.current) return; clearTimeout(timer.current); setOn(false); if (Date.now() - start.current < 1100) ui.say('어른은 길게 눌러 주세요'); start.current = 0; };
  return <button type="button" class={`btn hold ${on ? 'on' : ''}`} aria-label="보호자 메뉴(길게 누르기)" onPointerDown={down} onPointerUp={up} onPointerLeave={() => { clearTimeout(timer.current); setOn(false); start.current = 0; }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.repeat) down(); }} onKeyUp={up}><Icon id="gear" size={30} /></button>;
}

// ---------- 아래쪽 ----------
function ToolBar() {
  const r = useRegistry(), ui = useUi(), tools = r.tools, bar = useRef<HTMLElement>(null);
  useEffect(() => { // 도구 줄과 쟁반의 높이를 카메라에 알려 준다. 판다가 가리지 않게 마을이 비켜선다
    const el = bar.current!, tell = (now = false) => ui.world.camera.setFloor(el.offsetHeight ? innerHeight - el.offsetTop : 0, now); tell(true); const o = new ResizeObserver(() => tell()); o.observe(el); return () => o.disconnect();
  }, []);
  const now = tools.find((t) => t.id === ui.tool), close = () => ui.pick(null);
  return <>{now?.window && <now.window close={close} />}<footer class="bottom-bar" ref={bar}>{now?.tray && <now.tray close={close} />}{tools.length > 0 && <nav class="tools">{tools.map((t) => <Button key={t.id} class={`tool ${ui.tool === t.id ? 'on' : ''}`} aria-pressed={ui.tool === t.id} onTap={() => ui.pick(t.id)}><Icon id={t.icon} size={50} /><span>{t.label}</span></Button>)}</nav>}</footer></>;
}

// ---------- 첫 화면들 ----------
function Loading() {
  const v = useVillage(), ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { // 첫째가 구워지는 대로 보여 준다
    let id = 0, last = performance.now(); const c = ref.current!, d = Math.min(devicePixelRatio || 1, 2), size = 260; c.width = c.height = size * d; const g = c.getContext('2d')!;
    const step = (t: number) => { id = requestAnimationFrame(step); const a = v.world?.actors.find((o) => o.id === 'first') ?? null, dt = (t - last) / 1000; last = t; if (!a?.panda.ready('sit')) return; if (!a.panda.reacting && Math.random() < dt * 0.5) a.panda.react('hop'); a.panda.update(dt); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, size, size); a.panda.draw(g, size / 2, size - 26, 0.92 / Math.max(0.6, a.panda.scale / 0.62)); }; id = requestAnimationFrame(step); return () => cancelAnimationFrame(id);
  }, []);
  return <div class="full loading"><canvas ref={ref} style={{ width: '260px', height: '260px' }} /><h1>판다 마을</h1><div class="dots" role="progressbar" aria-valuenow={Math.round(v.progress * 100)}>{[0, 1, 2, 3, 4].map((i) => <i key={i} class={v.progress > i / 5 ? 'on' : ''} />)}</div></div>;
}
function NameForm() {
  const [name, setName] = useState(game.state.keeper), ok = name.trim().length > 0;
  return <Typing class="full paper"><form class="window ask" onSubmit={(e) => { e.preventDefault(); if (ok) { (document.activeElement as HTMLElement | null)?.blur(); tapSound(); village.named(name.trim().slice(0, 8)); } }}><Icon id="house" size={104} /><h2>사육사 이름을 알려 주세요</h2><NameInput value={name} onInput={setName} /><p class="preview">{ok ? `${name.trim()}의 판다 마을` : ' '}</p><button type="submit" class="btn wide" disabled={!ok}>판다 만나러 가기</button></form></Typing>;
}
const NameInput = ({ value, onInput }: { value: string; onInput(v: string): void }) => <input class="name" type="text" value={value} maxLength={8} placeholder="이름" autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="done" aria-label="사육사 이름" onInput={(e) => onInput(e.currentTarget.value)} />;

function InstallGuide({ close }: { close(): void }) {
  const go = () => { try { localStorage.setItem('install-guide', String(Date.now())); } catch { /* 비공개 창 */ } close(); };
  return <div class="full paper"><section class="window guide"><img src="./icons/icon-192.png" width={84} height={84} alt="" /><h2>보호자님, 먼저 설치해 주세요</h2><ol><li><ShareMark /><span>아래(아이패드는 위)의 <b>공유</b> 버튼을 누릅니다.</span></li><li><PlusMark /><span><b>홈 화면에 추가</b>를 고릅니다.</span></li><li><span class="mini"><img src="./icons/icon-192.png" width={30} height={30} alt="" /></span><span>홈 화면에 생긴 <b>판다 마을</b>을 엽니다.</span></li></ol><p class="note">판다가 자란 모습은 연 곳마다 따로 저장돼요. 처음부터 홈 화면에서 열어야 계속 이어집니다.</p><Button class="wide soft" onTap={go}>그냥 여기서 해 볼게요</Button></section></div>;
}
const ShareMark = () => <span class="mini"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9.5H6v11h12v-11h-2M12 15V3M8.6 6.2 12 2.8l3.4 3.4" /></svg></span>;
const PlusMark = () => <span class="mini"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M12 8v8M8 12h8" /></svg></span>;
/** 사파리 탭으로 열었고, 최근 일주일 안에 안내를 본 적이 없으면 */
export const needsInstallGuide = () => { if (!isIos() || isInstalled()) return false; try { return Date.now() - Number(localStorage.getItem('install-guide') ?? 0) > 7 * 864e5; } catch { return true; } };

// ---------- 보호자 메뉴 ----------
function Guardian({ close }: { close(): void }) {
  const g = useGame(), r = useRegistry(), [name, setName] = useState(g.state.keeper), [sure, setSure] = useState(false), [guide, setGuide] = useState(false), save = () => { const n = name.trim().slice(0, 8); if (n && n !== g.state.keeper) g.change((s) => { s.keeper = n; }); else setName(g.state.keeper); };
  if (guide) return <InstallGuide close={() => setGuide(false)} />;
  return <Window class="guardian" title="보호자 메뉴" close={() => { save(); close(); }}><ul class="rows">
    <li><span>사육사 이름</span><form onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} onFocusOut={save}><NameInput value={name} onInput={setName} /></form></li>
    <li><span>소리</span><Button class="soft" aria-pressed={g.state.sound} onTap={() => g.change((s) => { s.sound = !s.sound; })}>{g.state.sound ? '켜짐' : '꺼짐'}</Button></li>
    <li><span>돌본 날 {g.day}일째</span>{sure ? <Button onTap={() => { close(); void village.skipDay(); }}>정말 넘기기</Button> : <Button class="soft" onTap={() => setSure(true)}>다음 날로 넘기기</Button>}</li>
    {r.guardian.map((i) => <li key={i.id}><i.view close={close} /></li>)}
    {isIos() && !isInstalled() && <li><span>홈 화면에 추가</span><Button class="soft" onTap={() => setGuide(true)}>방법 보기</Button></li>}
  </ul><p class="note">저장은 이 기기에만 남아요.</p></Window>;
}
