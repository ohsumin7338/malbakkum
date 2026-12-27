// @ts-check
// 단순 어절 비교. 조사가 다르면 다른 말로 센다. 말하기 실력을 재는 값이 아니다.

/** @typedef {{ text: string, key: string | null, shared: boolean, ignored: boolean }} Segment */
/** @typedef {{ a: Segment[], b: Segment[], same: string[], onlyA: string[], onlyB: string[] }} Fold */

const WORD = /[\p{L}\p{N}]+/gu

/** @param {string} text @returns {{ text: string, key: string | null }[]} 이어 붙이면 원문(NFC)이 그대로 나온다 */
export function segments(text) {
  const source = text.normalize('NFC')
  /** @type {{ text: string, key: string | null }[]} */
  const out = []
  let at = 0
  for (const m of source.matchAll(WORD)) {
    if (m.index > at) out.push({ text: source.slice(at, m.index), key: null })
    out.push({ text: m[0], key: m[0].toLowerCase() })
    at = m.index + m[0].length
  }
  if (at < source.length) out.push({ text: source.slice(at), key: null })
  return out
}

/** @param {string} text @returns {string[]} 중복을 뺀 어절, 처음 나온 순서 */
export function words(text) {
  return [...new Set(segments(text).flatMap(s => (s.key ? [s.key] : [])))]
}

/**
 * 제목 어절에 조사가 붙은 경우(「아몬드는」)도 제목으로 본다.
 * @param {string} key @param {string[]} title
 */
function isTitleWord(key, title) {
  return title.some(t => key === t || (t.length >= 2 && key.startsWith(t) && key.length - t.length <= 2))
}

/**
 * @param {string} a @param {string} b
 * @param {{ ignoreTitle?: string }} [options]
 * @returns {Fold | null} 어느 한쪽이라도 어절이 없으면 null
 */
export function fold(a, b, options = {}) {
  const title = options.ignoreTitle ? words(options.ignoreTitle) : []
  const wa = words(a), wb = words(b)
  if (!wa.length || !wb.length) return null
  const ignored = new Set([...wa, ...wb].filter(w => isTitleWord(w, title)))
  const inA = new Set(wa), inB = new Set(wb)
  const same = wa.filter(w => inB.has(w) && !ignored.has(w))
  const sameSet = new Set(same)
  /** @param {string} t @returns {Segment[]} */
  const mark = t => segments(t).map(s => ({ ...s, shared: s.key !== null && sameSet.has(s.key), ignored: s.key !== null && ignored.has(s.key) }))
  return {
    a: mark(a), b: mark(b), same,
    onlyA: wa.filter(w => !inB.has(w) && !ignored.has(w)),
    onlyB: wb.filter(w => !inA.has(w) && !ignored.has(w)),
  }
}
