// 꾸미기 — 대나무 잎으로 물건을 사서 마을 여섯 자리에 놓는다. 놓은 물건은 판다들이 스스로 가서 쓴다.
import { game, registerFeature, ui } from '../../kit';
import { TAP_SLOP } from '../../world/pointer';
import './decor.css';
import { fence } from './items/fence';
import { flowers } from './items/flowers';
import { hammock } from './items/hammock';
import { glow, lantern } from './items/lantern';
import { pond } from './items/pond';
import { slide } from './items/slide';
import { swing } from './items/swing';
import { markers, paintRoof, placing, put, slotAt, springy } from './place';
import { MiniMap, Shop } from './Shop';

let lx = 0;
registerFeature({
  id: 'decor', items: [fence, flowers, lantern, hammock, swing, pond, slide].map(springy),
  tools: [{ id: 'decor', label: '꾸미기', icon: 'house', order: 40, window: Shop, tray: MiniMap, onClose: () => placing.set(null),
    pointer: {
      down(t, w) { if (!placing.id) return false; lx = t.sx; w.camera.stop(); return true; },
      move(t, w) { if (t.moved > TAP_SLOP) w.camera.drag(t.sx - lx); lx = t.sx; },
      up(t, w, tap) { if (!tap) return; const s = slotAt(w, t.x, t.y); if (s) put(w, s); else ui.say('반짝이는 자리를 눌러 주세요'); },
    } }],
  setup(w) { paintRoof(w); game.subscribe(() => paintRoof(w)); w.onDraw('over', (g) => markers(g, w)); w.onDraw('screen', (g) => glow(g, w)); },
});
