// @ts-check
import { rounds } from './engine.mjs'
import { contextOf, contextByKey, looksLikeBook, titleOf } from './contexts.mjs'
import { findingOf } from './finding.mjs'
import { words } from './text.mjs'

/**
 * @typedef {import('./normalize.mjs').Result} Result
 * @typedef {import('./normalize.mjs').Entity} Entity
 * @typedef {{ hits: number, n: number, models: string[] }} Tally
 * @typedef {{ slug: string, text: string, context: string, hits: number, n: number, models: number, books: number, seen: number, byModel: { model: string, hits: number, n: number }[] }} Side
 * @typedef {{ book: Entity, hits: number, n: number, other: { hits: number, n: number } | null }} Neighbor
 * @typedef {{ id: string, book: Entity, a: Side, b: Side, common: number, union: number, complete: boolean, neighborA: Neighbor | null, neighborB: Neighbor | null }} Pair
 */

export const MIN_HITS = 2
export const MIN_TRIALS = 8
export const MIN_BOOKS = 3
export const MAX_PAIRS = 18

/** @param {string} s */
const nameKey = s => titleOf(s.normalize('NFC')).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

/** @param {Result} r @returns {Map<string, Tally>} 책별 유효 셀 합계 */
export function tallies(r) {
  /** @type {Map<string, Tally>} */
  const out = new Map()
  for (const c of r.cells_4w.cells) {
    if (!c.trials) continue
    const t = out.get(c.entity_id) ?? { hits: 0, n: 0, models: [] }
    t.hits += c.mentions; t.n += c.trials; t.models.push(c.model_id)
    out.set(c.entity_id, t)
  }
  return out
}

/** 이름은 같은데 id가 다른 작품. 어느 쪽인지 알 수 없으므로 합치지 않고 뺀다. @param {Result[]} results @returns {Set<string>} */
export function ambiguousIds(results) {
  /** @type {Map<string, Set<string>>} */
  const ids = new Map()
  for (const r of results) for (const e of r.entities) ids.set(nameKey(e.name), (ids.get(nameKey(e.name)) ?? new Set()).add(e.id))
  return new Set([...ids.values()].filter(s => s.size > 1).flatMap(s => [...s]))
}

/**
 * 엔진에 넣기 전 거르기: 시행 8회, 책으로 볼 수 있는 이름, 동명 제외, 질문당 3권.
 * @param {Result[]} results @param {{ min: number, minTrials?: number, reject?: Set<string> }} o
 * @returns {Result[]}
 */
export function eligible(results, { min, minTrials = MIN_TRIALS, reject = new Set() }) {
  const ambiguous = ambiguousIds(results)
  return results.flatMap(r => {
    const t = tallies(r)
    const ok = new Set(r.entities.filter(e => {
      const v = t.get(e.id)
      return v && v.n >= minTrials && !ambiguous.has(e.id) && !reject.has(e.id) && looksLikeBook(e.name)
    }).map(e => e.id))
    if ([...ok].filter(id => (t.get(id)?.hits ?? 0) >= min).length < MIN_BOOKS) return []
    return [{ ...r, entities: r.entities.filter(e => ok.has(e.id)), cells_4w: { ...r.cells_4w, cells: r.cells_4w.cells.filter(c => ok.has(c.entity_id)) } }]
  })
}

const FILLER = new Set(['책', '책은', '책을', '책이', '추천', '추천해줘', '추천해', '추천할', '만한', '좋은', '가장', '뭐야', '뭐가', '있어', '무엇인가요', '알려줘', '어떤', '한국에서', '읽을', '읽기'])

/** 같은 뜻을 말만 바꿔 물은 질문인가. @param {string} a @param {string} b */
export function sameIntent(a, b) {
  if (contextOf(a).key === contextOf(b).key) return true
  const x = words(a).filter(w => !FILLER.has(w)), y = words(b).filter(w => !FILLER.has(w))
  const both = x.filter(w => y.includes(w)).length
  return both > 0 && both / new Set([...x, ...y]).size >= 0.6
}

/** 결정적인 짧은 식별자(FNV-1a 두 번). @param {string} s */
export function shortId(s) {
  /** @param {number} h */
  const run = h => { for (const ch of new TextEncoder().encode(s)) { h ^= ch; h = Math.imul(h, 0x01000193) >>> 0 } return h.toString(36).padStart(7, '0') }
  return run(0x811c9dc5).slice(-6) + run(0x9747b28c).slice(-4)
}

/**
 * 한쪽 집합에만 있는 책 가운데 한 권. 셀이 모두 있는 책, 언급이 많은 책, id 순.
 * @param {Result} mine @param {Result} theirsRaw @param {Set<string>} theirBooks @param {number} min @param {number} modelCount
 * @returns {Neighbor | null}
 */
function neighbor(mine, theirsRaw, theirBooks, min, modelCount) {
  const t = tallies(mine), o = tallies(theirsRaw)
  const best = mine.entities.flatMap(book => {
    const v = t.get(book.id)
    return v && v.hits >= min && !theirBooks.has(book.id) ? [{ book, v }] : []
  }).sort((p, q) => Number(q.v.models.length === modelCount) - Number(p.v.models.length === modelCount) || q.v.hits - p.v.hits || byText(p.book.id, q.book.id))[0]
  if (!best) return null
  const other = o.get(best.book.id)
  return { book: { ...best.book, name: titleOf(best.book.name) }, hits: best.v.hits, n: best.v.n, other: other ? { hits: other.hits, n: other.n } : null }
}

/**
 * @param {Result[]} results 한 판의 정규화된 결과
 * @param {{ min?: number, reject?: Set<string>, limit?: number }} [o]
 * @returns {{ pairs: Pair[], considered: number, skipped: Record<string, number> }}
 */
export function selectPairs(results, { min = MIN_HITS, reject = new Set(), limit = MAX_PAIRS } = {}) {
  const pool = eligible(results, { min, reject })
  const clean = new Map(pool.map(r => [r.question.slug, r]))
  const raw = new Map(results.map(r => [r.question.slug, r]))
  /** @type {Record<string, number>} */
  const skipped = {}
  /** @param {string} why */
  const skip = why => { skipped[why] = (skipped[why] ?? 0) + 1 }
  /** @param {Result} r */
  const bookSet = r => new Set([...tallies(r)].filter(([, v]) => v.hits >= min).map(([id]) => id))
  /** @param {Result} r */
  const modelSet = r => new Set(r.cells_4w.cells.filter(c => c.trials > 0).map(c => c.model_id))

  const candidates = rounds(pool, min)
  /** @type {Pair[]} */
  const all = []
  for (const c of candidates) {
    const [sa, sb] = [c.a, c.b].sort(byText)
    const A = clean.get(sa), B = clean.get(sb), rawA = raw.get(sa), rawB = raw.get(sb)
    if (!A || !B || !rawA || !rawB) continue
    if (sameIntent(A.question.text, B.question.text)) { skip('같은 뜻의 질문'); continue }
    const ta = tallies(A).get(c.id), tb = tallies(B).get(c.id), book = A.entities.find(e => e.id === c.id)
    if (!ta || !tb || !book) continue
    if (ta.hits < 2 && tb.hits < 2) { skip('양쪽 모두 1회 언급'); continue }
    const ma = modelSet(rawA), mb = modelSet(rawB)
    const models = new Set([...ma, ...mb])
    const setA = bookSet(A), setB = bookSet(B)
    /** @param {Result} r @param {Tally} t @param {Set<string>} books @returns {Side} */
    const side = (r, t, books) => ({ slug: r.question.slug, text: r.question.text, context: contextOf(r.question.text).key, hits: t.hits, n: t.n, models: t.models.length, books: books.size, seen: tallies(r === A ? rawA : rawB).size,
      byModel: r.cells_4w.cells.filter(x => x.entity_id === c.id && x.trials > 0).map(x => ({ model: x.model_id, hits: x.mentions, n: x.trials })).sort((x, y) => byText(x.model, y.model)) })
    all.push({
      id: shortId([c.id, sa, sb].join('|')), book: { ...book, name: titleOf(book.name) }, a: side(A, ta, setA), b: side(B, tb, setB), common: c.common, union: c.union,
      complete: ma.size === mb.size && ta.models.length === models.size && tb.models.length === models.size,
      neighborA: neighbor(A, rawB, setB, min, ma.size), neighborB: neighbor(B, rawA, setA, min, mb.size),
    })
  }
  all.sort(comparePairs)

  // 같은 책, 같은 질문 짝이 목록을 채우지 않게 한다.
  /** @type {Map<string, number>} */
  const used = new Map()
  /** @type {Pair[]} */
  const pairs = []
  for (const p of all) {
    const keys = [`b:${p.book.id}`, `q:${p.a.slug}|${p.b.slug}`]
    if (keys.some(k => (used.get(k) ?? 0) >= 2)) { skip('같은 책이나 질문 짝이 이미 두 번'); continue }
    if (pairs.length >= limit) { skip('판당 게재 한도'); continue }
    keys.forEach(k => used.set(k, (used.get(k) ?? 0) + 1))
    pairs.push(p)
  }
  return { pairs, considered: candidates.length, skipped }
}

/** @param {Pair} p */
function weight(p) {
  return [
    Number(p.complete),
    Number(!!p.neighborA && !!p.neighborB),
    Number(contextByKey(p.a.context).opener !== null) + Number(contextByKey(p.b.context).opener !== null),
    Number(findingOf(p).kind !== 'rare'),
    Number(!!contextByKey(p.a.context).situation) + Number(!!contextByKey(p.b.context).situation),
    Number(/[가-힣]/.test(p.book.name)) + Number(p.book.name.length <= 16) + Number(p.a.text.length <= 45) + Number(p.b.text.length <= 45),
    Math.min(p.a.hits, p.b.hits, 3),
    p.a.hits + p.b.hits,
    1 - p.common / p.union,
  ]
}

/** 엔진은 목록 차이를 먼저 보지만, 여기서는 근거가 온전한 짝을 먼저 보인다(DECISIONS.md 6). @param {Pair} p @param {Pair} q */
export function comparePairs(p, q) {
  const x = weight(p), y = weight(q)
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return y[i] - x[i]
  return byText(p.id, q.id)
}

/** 첫 문제: 예문을 어느 쪽에 붙일지 짝의 id로 정한다. @param {Pair} p @returns {{ side: 'a' | 'b', line: string } | null} */
export function openerOf(p) {
  const a = contextByKey(p.a.context).opener, b = contextByKey(p.b.context).opener
  const first = p.id.charCodeAt(p.id.length - 1) % 2 === 0
  if (a && (first || !b)) return { side: 'a', line: a }
  if (b) return { side: 'b', line: b }
  return null
}

/**
 * 책도 질문도 겹치지 않는 라운드를 최대 세 개. 모자라면 모자란 대로 둔다.
 * @param {Pair[]} pairs @param {() => number} [random] @returns {Pair[]}
 */
export function pickRounds(pairs, random) {
  const pool = [...pairs]
  if (random) for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
  /** @type {Pair[]} */
  let best = []
  for (let s = 0; s < pool.length && best.length < 3; s++) {
    /** @type {Pair[]} */
    const out = []
    const used = new Set()
    for (const p of [...pool.slice(s), ...pool.slice(0, s)]) {
      const keys = [p.book.id, p.a.slug, p.b.slug]
      if (out.length < 3 && !keys.some(k => used.has(k))) { out.push(p); keys.forEach(k => used.add(k)) }
    }
    if (out.length > best.length) best = out
  }
  return best
}

/**
 * 판 전체에서 AI들이 얼마나 갈렸는지 센다. 책 이름은 공개하지 않고 수만 남긴다.
 * @param {Result[]} results @returns {{ books: number, oneQuestion: number, questions: { slug: string, text: string, books: number, all: number, single: number }[] }}
 */
export function summarize(results) {
  /** @type {Map<string, number>} */
  const where = new Map()
  const questions = results.map(r => {
    const models = new Set(r.cells_4w.cells.map(c => c.model_id)).size
    /** @type {Map<string, number>} */
    const by = new Map()
    for (const c of r.cells_4w.cells) if (c.mentions > 0) by.set(c.entity_id, (by.get(c.entity_id) ?? 0) + 1)
    for (const id of by.keys()) where.set(id, (where.get(id) ?? 0) + 1)
    const n = [...by.values()]
    return { slug: r.question.slug, text: r.question.text, books: n.length, all: n.filter(x => x === models).length, single: n.filter(x => x === 1).length }
  }).sort((a, b) => b.books - a.books || byText(a.slug, b.slug))
  return { books: where.size, oneQuestion: [...where.values()].filter(n => n === 1).length, questions }
}
