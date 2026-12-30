/** 받침에 맞는 조사 붙이기: josa('판디', '이/가') → '판디가' */
export function josa(word: string, pair: '이/가' | '을/를' | '은/는' | '과/와' | '아/야' | '이랑/랑' | '이에요/예요'): string {
  const [a, b] = pair.split('/'), c = word.charCodeAt(word.length - 1) - 0xac00; return word + (c >= 0 && c < 11172 && c % 28 ? a : b);
}
