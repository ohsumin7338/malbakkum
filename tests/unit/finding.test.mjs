import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyPair, dailyPool, findingOf, josa, kstDay, modelName } from '../../src/core/finding.mjs'
import { calendar } from '../../src/core/calendar.mjs'
import { summarize } from '../../src/core/select.mjs'
import { normalizeResult } from '../../src/core/normalize.mjs'
import { rawEdition } from '../fixtures/synthetic.mjs'
import { syntheticEdition } from '../../scripts/rehearsal-data.mjs'

const by = (...h) => h.map((hits, i) => ({ model: `x/m-${i}`, hits, n: 4 }))
const pair = (a, b, more = {}) => ({ book: { id: 't', slug: 't', name: '빈 의자' }, a: { text: '질문가', n: a.length * 4, byModel: by(...a) }, b: { text: '질문나', n: b.length * 4, byModel: by(...b) }, common: 1, union: 9, complete: true, ...more })

test('발견: 한 AI만 거듭 답했고 나머지는 0번', () => {
  const f = findingOf(pair([4, 0, 0, 0, 0, 0], [4, 3, 1, 0, 0, 0])); assert.equal(f.kind, 'solo'); assert.equal(f.side, 'a')
  assert.match(f.lead, /여섯 곳 중 한 곳뿐/); assert.match(f.detail, /M 0만 4번 중 4번.*나머지 다섯 곳은 20번/)
})
test('발견: 두 독자에게 답한 AI가 전혀 겹치지 않음', () => assert.equal(findingOf(pair([2, 0, 0, 0], [0, 4, 1, 0])).kind, 'camps'))
test('발견: 한 번뿐이거나 집계가 빠졌으면 발견이라 하지 않는다', () => {
  assert.equal(findingOf(pair([1, 0, 0, 0], [3, 2, 0, 0])).kind, 'rare'); assert.equal(findingOf(pair([4, 0, 0, 0], [4, 1, 0, 0], { complete: false })).kind, 'rare')
})
test('조사와 AI 이름', () => {
  assert.deepEqual([josa('소년이 온다', '을'), josa('미움받을 용기', '은'), josa('거인의 노트', '이'), josa('수학책', '을'), josa('Maus', '을')], ['를', '는', '가', '을', '을(를)'])
  assert.equal(modelName('openai/gpt-6-luna'), 'GPT 6 Luna'); assert.equal(modelName('serpapi/naver-ai-overview'), 'Naver AI Overview')
})
test('오늘의 문제: 한국 자정에 바뀌고 이어지는 날은 다른 문제', () => {
  assert.equal(kstDay(Date.parse('2026-12-27T14:59:59Z')) + 1, kstDay(Date.parse('2026-12-27T15:00:00Z')))
  const { pairs } = syntheticEdition('2026-12-27'); assert.notEqual(dailyPair(pairs, 100).id, dailyPair(pairs, 101).id); assert.ok(dailyPool(pairs).includes(dailyPair(pairs, -3)))
})
test('판 요약은 따로 세어도 같다', () => {
  const raw = rawEdition('2026-12-27'), s = summarize(raw.map(r => normalizeResult(r, { slug: r.question.slug }))), seen = {}
  for (const r of raw) for (const id of new Set(r.cells_4w.cells.filter(c => c.mentions).map(c => c.entity_id))) seen[id] = (seen[id] ?? 0) + 1
  assert.equal(s.books, Object.keys(seen).length); assert.equal(s.oneQuestion, Object.values(seen).filter(n => n === 1).length)
})
test('캘린더: 다음 금요일, 매주 반복, 한국 시간', () => {
  const ics = calendar({ title: '모임, 말바꿈', url: 'https://x.test/', weekday: 5, time: '18:30', now: new Date('2026-12-27T12:00:00Z') })
  assert.match(ics, /DTSTART;TZID=Asia\/Seoul:20270101T183000\r\n/); assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=FR/); assert.match(ics, /SUMMARY:모임\\, 말바꿈/)
  assert.match(calendar({ title: 'a', url: 'b', weekday: 0, time: '09:00', now: new Date('2026-12-27T12:00:00Z') }), /20270103T090000/)
})
