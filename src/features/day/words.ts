// words.ts — 축하 장면과 그림 일기의 글. 이름은 아이가 바꿀 수 있으므로 보여 줄 때마다 새로 짓는다.
import { josa } from '../../kit/josa';
import { MILESTONES, type MilestoneId, type PandaId } from '../../game/tuning';
import type { Deed, DiaryEntry } from './state';

type NameOf = (id: PandaId) => string;
const PAIRS = { 이: '이/가', 가: '이/가', 을: '을/를', 를: '을/를', 은: '은/는', 는: '은/는', 과: '과/와', 와: '과/와' } as const;
/** '{first}가 굴렀어요'의 자리를 이름으로 바꾸고 조사를 맞춘다 */
export const fill = (text: string, nameOf: NameOf) => text.replace(/\{(\w+)\}([이가을를은는과와](?=\s))?/g, (_, id: PandaId, j?: keyof typeof PAIRS) => (j ? josa(nameOf(id), PAIRS[j]) : nameOf(id)));
export const newsText = (id: MilestoneId, nameOf: NameOf) => fill(MILESTONES.find((m) => m.id === id)?.text ?? '', nameOf);

const FOOD: Record<string, string> = { bamboo: '대나무', shoot: '죽순', carrot: '당근', apple: '사과', bread: '판다 빵', milk: '우유' };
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
/** 그날의 한 문장. 새로운 일이 있으면 그것을, 없으면 한 일 가운데 하나를(날마다 다르게) */
export function diaryText(e: Pick<DiaryEntry, 'day' | 'deeds' | 'news'>, nameOf: NameOf): string {
  if (e.news.length) return newsText(e.news[e.news.length - 1], nameOf); if (!e.deeds.length) return '판다들과 함께 있었어요';
  const fun = e.deeds.filter((d) => d.k !== 'pet' && d.k !== 'clean'), l = fun.length ? fun : e.deeds; return deedText(l[e.day % l.length], nameOf);
}
