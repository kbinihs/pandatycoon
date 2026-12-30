// words.ts — 축하 장면과 그림 일기의 글. 이름은 아이가 바꿀 수 있으므로 보여 줄 때마다 새로 짓는다.
import { josa } from '../../kit/josa';
import { MILESTONES, type MilestoneId, type PandaId } from '../../game/tuning';
import type { What, Wish } from './rules';
import type { Deed, DiaryEntry } from './state';
import type { Theme } from './wishes';

type NameOf = (id: PandaId) => string;
const PAIRS = { 이: '이/가', 가: '이/가', 을: '을/를', 를: '을/를', 은: '은/는', 는: '은/는', 과: '과/와', 와: '과/와' } as const;
/** '{first}가 굴렀어요'의 자리를 이름으로 바꾸고 조사를 맞춘다 */
export const fill = (text: string, nameOf: NameOf) => text.replace(/\{(\w+)\}([이가을를은는과와](?=\s))?/g, (_, id: PandaId, j?: keyof typeof PAIRS) => (j ? josa(nameOf(id), PAIRS[j]) : nameOf(id)));
export const newsText = (id: MilestoneId, nameOf: NameOf) => fill(MILESTONES.find((m) => m.id === id)?.text ?? '', nameOf);

const FOOD: Record<string, string> = { bamboo: '대나무', shoot: '죽순', carrot: '당근', apple: '사과', bread: '판다빵', milk: '우유' };
const TOY: Record<string, string> = { ball: '공놀이를 했어요', bubble: '비눗방울 놀이를 했어요', bubbles: '비눗방울 놀이를 했어요', slide: '미끄럼틀을 탔어요', swing: '그네를 탔어요', pond: '물놀이를 했어요', hammock: '해먹을 탔어요' };
export function deedText({ k, p, x }: Deed, nameOf: NameOf): string {
  const n = p ? nameOf(p) : '판다', to = `${n}에게`, obj = josa(n, '을/를'), with_ = josa(n, '이랑/랑');
  switch (k) {
    case 'feed': return `${to} ${josa(FOOD[x ?? ''] ?? '밥', '을/를')} 주었어요`;
    case 'play': return `${with_} ${TOY[x ?? ''] ?? '신나게 놀았어요'}`;
    case 'pet': return `${obj} 쓰다듬어 주었어요`; case 'hug': return `${obj} 꼭 안아 주었어요`; case 'weigh': return `${n} 몸무게를 쟀어요`;
    case 'brush': return `${n} 털을 빗어 주었어요`; case 'check': return `${josa(n, '이/가')} 튼튼한지 살펴봤어요`; case 'clean': return '마당을 깨끗이 치웠어요'; case 'decor': return '마을을 예쁘게 꾸몄어요';
  }
}
/** 그날의 한 문장. 새로운 일이 있으면 그것을, 없으면 한 일 가운데 하나를(날마다 다르게). 이름은 그 일기의 날에 살던 판다의 것(game.nameOn) */
export function diaryText(e: Pick<DiaryEntry, 'day' | 'deeds' | 'news'>, nameOn: (id: PandaId, day: number) => string): string {
  const nameOf: NameOf = (id) => nameOn(id, e.day); if (e.news.length) return newsText(e.news[e.news.length - 1], nameOf); if (!e.deeds.length) return '판다들과 함께 있었어요';
  const fun = e.deeds.filter((d) => d.k !== 'pet' && d.k !== 'clean'), l = fun.length ? fun : e.deeds; return deedText(l[e.day % l.length], nameOf);
}

// ---------- 판다의 부탁 ----------
const RIDE: Record<string, string> = { hammock: '해먹에 눕고', slide: '미끄럼틀을 타고', swing: '그네를 타고', pond: '물놀이를 하고', flowers: '꽃밭에 가고', lantern: '등불을 보고', fence: '까꿍 놀이를 하고' };
const GOODS: Record<string, string> = { hammock: '해먹', slide: '미끄럼틀', swing: '그네', pond: '연못', flowers: '꽃밭', lantern: '등불', fence: '울타리', 'roof-blue': '하늘색 지붕', 'roof-green': '풀색 지붕', 'roof-plum': '보라색 지붕' };
/** 첫날과 예전 저장: 누구에게든 */
const ANYONE: Partial<Record<What, [ask: string, done: string]>> = {
  pet: ['판다를 살살 문질러 보세요', '쓰다듬어 주었어요'], feed: ['판다에게 밥을 줘 보세요', '맛있게 먹었어요'], hug: ['판다를 꼭 안아 주세요', '꼭 안아 주었어요'], play: ['판다랑 같이 놀아 보세요', '신나게 놀았어요'], weigh: ['판다를 체중계에 올려 보세요', '몸무게를 쟀어요'],
  brush: ['빗으로 털을 빗어 주세요', '털이 보송보송해요'], clean: ['빗자루로 응가를 치워 주세요', '마당이 깨끗해요'], check: ['청진기로 콩닥콩닥 들어 보세요', '모두 튼튼해요'], twins: ['쌍둥이를 살살 돌봐 주세요', '쌍둥이를 돌봐 주었어요'],
};
const EVERYONE: Partial<Record<What, [ask: string, done: string]>> = {
  feed: ['모두에게 밥을 주세요', '모두 맛있게 먹었어요'], hug: ['모두 한 번씩 안아 주세요', '모두 꼭 안아 주었어요'], pet: ['모두 한 번씩 쓰다듬어 주세요', '모두 쓰다듬어 주었어요'], play: ['모두랑 한 번씩 놀아 주세요', '모두 신나게 놀았어요'],
  weigh: ['모두 몸무게를 재어 주세요', '모두 몸무게를 쟀어요'], brush: ['모두 털을 빗어 주세요', '모두 털이 보송보송해요'], check: ['모두 튼튼한지 살펴봐 주세요', '모두 튼튼해요'],
};
/** 부탁 한 문장 */
export function wishText(w: Wish, nameOf: NameOf): string {
  if (w.who.length > 1) return EVERYONE[w.what]?.[0] ?? ''; if (!w.by) return ANYONE[w.what]?.[0] ?? ''; const n = nameOf(w.by), sub = josa(n, '이/가'), obj = josa(n, '을/를'), x = w.x ?? '';
  switch (w.what) {
    case 'pet': return `${obj} 쓰다듬어 주세요`; case 'spot': return `${sub} 좋아하는 곳을 찾아 쓰다듬어 주세요`; case 'hug': return `${obj} 꼭 안아 주세요`; case 'hello': return `${obj} 찾아 톡 눌러 주세요`; case 'lull': return `${obj} 안고 토닥토닥 재워 주세요`;
    case 'feed': return `${sub} ${josa(FOOD[x] ?? '밥', '을/를')} 먹고 싶대요`; case 'ball': return `${sub} 공놀이를 하고 싶대요`; case 'bubble': return `${sub} 비눗방울을 잡고 싶대요`; case 'ride': return `${sub} ${RIDE[x] ?? '놀고'} 싶대요`; case 'play': return `${sub} 놀고 싶대요`;
    case 'weigh': return `${n} 몸무게를 재어 주세요`; case 'brush': return `${n} 털을 빗어 주세요`; case 'check': return `${sub} 튼튼한지 살펴봐 주세요`; case 'clean': return `${sub} 마당을 치워 달래요`;
    case 'place': return `${sub} ${josa(GOODS[x] ?? '새 물건', '을/를')} 갖고 싶대요`; case 'move': return `${sub} 마을을 새로 꾸며 달래요`; case 'twins': return ANYONE.twins![0];
  }
}
/** 들어준 뒤 한 문장 */
export function doneText(w: Wish, nameOf: NameOf): string { return w.who.length > 1 ? EVERYONE[w.what]?.[1] ?? '' : w.by ? `${josa(nameOf(w.by), '이/가')} 고맙대요` : ANYONE[w.what]?.[1] ?? ''; }
/** 바란 판다가 따로 있을 때 살짝. other: 다른 판다에게 해 주었는지 */
export function nudgeText(w: Wish, other: boolean, nameOf: NameOf): string {
  if (!w.by) return ''; const n = nameOf(w.by); if (!other || ['weigh', 'brush', 'check'].includes(w.what)) return wishText(w, nameOf);
  return w.what === 'pet' ? `${n}도 쓰다듬어 주세요` : w.what === 'hug' ? `${n}도 꼭 안아 주세요` : wishText(w, nameOf).replace(josa(n, '이/가'), `${n}도`);
}
export const THEME: Record<Theme, string> = { cuddle: '오늘은 모두 안아 주는 날이에요', feast: '오늘은 모두 함께 먹는 잔칫날이에요', health: '오늘은 모두 건강을 살피는 날이에요', play: '오늘은 다 같이 노는 날이에요' };
