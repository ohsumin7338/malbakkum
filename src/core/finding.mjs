// @ts-check
// 같은 책을 어느 AI가 어느 독자에게 권했는지 비교해 한 문장으로 말한다. 말바꿈의 자체 계산이다.

/**
 * @typedef {import('./select.mjs').Pair} Pair
 * @typedef {import('./select.mjs').Side} Side
 * @typedef {{ kind: 'solo' | 'camps' | 'rare', side: 'a' | 'b' | null, lead: string, detail: string, power: number }} Finding
 */

const COUNT = ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
/** @param {number} n */
const count = n => `${COUNT[n] ?? n} 곳`

/** 받침에 맞춰 조사를 고른다. 한글로 끝나지 않으면 둘 다 적는다. @param {string} word @param {'을' | '은' | '이'} kind */
export function josa(word, kind) {
  const pair = { 을: ['을', '를'], 은: ['은', '는'], 이: ['이', '가'] }[kind]
  const last = word.replace(/[^\p{L}\p{N}]+$/u, '').at(-1) ?? ''
  const code = last.charCodeAt(0) - 0xac00
  if (code >= 0 && code < 11172) return code % 28 ? pair[0] : pair[1]
  if (/\d/.test(last)) return '013678'.includes(last) ? pair[0] : pair[1]
  return `${pair[0]}(${pair[1]})`
}

/** 'openai/gpt-6-luna' → 'GPT 6 Luna' @param {string} id */
export function modelName(id) {
  return (id.split('/').at(-1) ?? id).split('-').map(w => (/^(gpt|ai)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')
}
/** @param {string[]} ids */
const names = ids => ids.map(modelName).join(', ')

/** @param {Pair} p @returns {Finding} */
export function findingOf(p) {
  const title = `‘${p.book.name}’\u2060`
  /** @param {Side} s */
  const yes = s => s.byModel.filter(m => m.hits > 0)
  const A = yes(p.a), B = yes(p.b), total = p.a.byModel.length
  if (p.complete && total >= 4 && A.length && B.length) {
    if (!A.some(m => B.some(x => x.model === m.model))) {
      return { kind: 'camps', side: null, lead: `독자가 바뀌자 ${title}${josa(p.book.name, '을')} 권한 AI가 하나도 겹치지 않았습니다`,
        detail: `“${p.a.text}”\u2060에는 ${names(A.map(m => m.model))}, “${p.b.text}”\u2060에는 ${names(B.map(m => m.model))}만 이 책을 답했습니다.`, power: 10 + A.length + B.length }
    }
    const solo = /** @type {const} */ (['a', 'b']).map(side => ({ side, s: p[side], on: yes(p[side]) }))
      .filter(x => x.on.length === 1 && x.on[0].hits * 4 >= x.on[0].n * 3)
      .sort((x, y) => y.on[0].hits / y.on[0].n - x.on[0].hits / x.on[0].n)[0]
    if (solo) {
      const m = solo.on[0], rest = solo.s.n - m.n
      return { kind: 'solo', side: solo.side, lead: `“${solo.s.text}”\u2060에 ${title}${josa(p.book.name, '을')} 답한 AI는 ${count(total)} 중 한 곳뿐입니다`,
        detail: `${modelName(m.model)}만 ${m.n}번 중 ${m.hits}번 이 책을 답했습니다. 나머지 ${count(total - 1)}은 ${rest}번 동안 한 번도 답하지 않았습니다.`, power: (m.hits / m.n) * 12 + yes(p[solo.side === 'a' ? 'b' : 'a']).length }
    }
  }
  return { kind: 'rare', side: null, lead: `두 질문에 나온 책 ${p.union}권 중 겹친 책은 ${p.common}권뿐입니다`, detail: `${title}${josa(p.book.name, '은')} 그중 한 권입니다. 각 질문에서 두 번 이상 나온 책만 셌습니다.`, power: 0 }
}

/** 한국 시간으로 며칠째인가 @param {number} ms */
export const kstDay = ms => Math.floor((ms + 9 * 3600e3) / 864e5)

/** 날마다 돌아가는 문제들. 발견이 있는 문제를 먼저 쓴다. @param {Pair[]} pairs @returns {Pair[]} */
export function dailyPool(pairs) {
  const strong = pairs.filter(p => findingOf(p).kind !== 'rare')
  const pool = strong.length >= 3 ? strong : pairs, seen = new Set()
  // 한 주에 같은 책이 되도록 겹치지 않게, 처음 나오는 책을 앞에 둔다.
  const fresh = pool.filter(p => !seen.has(p.book.id) && seen.add(p.book.id))
  return [...fresh, ...pool.filter(p => !fresh.includes(p))]
}
/** 갈림이 뚜렷한 순서 @param {Pair[]} pairs @returns {Pair[]} */
export const byPower = pairs => pairs.filter(p => findingOf(p).kind !== 'rare').sort((x, y) => findingOf(y).power - findingOf(x).power)
/** @param {Pair[]} pairs @param {number} day @returns {Pair} */
export const dailyPair = (pairs, day) => { const pool = dailyPool(pairs); return pool[((day % pool.length) + pool.length) % pool.length] }
