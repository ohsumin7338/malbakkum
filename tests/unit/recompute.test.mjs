// 화면에 나가는 숫자를 엔진을 쓰지 않고 셀에서 다시 센다.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { rawEdition } from '../fixtures/synthetic.mjs'
import { syntheticEdition } from '../../scripts/rehearsal-data.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const sum = (r, id, k) => { let s = 0; for (const c of r.cells_4w.cells) if (c.entity_id === id) s += c[k]; return s }
const has = (r, id) => r.cells_4w.cells.some(c => c.entity_id === id && c.trials > 0)

function recheck(edition, bySlug, exactSets) {
  for (const p of edition.pairs) {
    const A = bySlug.get(p.a.slug), B = bySlug.get(p.b.slug)
    assert.ok(A && B, `${p.id}: 원자료가 없습니다`)
    assert.equal(A.week_start, B.week_start)
    for (const [s, r] of [[p.a, A], [p.b, B]]) assert.deepEqual([s.hits, s.n, s.text], [sum(r, p.book.id, 'mentions'), sum(r, p.book.id, 'trials'), r.question.text])
    for (const [n, mine, theirs] of [[p.neighborA, A, B], [p.neighborB, B, A]]) {
      if (!n) continue
      assert.deepEqual([n.hits, n.n], [sum(mine, n.book.id, 'mentions'), sum(mine, n.book.id, 'trials')])
      assert.deepEqual(n.other, has(theirs, n.book.id) ? { hits: sum(theirs, n.book.id, 'mentions'), n: sum(theirs, n.book.id, 'trials') } : null)
    }
    if (exactSets) {
      const set = r => r.entities.map(e => e.id).filter(id => sum(r, id, 'trials') >= edition.rule.minTrials && sum(r, id, 'mentions') >= edition.rule.minHits)
      const a = set(A), b = set(B)
      assert.equal(p.common, a.filter(x => b.includes(x)).length); assert.equal(p.union, [...new Set([...a, ...b])].length)
    }
  }
}
test('가상 판: 분자, 분모, 교집합, 합집합을 따로 계산해도 같다', () => {
  recheck(syntheticEdition('2026-12-27'), new Map(rawEdition('2026-12-27').map(r => [r.question.slug, r])), true)
})
const latest = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'data/index.json'), 'utf8')).editions[0] } catch { return null } })()
const cache = latest && path.join(root, '.cache/genrank', latest)
test('실측 판: 받아 둔 응답에서 다시 계산해도 같다', { skip: !(cache && fs.existsSync(cache)) && '실측 자료가 이 컴퓨터에 없음' }, () => {
  const rows = fs.readdirSync(cache).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(cache, f), 'utf8')))
  // 실측은 동명, 비도서 제외가 더해지므로 집합 크기는 판 검사(validate)가 확인한다.
  const e = JSON.parse(fs.readFileSync(path.join(root, `data/editions/${latest}.json`), 'utf8')), raw = new Map(rows.map(r => [r.question.slug, r])), both = (a, b) => raw.has(a) && raw.has(b)
  // 이 컴퓨터에 원자료가 있는 질문만 센다. 동기화를 실행한 곳에는 모두 있다.
  const pairs = e.pairs.filter(p => both(p.a.slug, p.b.slug)), links = e.atlas.links.filter(l => both(l.a, l.b)); assert.ok(pairs.length && links.length)
  recheck({ ...e, pairs }, raw, false)
  for (const l of links) for (const s of l.books) for (const [c, slug] of [[s.a, l.a], [s.b, l.b]]) assert.deepEqual([c.hits, c.n], [sum(raw.get(slug), s.book.id, 'mentions'), sum(raw.get(slug), s.book.id, 'trials')])
  for (const r of e.atlas.readers) if (r.top && raw.has(r.slug)) assert.equal(r.top.hits, sum(raw.get(r.slug), r.top.book.id, 'mentions'))
})
