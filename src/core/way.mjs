// @ts-check
// 책 징검다리: 두 질문에 모두 나온 책을 돌로 보고, 취향이 다른 두 독자 사이의 가장 짧은 길을 찾는다. 말바꿈의 자체 계산이다.
import { contextByKey, contextOf } from './contexts.mjs'
import { eligible, tallies } from './select.mjs'
import { words } from './text.mjs'

/**
 * @typedef {import('./normalize.mjs').Result} Result
 * @typedef {import('./normalize.mjs').Entity} Entity
 * @typedef {{ hits: number, n: number }} Count
 * @typedef {{ slug: string, text: string, context: string, top: { book: Entity, hits: number, n: number, elsewhere: number } | null }} Reader
 * @typedef {{ book: Entity, a: Count, b: Count }} Stone
 * @typedef {{ a: string, b: string, books: Stone[] }} Link
 * @typedef {{ asked: number, readers: Reader[], links: Link[] }} Atlas
 * @typedef {{ readers: Reader[], stones: Stone[] }} Way  stones[i]는 readers[i]와 readers[i+1]을 잇는다. a가 앞 독자다.
 */

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
/** @param {Stone} s */
const firm = s => Math.min(s.a.hits, s.b.hits) * 1000 + s.a.hits + s.b.hits
/** @param {Reader} r */
export const nameOf = r => contextByKey(r.context).short
/** @param {Reader} r */
export const labelOf = r => contextByKey(r.context).label

/** @param {Result[]} results @param {{ min: number, reject?: Set<string>, keep?: string[] }} o keep은 지난 판의 독자. 공유한 주소가 이어지도록 같은 부류에서 먼저 쓴다 @returns {Atlas} */
export function atlasOf(results, { min, reject, keep = [] }) {
  const seen = new Set()
  // 같은 부류의 독자는 한 질문만 쓴다. 지난 판의 질문, 짧고 넓게 물은 질문 순으로 고른다. 비슷한 질문끼리 이으면 길이 짧아 보이기 때문이다.
  const used = [...eligible(results, { min, reject })].sort((x, y) => Number(keep.includes(y.question.slug)) - Number(keep.includes(x.question.slug)) || x.question.text.length - y.question.text.length || byText(x.question.slug, y.question.slug)).filter(r => { const k = contextOf(r.question.text).key; return !seen.has(k) && seen.add(k) })
  const all = results.map(r => ({ slug: r.question.slug, t: tallies(r) }))
  const nodes = used.map(r => {
    const t = tallies(r)
    const books = r.entities.flatMap(e => { const v = t.get(e.id); return v && v.hits >= min ? [{ book: { id: e.id, slug: e.slug, name: e.name }, hits: v.hits, n: v.n }] : [] }).sort((x, y) => y.hits - x.hits || byText(x.book.id, y.book.id))
    const top = books[0]
    return { books, reader: { slug: r.question.slug, text: r.question.text, context: contextOf(r.question.text).key, top: top ? { ...top, elsewhere: all.filter(q => q.slug !== r.question.slug && (q.t.get(top.book.id)?.hits ?? 0) > 0).length } : null } }
  })
  /** @type {Link[]} */
  const links = []
  nodes.forEach((x, i) => nodes.slice(i + 1).forEach(y => {
    const books = x.books.flatMap(p => { const q = y.books.find(o => o.book.id === p.book.id); return q ? [{ book: p.book, a: { hits: p.hits, n: p.n }, b: { hits: q.hits, n: q.n } }] : [] })
    if (books.length) links.push({ a: x.reader.slug, b: y.reader.slug, books: books.sort((s, t) => firm(t) - firm(s) || byText(s.book.id, t.book.id)) })
  }))
  return { asked: results.length, readers: nodes.map(n => n.reader), links }
}

/** 지도에 나온 모든 책에 같은 처리를 한다. @param {Atlas} atlas @param {(b: Entity) => Entity} f @returns {Atlas} */
export const mapBooks = (atlas, f) => ({ ...atlas, readers: atlas.readers.map(r => ({ ...r, top: r.top && { ...r.top, book: f(r.top.book) } })), links: atlas.links.map(l => ({ ...l, books: l.books.map(s => ({ ...s, book: f(s.book) })) })) })
/** @param {Atlas} atlas */
export const atlasBooks = atlas => [...new Set([...atlas.links.flatMap(l => l.books.map(s => s.book.id)), ...atlas.readers.flatMap(r => (r.top ? [r.top.book.id] : []))])]

/** 한 독자에게서 한 걸음에 갈 수 있는 곳 @param {Atlas} atlas @param {string} slug @param {string} [without] */
function steps(atlas, slug, without) {
  return atlas.links.flatMap(l => {
    if (l.a !== slug && l.b !== slug) return []
    const stone = l.books.find(s => s.book.id !== without)
    if (!stone) return []
    return [l.a === slug ? { to: l.b, stone } : { to: l.a, stone: { book: stone.book, a: stone.b, b: stone.a } }]
  })
}

/** 가장 짧은 길. 길이가 같으면 가장 약한 돌이 더 튼튼한 쪽. 닿지 않으면 null. @param {Atlas} atlas @param {string} from @param {string} to @param {string} [without] @returns {Way | null} */
export function wayBetween(atlas, from, to, without) {
  const reader = new Map(atlas.readers.map(r => [r.slug, r]))
  const start = reader.get(from)
  if (!start || !reader.has(to) || from === to) return null
  /** @type {Way[]} */
  let front = [{ readers: [start], stones: [] }]
  const seen = new Set([from])
  while (front.length) {
    const next = front.flatMap(w => steps(atlas, w.readers[w.readers.length - 1].slug, without).filter(s => !seen.has(s.to)).map(s => ({ readers: [...w.readers, /** @type {Reader} */ (reader.get(s.to))], stones: [...w.stones, s.stone] })))
    /** @param {Way} w */
    const weakest = w => Math.min(...w.stones.map(firm))
    const done = next.filter(w => w.readers[w.readers.length - 1].slug === to).sort((x, y) => weakest(y) - weakest(x))
    if (done.length) return done[0]
    next.forEach(w => seen.add(w.readers[w.readers.length - 1].slug))
    front = next
  }
  return null
}

/** @param {Atlas} atlas @param {string} [without] @returns {{ from: string, to: string, way: Way | null }[]} 순서를 따지지 않은 모든 두 사람 */
export const allWays = (atlas, without) => atlas.readers.flatMap((x, i) => atlas.readers.slice(i + 1).map(y => ({ from: x.slug, to: y.slug, way: wayBetween(atlas, x.slug, y.slug, without) })))

/** 날마다 하나씩. 바로 이어지지 않는 두 사람을 먼저 쓴다. @param {Atlas} atlas @returns {Way[]} */
export function dailyWays(atlas) {
  const ways = allWays(atlas).flatMap(w => (w.way ? [w.way] : []))
  const far = ways.filter(w => w.stones.length > 1), pool = far.length >= 3 ? far : ways
  /** 튼튼한 길을 앞에 두되, 이어지는 날에 도착하는 사람이 되도록 겹치지 않게 @type {Way[]} */
  const out = []
  const left = [...pool].sort((x, y) => Math.min(...y.stones.map(firm)) - Math.min(...x.stones.map(firm)))
  while (left.length) {
    const last = out[out.length - 1]?.readers.map(r => r.slug) ?? []
    /** @param {Way} w */
    const overlap = w => Number(last.includes(w.readers[0].slug)) + Number(last.includes(w.readers[w.readers.length - 1].slug))
    let best = 0
    left.forEach((w, i) => { if (overlap(w) < overlap(left[best])) best = i })
    out.push(...left.splice(best, 1))
  }
  return out
}

/** @typedef {{ readers: number, joined: number, within: number, apart: number, detour: number, pairs: number, stuck: Reader[], keys: { book: Entity, longer: number }[] }} Facts */
/** @param {Atlas} atlas @returns {Facts} */
export function factsOf(atlas) {
  const ways = allWays(atlas), linked = ways.filter(w => w.way)
  // 독자가 여러 무리로 나뉠 수 있다. '어느 둘을 골라도'는 가장 큰 무리 안에서만 맞는 말이다.
  const groups = atlas.readers.map(r => [r.slug, ...linked.flatMap(w => (w.from === r.slug ? [w.to] : w.to === r.slug ? [w.from] : []))]).sort((x, y) => y.length - x.length)
  const main = new Set(groups[0] && groups[0].length > 1 ? groups[0] : [])
  const books = new Map(atlas.links.flatMap(l => l.books.map(s => /** @type {const} */ ([s.book.id, s.book]))))
  const length = new Map(linked.map(w => [`${w.from}|${w.to}`, w.way?.stones.length ?? 0]))
  const keys = [...books.values()].map(book => ({ book, longer: allWays(atlas, book.id).filter(w => length.has(`${w.from}|${w.to}`) && (w.way?.stones.length ?? Infinity) > (length.get(`${w.from}|${w.to}`) ?? 0)).length }))
  return {
    readers: atlas.readers.length, joined: main.size, within: Math.max(0, ...linked.filter(w => main.has(w.from) && main.has(w.to)).map(w => w.way?.stones.length ?? 0)), apart: ways.length - atlas.links.length, detour: linked.length - atlas.links.length, pairs: ways.length,
    stuck: atlas.readers.filter(r => r.top && r.top.elsewhere === 0).sort((x, y) => (y.top?.hits ?? 0) - (x.top?.hits ?? 0)),
    keys: keys.filter(k => k.longer > 0).sort((x, y) => y.longer - x.longer || byText(x.book.id, y.book.id)),
  }
}
/** 이 독자에게 건너올 수 있는 책들 @param {Atlas} atlas @param {string} slug @returns {{ book: Entity, hits: number, n: number }[]} */
export const doorsOf = (atlas, slug) => [...new Map(steps2(atlas, slug)).values()].sort((x, y) => y.hits - x.hits)
/** @param {Atlas} atlas @param {string} slug */
const steps2 = (atlas, slug) => atlas.links.filter(l => l.a === slug || l.b === slug).flatMap(l => l.books.map(s => /** @type {[string, { book: Entity, hits: number, n: number }]} */ ([s.book.id, { book: s.book, ...(l.a === slug ? s.a : s.b) }])))

/** 앞 문장에서 이어받은 말. 조사만 다른 말도 이어받은 것으로 본다. @param {string} before @param {string} after @returns {string[]} */
export function carried(before, after) {
  const prev = words(before)
  return words(after).filter(w => prev.some(p => { let i = 0; while (i < Math.min(p.length, w.length) && p[i] === w[i]) i++; return i >= 2 && Math.min(p.length, w.length) - i <= 2 }))
}

/** @param {number} n */
export const kwon = n => `${['영', '한', '두', '세', '네', '다섯'][n] ?? n}\u00a0권`

/** 지도 검사 @param {Atlas | undefined} atlas @param {{ minHits: number, minTrials: number }} rule @returns {string[]} */
export function checkAtlas(atlas, rule) {
  if (!atlas || !Array.isArray(atlas.readers) || !Array.isArray(atlas.links)) return ['징검다리 지도가 없습니다']
  const slugs = new Set(atlas.readers.map(r => r.slug)), bad = []
  if (slugs.size !== atlas.readers.length) bad.push('징검다리: 같은 질문이 두 번 있습니다')
  for (const l of atlas.links) {
    if (!slugs.has(l.a) || !slugs.has(l.b) || l.a === l.b) bad.push(`징검다리: ${l.a}와 ${l.b}를 이을 수 없습니다`)
    for (const s of l.books) if (!s.book.name || !s.book.slug || [s.a, s.b].some(c => !(c.hits >= rule.minHits && c.hits <= c.n && c.n >= rule.minTrials))) bad.push(`징검다리: ${s.book.name}의 언급 수가 기준과 맞지 않습니다`)
  }
  return bad
}
