// parts.tsx — 기능들이 함께 쓰는 화면 조각과 훅
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useReducer, useRef } from 'preact/hooks';
import { game } from '../game/game';
import { ageOn } from '../game/growth';
import type { PandaRecord } from '../game/state';
import type { PandaId } from '../game/tuning';
import { Panda } from '../panda/panda';
import type { ExprName } from '../panda/expressions';
import { CENTERED, prop } from '../world/art';
import type { Spot } from '../world/layout';
import { registry } from './registry';
import { tapSound, ui } from './ui';

const useStore = (sub: (f: () => void) => () => void) => { const [, f] = useReducer((n: number) => n + 1, 0); useEffect(() => { f(undefined as never); return sub(() => f(undefined as never)); }, []); };
/** 저장되는 상태가 바뀔 때마다 다시 그린다 */
export const useGame = () => { useStore((f) => game.subscribe(f)); return game; };
export const useUi = () => { useStore((f) => ui.subscribe(f)); return ui; };
export const useRegistry = () => { useStore((f) => registry.subscribe(f)); return registry; };

const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
const boxes = new Map<string, [number, number, number, number]>();
/** 소품이 실제로 차지하는 상자. 그림마다 크기가 달라도 버튼에서는 꽉 차 보이게 */
function boundsOf(id: string) {
  let b = boxes.get(id); if (b) return b; const n = 100, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = c.getContext('2d', { willReadFrequently: true })!; g.scale(0.5, 0.5); g.translate(50, 50); prop(g, id, CENTERED.has(id) ? 50 : 0, CENTERED.has(id) ? 50 : 0, 1, 0, 0.5);
  const d = g.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  b = x1 < x0 ? [0, 0, 100, 100] : [x0 * 2 - 50, y0 * 2 - 50, (x1 - x0 + 1) * 2, (y1 - y0 + 1) * 2]; boxes.set(id, b); return b;
}
/** 소품 그림을 버튼 안에 */
export function Icon({ id, size = 44 }: { id: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!, d = DPR(), [x, y, w, h] = boundsOf(id), k = Math.min(size / w, size / h) * 0.94, o = CENTERED.has(id) ? 50 : 0; c.width = c.height = Math.round(size * d); const g = c.getContext('2d')!; g.scale(d, d); g.translate(size / 2, size / 2); prop(g, id, (o - x - w / 2) * k, (o - y - h / 2) * k, k, 0, k * d); }, [id, size]);
  return <canvas ref={ref} class="icon" style={{ width: `${size}px`, height: `${size}px` }} />;
}
const faces = new Map<string, HTMLCanvasElement>();
/** 판다 얼굴 그림(한 번 그려 다시 쓴다) */
export function faceCanvas(id: PandaId, px: number, expr: ExprName = 'cheery', rec: PandaRecord = game.panda(id), day = game.day): HTMLCanvasElement {
  const age = Math.max(1, Math.round(ageOn(rec, day) * 4) / 4), key = [id, rec.dna.seed, age, px, expr].join(); let c = faces.get(key);
  if (!c) {
    c = Object.assign(document.createElement('canvas'), { width: px, height: px }); const p = new Panda(rec.dna, age, px / 250 / 0.9), g = c.getContext('2d')!; p.mood = expr; p.steady = true; p.warm(1e9, ['sit']); for (let i = 0; i < 80; i++) p.update(1 / 60); p.blink = 0; p.S.yaw.v = p.S.pitch.v = p.S.tilt.v = p.S.lx.v = p.S.ly.v = 0; p.compose();
    const h = p.headPoint(), k = px / (h.r * 2.62); p.draw(g, px / 2 - h.x * k, px * 0.54 - h.y * k, k); p.parts.dispose(); faces.set(key, c);
  }
  return c;
}
/** rec: 지금 식구가 아닌 판다(옆 마을에 사는 판다, 지난날 그 자리에 살던 판다)의 얼굴. day: 그날의 나이로(없으면 오늘) */
export function PandaFace({ id, size = 64, expr, rec = game.panda(id), day = game.day }: { id: PandaId; size?: number; expr?: ExprName; rec?: PandaRecord; day?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), age = ageOn(rec, day);
  useEffect(() => { const c = ref.current!, px = Math.round(size * DPR()); c.width = c.height = px; c.getContext('2d')!.drawImage(faceCanvas(id, px, expr, rec, day), 0, 0); }, [id, size, expr, age, rec.dna.seed]);
  return <canvas ref={ref} class="face" style={{ width: `${size}px`, height: `${size}px` }} />;
}
/** 큰 버튼. 누르면 살짝 눌리고 소리를 부탁한다 */
export function Button({ onTap, class: cls = '', children, ...rest }: { onTap(): void; class?: string; children?: ComponentChildren; disabled?: boolean; 'aria-label'?: string; 'aria-pressed'?: boolean }) {
  return <button type="button" class={`btn ${cls}`} onClick={() => { tapSound(); onTap(); }} {...rest}>{children}</button>;
}
/** 화면 가운데 창 */
export function Window({ title, close, children, class: cls = '' }: { title?: string; close?(): void; children?: ComponentChildren; class?: string }) {
  return <div class="shade" onClick={(e) => { if (e.target === e.currentTarget) close?.(); }}><section class={`window ${cls}`}>{close && <Button class="close" onTap={close} aria-label="닫기">✕</Button>}{title && <h2>{title}</h2>}<div class="scroll">{children}</div></section></div>;
}
/**
 * 글자를 적는 창의 바탕. 아이폰은 키보드가 올라와도 화면 크기를 그대로 두고 아래를 덮으므로, 보이는 영역(visualViewport) 안에서 위쪽에 창을 둔다.
 * 그래도 모자라면 그림을 줄이고(tight), 더 모자라면 입력 칸과 버튼을 한 줄로 둔다(slim). 모양은 style.css 끝의 .typing
 */
export function Typing({ children, class: cls = '' }: { children?: ComponentChildren; class?: string }) {
  const ref = useRef<HTMLDivElement>(null), fit = () => { const el = ref.current, v = window.visualViewport; if (!el) return; el.style.setProperty('--vt', `${v?.offsetTop ?? 0}px`); el.style.setProperty('--vb', `${v ? Math.max(0, el.offsetHeight - v.offsetTop - v.height) : 0}px`); for (const room of ['', 'tight', 'slim']) { el.dataset.room = room; const box = el.firstElementChild; if (!box || box.scrollHeight <= box.clientHeight + 1) return; } };
  useLayoutEffect(fit); useEffect(() => { const v = window.visualViewport, on = [v, window] as const; for (const t of on) { t?.addEventListener('resize', fit); t?.addEventListener('scroll', fit); } return () => { for (const t of on) { t?.removeEventListener('resize', fit); t?.removeEventListener('scroll', fit); } }; }, []);
  return <div ref={ref} class={`typing ${cls}`}>{children}</div>;
}
/** 도구 줄 위의 쟁반 */
export const Tray = ({ children }: { children?: ComponentChildren }) => <div class="tray">{children}</div>;
/** 마을의 한 점(판다 머리 위 등)을 따라다니는 조각 */
export function Follow({ at, children, dy = 0, margin = 70, floor = margin }: { at(): Spot | null; dy?: number; margin?: number; /** 아래쪽 여백(도구 줄 높이) */ floor?: number; children?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0; const step = () => { id = requestAnimationFrame(step); const el = ref.current, s = at(); if (!el) return; if (!s) { el.style.visibility = 'hidden'; return; } const p = ui.world.camera.toScreen(s.x, s.y), c = ui.world.camera; el.style.visibility = 'visible'; el.style.transform = `translate(${Math.min(c.w - margin, Math.max(margin, p.x))}px, ${Math.min(c.h - floor, Math.max(margin, p.y + dy))}px)`; }; step(); return () => cancelAnimationFrame(id); }, []);
  return <div ref={ref} class="follow">{children}</div>;
}
