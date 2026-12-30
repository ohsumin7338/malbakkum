// @ts-check
/** @type {[RegExp, string][]} 책 한 권을 소개하는 질문이 아닌 것 */
const OUT = [
  [/(작가|저자|소설가|시인)(는|은|가|를|들|\s?추천|\s?알려|\?|$)/, '작가를 묻는 질문'],
  [/출판사|서점|문고|도서관|중고책/, '출판사나 서점을 묻는 질문'],
  [/전자책|이북|오디오북|구독|플랫폼|어플|앱(?=[을은이도 ]|$)|사이트|리더기|북클럽/, '책이 아니라 서비스를 묻는 질문'],
  [/\bvs\b|비교|차이점?/i, '비교 대상이 정해진 질문'],
]
/** @param {{ text: string, intent?: string | null, status?: string | null, region_id?: string | null, gate?: { published?: boolean } | null }} q @returns {string | null} 제외 이유 */
export function excludeReason(q) {
  if (q.status !== 'active') return '운영이 끝난 질문'
  if (q.region_id) return '지역 질문'
  if (q.gate && q.gate.published !== true) return '공개 기준 미달'
  if (q.intent === 'compare') return '비교 대상이 정해진 질문'
  for (const [re, why] of OUT) if (re.test(q.text)) return why
  return null
}
/** 화면용 책 제목. 겉을 싼 낫표와 뒤에 붙은 구분용 괄호를 뗀다. @param {string} name */
export const titleOf = name => name.trim().replace(/\s*\([^()]*\)$/, '').replace(/^[《『〈「]\s*(.+?)\s*[》』〉」]$/, '$1').trim() || name.trim()
const NOT_BOOK = /출판사?$|출판그룹|서점|문고$|북스$|밀리의\s?서재|교보|예스24|yes24|알라딘|리디(북스)?$|윌라|시리즈$|전집$|세트$/i
/** @param {string} name */
export const looksLikeBook = name => name.trim().length > 0 && !NOT_BOOK.test(name.trim())
/** @param {string} w 앞말의 받침에 맞는 조사 @param {string} a @param {string} b */
export function josa(w, a, b) { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? a : b) : b }
/** 한국 시간 날짜(1970년부터 며칠째) @param {number} ms */
export const kstDay = ms => Math.floor((ms + 9 * 3600e3) / 864e5)
