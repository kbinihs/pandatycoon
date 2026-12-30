// photo.ts — 일기에 붙일 작은 마을 사진
import { clamp, DIARY, GROUND, type World } from '../../kit';

const canvas = (w: number, h: number) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; return { c, g }; };
/** 판다들이 모인 쪽을 작게 찍는다. 세로 화면이어도 얼굴이 잘리지 않게 카메라를 잠깐 옮겨 그린 뒤 되돌린다. 찍을 수 없으면 빈 문자열 */
export function takePhoto(w: World): string {
  const c = w.camera; if (w.busy || w.covered || c.closeUp) return ''; const old = { x: c.x, y: c.y, zoom: c.zoom };
  try {
    const near = w.actors.filter((a) => a.around && Math.abs(a.x - c.x) < 330), xs = near.length ? near.map((a) => a.x) : [c.x], lo = Math.min(...xs), hi = Math.max(...xs), top = Math.min(700, ...near.map((a) => a.headTop.y)) - 26, low = Math.max(740, ...near.map((a) => a.y)) + 34;
    const wide = clamp(Math.max(hi - lo + 230, ((low - top) * DIARY.w) / DIARY.h), 490, 760), tall = (wide * DIARY.h) / DIARY.w, x = clamp((lo + hi) / 2, GROUND.x0 + 120, GROUND.x1 - 120);
    c.zoom = Math.min(c.w / wide, c.h / tall); c.x = x; c.y = low - tall / 2; w.draw();
    // 한 번에 많이 줄이면 거칠어지므로 두 번에 나눠 줄인다
    const k = c.zoom * c.dpr, W = wide * k, H = tall * k, a = canvas(DIARY.w * 2, DIARY.h * 2), b = canvas(DIARY.w, DIARY.h); a.g.drawImage(w.canvas, (w.canvas.width - W) / 2, (w.canvas.height - H) / 2, W, H, 0, 0, a.c.width, a.c.height); b.g.drawImage(a.c, 0, 0, DIARY.w, DIARY.h);
    const url = b.c.toDataURL('image/jpeg', DIARY.quality); return url.startsWith('data:image/jpeg') ? url : '';
  } catch (e) { console.warn('사진을 찍지 못했습니다', e); return ''; } finally { Object.assign(c, old); w.draw(); }
}
