// @ts-check
// 공개해도 되는 최소 파생 자료(한 판)의 모양과 검사.
import { week } from './normalize.mjs'
import { checkAtlas } from './way.mjs'

/**
 * @typedef {import('./select.mjs').Pair} Pair
 * @typedef {import('./select.mjs').Side} Side
 * @typedef {'standard' | 'focus' | 'explore'} Mode
 * @typedef {{ schema: 1, synthetic: boolean, edition: string, methodology: string, from: string, to: string, syncedAt: string, mode: Mode,
 *   rule: { minHits: number, minTrials: number, minBooks: number }, questionsRead: number, summary: ReturnType<typeof import('./select.mjs').summarize>, atlas: import('./way.mjs').Atlas, pairs: Pair[] }} Edition
 */

/** @param {number} count @param {number} min @returns {Mode} */
export function modeOf(count, min) { return min < 2 ? 'explore' : count >= 3 ? 'standard' : 'focus' }

/** @param {unknown} value @returns {string[]} 문제 목록. 비어 있으면 통과 */
export function checkEdition(value) {
  /** @type {string[]} */
  const bad = []
  const e = /** @type {Edition} */ (value)
  if (!e || typeof e !== 'object' || e.schema !== 1) return ['판 파일의 schema가 1이 아닙니다']
  for (const k of /** @type {const} */ (['edition', 'from', 'to'])) { try { week(e[k], k) } catch (x) { bad.push(String(/** @type {Error} */ (x).message)) } }
  if (!e.methodology) bad.push('methodology가 없습니다')
  if (typeof e.synthetic !== 'boolean') bad.push('synthetic 표시가 없습니다')
  if (Number.isNaN(Date.parse(e.syncedAt))) bad.push('syncedAt이 날짜가 아닙니다')
  if (!Array.isArray(e.pairs) || !e.pairs.length) return [...bad, '문제가 하나도 없습니다']
  if (!e.summary || !(e.summary.books >= e.summary.oneQuestion) || !Array.isArray(e.summary.questions)) bad.push('판 요약이 없습니다')
  bad.push(...checkAtlas(e.atlas, e.rule))
  const ids = new Set()
  for (const p of e.pairs) {
    const at = `${p.book?.name ?? '?'}(${p.id})`
    if (!p.id || ids.has(p.id)) bad.push(`${at}: id가 없거나 겹칩니다`)
    ids.add(p.id)
    if (!p.book?.id || !p.book.slug || !p.book.name) bad.push(`${at}: 책 정보가 비었습니다`)
    if (!p.a?.slug || !p.b?.slug || p.a.slug === p.b.slug) bad.push(`${at}: 질문 두 개가 필요합니다`)
    for (const s of [p.a, p.b]) {
      if (!s?.text) bad.push(`${at}: 질문 원문이 없습니다`)
      if (!(Number.isSafeInteger(s?.hits) && Number.isSafeInteger(s?.n) && s.hits >= e.rule.minHits && s.hits <= s.n && s.n >= e.rule.minTrials)) bad.push(`${at}: 언급 수가 기준과 맞지 않습니다`)
      if (!Array.isArray(s?.byModel) || s.byModel.reduce((n, m) => n + m.hits, 0) !== s.hits || s.byModel.reduce((n, m) => n + m.n, 0) !== s.n) bad.push(`${at}: AI별 수를 더한 값이 합계와 다릅니다`)
    }
    if (!(p.common >= 1 && p.common <= p.union && p.union === p.a.books + p.b.books - p.common)) bad.push(`${at}: 합집합과 교집합이 맞지 않습니다`)
    for (const n of [p.neighborA, p.neighborB]) {
      if (n && (n.hits < e.rule.minHits || n.n < e.rule.minTrials || n.book.id === p.book.id || (n.other && n.other.hits >= e.rule.minHits && n.other.n >= e.rule.minTrials))) bad.push(`${at}: 옆자리 책 ${n.book.name}이 한쪽 기준에만 맞지 않습니다`)
    }
  }
  return bad
}
