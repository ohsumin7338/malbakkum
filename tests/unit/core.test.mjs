import test from 'node:test'
import assert from 'node:assert/strict'
import { fold, segments, words } from '../../src/core/text.mjs'
import { overlap } from '../../src/core/engine.mjs'
import { CONTEXTS, contextOf, excludeReason, looksLikeBook, titleOf, typeIsNotBook } from '../../src/core/contexts.mjs'
import { normalizeResult, oneEdition, SchemaError } from '../../src/core/normalize.mjs'
import { eligible, openerOf, pickRounds, sameIntent, selectPairs } from '../../src/core/select.mjs'
import { checkEdition } from '../../src/core/edition.mjs'
import { rawEdition, rawResult } from '../fixtures/synthetic.mjs'
import { syntheticEdition } from '../../scripts/rehearsal-data.mjs'

const W = '2026-12-27'
const norm = r => normalizeResult(r, { slug: r.question.slug, week: W })
const raw = () => rawResult('test-x', '[가상] 입문 책', { t1: 15, t2: 9, t3: 6 }, W)
const results = () => rawEdition(W).map(norm)

test('접기: 원문과 구두점, 순서를 보존한다', () => {
  const s = '오늘, 한 권!  오늘 <b>x</b>'
  assert.equal(segments(s).map(x => x.text).join(''), s)
  const f = fold(s, '오늘. 한 문장')
  assert.equal(f.a.map(x => x.text).join(''), s)
  assert.deepEqual(f.same, overlap(s, '오늘. 한 문장').same)
  assert.deepEqual(f.onlyB, ['문장'])
})
test('접기: 띄어쓰기가 다르면 다른 어절이다', () => assert.deepEqual(fold('한권 읽기', '한 권 읽기').same, ['읽기']))
test('접기: 자모가 분리된 입력(NFD)도 같은 말로 센다', () => assert.equal(fold('이야기'.normalize('NFD'), '이야기').same.length, 1))
test('접기: 같은 문장이면 고유 어절이 없다', () => { const f = fold('이 책 좋아요', '이 책 좋아요'); assert.equal(f.onlyA.length + f.onlyB.length, 0) })
test('접기: 책 제목은 조사가 붙어도 따로 뺀다', () => {
  const f = fold('아몬드는 짧다', '아몬드를 천천히', { ignoreTitle: '아몬드' })
  assert.deepEqual([f.same, f.onlyA, f.onlyB], [[], ['짧다'], ['천천히']])
})
test('접기: 빈 문장과 구두점뿐인 문장은 null', () => { assert.equal(fold('', '가'), null); assert.equal(fold('...', '가'), null) })
test('어절은 중복 없이 나온 순서대로', () => assert.deepEqual(words('가 나 가'), ['가', '나']))

test('청중 규칙: 목적이 장르보다 먼저다', () => {
  assert.equal(contextOf('인간관계에 도움 되는 소설').key, 'relationship')
  assert.equal(contextOf('독서 입문자에게 좋은 책').key, 'beginner')
  assert.equal(contextOf('아이디어가 필요할 때').key, 'general')
  assert.equal(contextOf('역대 가장 사랑받는 책').key, 'general')
})
test('예문은 여섯 상황 이상, 서로 다르다', () => {
  const o = CONTEXTS.map(c => c.opener).filter(Boolean)
  assert.ok(o.length >= 6); assert.equal(new Set(o).size, o.length)
})
test('질문 제외 규칙과 이유', () => {
  const q = { text: '좋은 소설 추천', status: 'active', intent: 'best', gate: { published: true } }
  assert.equal(excludeReason(q), null)
  for (const bad of [{ status: 'retired' }, { region_id: 'seoul' }, { gate: { published: false } }, { intent: 'compare' }, { text: '한국 최고의 작가는?' }, { text: '전자책 앱 추천' }, { text: '『아몬드』와 비슷한 책' }]) assert.ok(excludeReason({ ...q, ...bad }), JSON.stringify(bad))
})
test('책이 아닌 이름과 종류를 거른다', () => {
  assert.ok(looksLikeBook('불편한 편의점')); assert.ok(!looksLikeBook('어떤출판사')); assert.ok(!looksLikeBook('어떤 시리즈'))
  assert.ok(typeIsNotBook('person')); assert.ok(!typeIsNotBook('product')); assert.ok(!typeIsNotBook(''))
})

test('정규화: 손상된 응답은 고치지 않고 거절한다', () => {
  const broken = {
    중복셀: r => r.cells_4w.cells.push({ ...r.cells_4w.cells[0] }),
    언급초과: r => { r.cells_4w.cells[0].mentions = 9 },
    소수: r => { r.cells_4w.cells[0].trials = 1.5 },
    다른주: r => { r.week_start = '2026-12-20' },
    일요일아님: r => { r.cells_4w.from_week = '2026-12-07' },
    구간역전: r => { r.cells_4w.from_week = '2027-01-03' },
    이름없음: r => { r.entities[0].name = '' },
    다른질문: r => { r.question.slug = 'other' },
    셀없음: r => { delete r.cells_4w.cells },
  }
  for (const [name, f] of Object.entries(broken)) { const r = raw(); f(r); assert.throws(() => normalizeResult(r, { slug: 'test-x', week: W }), SchemaError, name) }
  for (const v of [null, [], 'x', 3]) assert.throws(() => normalizeResult(v, { slug: 'x' }), SchemaError)
})
test('정규화: 0회 시행과 id 없는 셀은 세지 않고 기록한다', () => {
  const r = raw(); r.cells_4w.cells[0].trials = 0; r.cells_4w.cells[0].mentions = 0; r.cells_4w.cells.push({ entity_id: 'ghost', model_id: 'test-m1', trials: 4, mentions: 1 })
  assert.deepEqual(norm(r).dropped, { zeroTrials: 1, unknownEntity: 1 })
})
test('다른 구간의 응답은 섞지 않는다', () => {
  const rs = results(); rs[0] = { ...rs[0], cells_4w: { ...rs[0].cells_4w, from_week: '2026-12-13' } }
  const { kept, dropped } = oneEdition(rs)
  assert.equal(kept.length, 5); assert.deepEqual(dropped, ['test-beginner'])
})

test('시행 8회 경계: 7은 빠지고 8은 남는다', () => {
  const make = n => { const r = norm(rawResult('q', '[가상] 입문', { t1: 4, t2: 4, t3: 4, t4: 4 }, W)); r.cells_4w.cells = r.cells_4w.cells.filter(c => c.entity_id !== 't1').concat({ entity_id: 't1', model_id: 'test-m1', trials: n, mentions: 4 }); return r }
  assert.ok(!eligible([make(7)], { min: 2 })[0].entities.some(e => e.id === 't1'))
  assert.ok(eligible([make(8)], { min: 2 })[0].entities.some(e => e.id === 't1'))
})
test('언급 2회 경계와 질문당 3권', () => {
  assert.equal(eligible([norm(rawResult('q', '입문', { t1: 2, t2: 2, t3: 1 }, W))], { min: 2 }).length, 0)
  assert.equal(eligible([norm(rawResult('q', '입문', { t1: 2, t2: 2, t3: 2 }, W))], { min: 2 }).length, 1)
})
test('이름이 같고 id가 다른 책은 합치지 않고 뺀다', () => {
  const rs = results(); rs[1].entities.find(e => e.id === 't4').name = '가상의 우산 가게'
  assert.ok(!selectPairs(rs).pairs.some(p => ['t1', 't4'].includes(p.book.id)))
})
test('같은 뜻의 질문은 짝이 되지 않는다', () => {
  assert.ok(sameIntent('독서 입문 책 추천', '책을 처음 읽는 사람에게 좋은 책')); assert.ok(!sameIntent('독서 입문 책 추천', '인간관계 책 추천'))
})
test('셀이 빠진 짝은 뒤로 밀리고, 다른 쪽 셀이 없으면 0이 아니라 없음이다', () => {
  const rs = results(); const b = rs[1]
  b.cells_4w.cells = b.cells_4w.cells.filter(c => !(c.entity_id === 't1' && c.model_id === 'test-m6'))
  const { pairs } = selectPairs(rs)
  const i = pairs.findIndex(p => p.book.id === 't1' && p.b.slug === 'test-relationship')
  assert.equal(pairs[i].complete, false); assert.ok(pairs.slice(0, i).every(p => p.complete)); assert.equal(pairs[0].complete, true)
  const p = selectPairs(results()).pairs.find(p => p.neighborA && p.neighborA.other === null)
  assert.ok(p)
})
test('탐색 기준에서도 양쪽 모두 1회면 버린다', () => {
  const a = norm(rawResult('a', '입문 책', { t1: 1, t2: 3, t3: 3 }, W)), b = norm(rawResult('b', '인간관계 책', { t1: 1, t4: 3, t5: 3 }, W))
  const r = selectPairs([a, b], { min: 1 }); assert.equal(r.pairs.length, 0); assert.equal(r.skipped['양쪽 모두 1회 언급'], 1)
})
test('선별은 입력 순서와 무관하다', () => assert.deepEqual(selectPairs(results()).pairs, selectPairs(results().reverse()).pairs))
test('라운드는 책도 질문도 겹치지 않고, 모자라면 채우지 않는다', () => {
  const { pairs } = selectPairs(results()); const r = pickRounds(pairs)
  assert.equal(new Set(r.map(p => p.book.id)).size, r.length); assert.equal(new Set(r.flatMap(p => [p.a.slug, p.b.slug])).size, r.length * 2)
  assert.equal(pickRounds(pairs.slice(0, 1)).length, 1); assert.equal(pickRounds([]).length, 0)
})
test('첫 문제의 정답 쪽은 실제 질문 상황의 예문이다', () => {
  for (const p of selectPairs(results()).pairs) { const o = openerOf(p); if (o) assert.equal(CONTEXTS.find(c => c.key === p[o.side].context).opener, o.line) }
})
test('판 검사: 정상 판은 통과, 손댄 판은 거절', () => {
  const e = syntheticEdition(W); assert.deepEqual(checkEdition(e), [])
  const x = structuredClone(e); x.pairs[0].a.hits = 99; assert.ok(checkEdition(x).length)
  const y = structuredClone(e); y.pairs[0].union++; assert.ok(checkEdition(y).length)
  assert.ok(checkEdition({ ...e, pairs: [] }).length); assert.ok(checkEdition(null).length)
})

test('실측에서 나온 질문: 과목 입문과 독서 입문을 구분한다', () => {
  assert.equal(contextOf('심리학 입문서로 좋은 책 추천해 줘').key, 'psychology')
  assert.equal(contextOf('책 잘 안 읽는 사람도 술술 읽히는 책 추천해 줘').key, 'beginner')
  const q = { status: 'active', intent: 'best', gate: { published: true } }
  assert.equal(excludeReason({ ...q, text: '한국 작가 창작 그림책 추천해 줘' }), null)
  assert.equal(excludeReason({ ...q, text: '노벨문학상 받은 작가 작품 중에 읽을 만한 거 추천해 줘' }), null)
  assert.ok(excludeReason({ ...q, text: '독자들이 가장 사랑하는 로맨스 작가는?' }))
})
test('책 제목 표기 꼬리를 뗀다', () => {
  for (const [a, b] of [['아몬드 (소설)', '아몬드'], ['《강아지 똥》', '강아지 똥'], ['《그릿 (GRIT)》', '그릿 (GRIT)'], ['총, 균, 쇠', '총, 균, 쇠'], ['(소설)', '(소설)']]) assert.equal(titleOf(a), b)
})
