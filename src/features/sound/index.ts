// 소리 — 'sfx' 사건을 듣고 짧은 효과음을 낸다. 음악은 없다.
import { bus, game, registerFeature, type PandaId } from '../../kit';
import { Player } from './player';

/** 판다마다 목소리 높이가 조금 다르다(반음). 판다가 직접 내는 소리에만 쓴다 */
const VOICE: Record<PandaId, number> = { mom: 1, dad: -4, first: 5, gom: 7, hu: 6 }, SPOKEN = new Set(['purr', 'yawn', 'pop', 'nope', 'munch', 'gulp']);
export const player = new Player(() => game.state.sound);
registerFeature({
  id: 'sound',
  setup() {
    for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => player.wake(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) player.rest(); else player.wake(); });
    bus.on('sfx', ({ name, panda }) => player.play(name, panda && SPOKEN.has(name) ? VOICE[panda] : 0));
  },
});
