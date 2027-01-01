/** 한국어 조사를 앞말 받침에 맞춰 붙여요. 예: j('샤니', '은') → '샤니는' */
const PAIRS: Record<string, [string, string]> = {
  은: ['은', '는'], 는: ['은', '는'], 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를'],
  과: ['과', '와'], 와: ['과', '와'], 이에요: ['이에요', '예요'], 예요: ['이에요', '예요'], 으로: ['으로', '로'], 로: ['으로', '로'],
};
export function hasBatchim(word: string): boolean {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code < 0xac00 || code > 0xd7a3) return /[013678lmnr]$/i.test(ch); // 숫자·영문은 대략
  return (code - 0xac00) % 28 !== 0;
}
export function j(word: string, josa: keyof typeof PAIRS): string {
  const [a, b] = PAIRS[josa];
  if (josa === '으로' || josa === '로') {
    const code = word.trim().slice(-1).charCodeAt(0);
    const jong = code >= 0xac00 && code <= 0xd7a3 ? (code - 0xac00) % 28 : 0;
    return word + (jong === 0 || jong === 8 ? b : a); // ㄹ 받침도 '로'
  }
  return word + (hasBatchim(word) ? a : b);
}
