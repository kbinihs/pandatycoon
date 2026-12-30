// 소리 — 'sfx' 사건을 듣고 짧은 효과음을 낸다. 음악은 없다.
import { bus, game, registerFeature, type PandaId } from '../../kit';
import { Player } from './player';
import { save, SoundRow } from './room';

/** 판다마다 목소리 높이가 조금 다르다(반음). 판다가 직접 내는 소리에만 쓴다 */
const VOICE: Record<PandaId, number> = { mom: 1, dad: -4, first: 5, gom: 7, hu: 6 }, SPOKEN = new Set(['purr', 'yawn', 'pop', 'nope']), EATS = /^(crunch|munch|gulp|(bite|chew|nibble|swallow)-)/; // 먹는 소리가 높이를 얼마나 따를지는 eating.ts 의 voice
export const player = new Player(() => game.state.sound);
registerFeature({
  id: 'sound', guardian: [{ id: 'sound', order: 5, view: ({ close }) => SoundRow({ close, player }) }],
  setup() {
    player.bamboo = () => save.get().bamboo;
    for (const n of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(n, () => player.wake(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) player.rest(); else player.wake(); });
    bus.on('sfx', ({ name, panda }) => player.play(name, panda && (SPOKEN.has(name) || EATS.test(name)) ? VOICE[panda] : 0));
  },
});
