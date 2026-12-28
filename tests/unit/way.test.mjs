import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { allWays, atlasOf, carried, checkAtlas, dailyWays, factsOf, wayBetween } from '../../src/core/way.mjs'
import { normalizeResult } from '../../src/core/normalize.mjs'
import { rawEdition } from '../fixtures/synthetic.mjs'

const c = (hits, n = 24) => ({ hits, n }), stone = (id, a, b) => ({ book: { id, slug: id, name: id }, a: c(a), b: c(b) })
const reader = (slug, elsewhere = 1) => ({ slug, text: slug, context: 'general', top: { book: { id: `t-${slug}`, slug: 't', name: 't' }, hits: 9, n: 24, elsewhere } })
const atlas = { asked: 5, readers: ['a', 'b', 'c', 'd'].map(s => reader(s)).concat(reader('lone', 0)), links: [
  { a: 'a', b: 'b', books: [stone('x', 5, 9), stone('y', 2, 2)] }, { a: 'b', b: 'd', books: [stone('z', 3, 3)] }, { a: 'a', b: 'c', books: [stone('v', 2, 9)] }, { a: 'c', b: 'd', books: [stone('w', 9, 9)] }] }

test('길: 가장 짧고, 길이가 같으면 약한 돌이 더 튼튼한 쪽', () => {
  const w = wayBetween(atlas, 'a', 'd'); assert.deepEqual(w.readers.map(r => r.slug), ['a', 'b', 'd']); assert.deepEqual(w.stones.map(s => s.book.id), ['x', 'z'])
})
test('길: 거꾸로 가면 앞사람과 뒷사람의 수도 바뀐다', () => {
  const w = wayBetween(atlas, 'b', 'a'); assert.deepEqual([w.stones[0].a.hits, w.stones[0].b.hits], [9, 5])
})
test('길: 닿지 않는 독자, 같은 독자, 없는 독자는 null', () => { for (const [x, y] of [['a', 'lone'], ['a', 'a'], ['a', 'none']]) assert.equal(wayBetween(atlas, x, y), null) })
test('사실: 이어진 독자, 가장 먼 길, 못 건넌 책, 빼면 멀어지는 책', () => {
  const f = factsOf(atlas); assert.deepEqual([f.readers, f.joined, f.within, f.pairs, f.apart, f.detour], [5, 4, 2, 10, 6, 2]); assert.deepEqual(f.stuck.map(r => r.slug), ['lone'])
  assert.ok(!f.keys.some(k => k.book.id === 'x'), '대신 놓을 책이 있으면 멀어지지 않는다'); assert.equal(f.keys.find(k => k.book.id === 'z').longer, 1)
})
test('사실: 무리가 둘로 나뉘면 가장 큰 무리만 이어졌다고 말한다', () => {
  const f = factsOf({ ...atlas, readers: [...atlas.readers, reader('p'), reader('q')], links: [...atlas.links, { a: 'p', b: 'q', books: [stone('u', 9, 9)] }] }); assert.equal(f.joined, 4); assert.equal(f.within, 2)
})
test('이어받은 말: 조사만 달라도 잇고, 한 글자나 우연은 세지 않는다', () => {
  assert.deepEqual(carried('첫 장면부터 볼까요', '장면 하나가 첫 문장'), ['장면']); assert.deepEqual(carried('이 책은', '이 책을'), []); assert.deepEqual(carried('사람이 온다', '사회가 온다면'), ['온다면'])
})
test('지도: 응답에서 따로 세어도 같고, 기준 미달은 거른다', () => {
  const raw = rawEdition('2026-12-27'), a = atlasOf(raw.map(r => normalizeResult(r, { slug: r.question.slug })), { min: 2 })
  assert.deepEqual(checkAtlas(a, { minHits: 2, minTrials: 8 }), []); assert.ok(a.links.length)
  const count = (slug, id) => raw.find(r => r.question.slug === slug).cells_4w.cells.filter(x => x.entity_id === id).reduce((n, x) => n + x.mentions, 0)
  for (const l of a.links) for (const s of l.books) assert.deepEqual([s.a.hits, s.b.hits], [count(l.a, s.book.id), count(l.b, s.book.id)])
  assert.ok(checkAtlas({ ...a, links: [{ ...a.links[0], books: [stone('q', 1, 5)] }] }, { minHits: 2, minTrials: 8 }).length); assert.ok(checkAtlas(undefined, {}).length)
})
test('날마다 다른 길, 같은 입력이면 같은 순서', () => { const a = dailyWays(atlas), key = w => w.readers.map(r => r.slug).join(); assert.equal(new Set(a.map(key)).size, a.length); assert.deepEqual(a.map(key), dailyWays(atlas).map(key)) })
test('공개한 판: 길의 모든 돌이 실제 이웃한 두 질문에 있다', { skip: !fs.existsSync('data/index.json') }, () => {
  for (const w of JSON.parse(fs.readFileSync('data/index.json')).editions) {
    const { atlas: a } = JSON.parse(fs.readFileSync(`data/editions/${w}.json`))
    for (const { way } of allWays(a)) way?.stones.forEach((s, i) => assert.ok(a.links.some(l => [l.a, l.b].includes(way.readers[i].slug) && [l.a, l.b].includes(way.readers[i + 1].slug) && l.books.some(b => b.book.id === s.book.id))))
  }
})
