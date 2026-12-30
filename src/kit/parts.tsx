// parts.tsx — 기능들이 함께 쓰는 화면 조각과 훅
import type { ComponentChildren } from 'preact';
import { useEffect, useReducer, useRef } from 'preact/hooks';
import { game } from '../game/game';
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
/** 소품 그림을 버튼 안에 */
export function Icon({ id, size = 44 }: { id: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = ref.current!, d = DPR(); c.width = c.height = Math.round(size * d); const g = c.getContext('2d')!, k = (size * d) / 100; g.scale(k, k); if (CENTERED.has(id)) prop(g, id, 50, 50, 2.6, 0, k * 2.6); else prop(g, id, 0, 0, 1, 0, k); }, [id, size]);
  return <canvas ref={ref} class="icon" style={{ width: `${size}px`, height: `${size}px` }} />;
}
const faces = new Map<string, HTMLCanvasElement>();
/** 판다 얼굴 그림(한 번 그려 다시 쓴다) */
export function faceCanvas(id: PandaId, px: number, expr: ExprName = 'cheery'): HTMLCanvasElement {
  const rec = game.panda(id), age = Math.max(1, Math.round(game.age(id) * 4) / 4), key = [id, age, px, expr].join(); let c = faces.get(key);
  if (!c) {
    c = Object.assign(document.createElement('canvas'), { width: px, height: px }); const p = new Panda(rec.dna, age, px / 250 / 0.9), g = c.getContext('2d')!; p.mood = expr; p.steady = true; p.warm(1e9, ['sit']); for (let i = 0; i < 80; i++) p.update(1 / 60); p.blink = 0; p.S.yaw.v = p.S.pitch.v = p.S.tilt.v = p.S.lx.v = p.S.ly.v = 0; p.compose();
    const h = p.headPoint(), k = px / (h.r * 2.62); p.draw(g, px / 2 - h.x * k, px * 0.54 - h.y * k, k); p.parts.dispose(); faces.set(key, c);
  }
  return c;
}
export function PandaFace({ id, size = 64, expr }: { id: PandaId; size?: number; expr?: ExprName }) {
  const ref = useRef<HTMLCanvasElement>(null), age = game.age(id);
  useEffect(() => { const c = ref.current!, px = Math.round(size * DPR()); c.width = c.height = px; c.getContext('2d')!.drawImage(faceCanvas(id, px, expr), 0, 0); }, [id, size, expr, age]);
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
/** 도구 줄 위의 쟁반 */
export const Tray = ({ children }: { children?: ComponentChildren }) => <div class="tray">{children}</div>;
/** 마을의 한 점(판다 머리 위 등)을 따라다니는 조각 */
export function Follow({ at, children, dy = 0, margin = 70, floor = margin }: { at(): Spot | null; dy?: number; margin?: number; /** 아래쪽 여백(도구 줄 높이) */ floor?: number; children?: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { let id = 0; const step = () => { id = requestAnimationFrame(step); const el = ref.current, s = at(); if (!el) return; if (!s) { el.style.visibility = 'hidden'; return; } const p = ui.world.camera.toScreen(s.x, s.y), c = ui.world.camera; el.style.visibility = 'visible'; el.style.transform = `translate(${Math.min(c.w - margin, Math.max(margin, p.x))}px, ${Math.min(c.h - floor, Math.max(margin, p.y + dy))}px)`; }; step(); return () => cancelAnimationFrame(id); }, []);
  return <div ref={ref} class="follow">{children}</div>;
}
