import test from 'node:test'
import assert from 'node:assert/strict'
import { keeps, pack, passable, unpack, write } from '../../src/core/relay.mjs'
import { talk } from '../../src/core/calendar.mjs'
import { atlasOf } from '../../src/core/way.mjs'
import { normalizeResult } from '../../src/core/normalize.mjs'
import { rawEdition } from '../fixtures/synthetic.mjs'

const blank = { r: ['romance', 'relation', 'lead'], b: ['불편한 편의점', '인간관계론'], l: [], w: '' }
test('넘기기: 세 사람이 끝까지 쓰고, 주소로 옮겨도 그대로다', () => {
  let p = write(blank, '퇴근길 불 켜진 곳에 들른 적 있나요?', '퇴근길'); p = unpack(pack(p)); assert.equal(p.w, '퇴근길'); assert.equal(p.l.length, 1)
  p = unpack(pack(write(p, '퇴근길에 전화할 사람을 떠올려 보세요. 😀', '사람을'))); p = unpack(pack(write(p, '사람이 먼저입니다.', ''))); assert.equal(p.l.length, 3); assert.equal(p.w, '')
  assert.throws(() => write(p, '더 쓰기', '더'))
})
test('넘기기: 넘겨받은 말이 없거나, 내 문장에 없는 말은 넘길 수 없다', () => {
  const p = write(blank, '퇴근길 불빛', '퇴근길'); assert.equal(keeps(p, '아무 말'), false); assert.equal(keeps(p, '퇴근길에서'), true)
  assert.throws(() => write(p, '아무 말', '아무')); assert.throws(() => write(p, '퇴근길에 만나요', '불빛')); assert.deepEqual(passable('이 책 한 권을 꼭'), ['권을'])
})
test('넘기기: 고치거나 잘린 주소는 받지 않는다', () => {
  const enc = v => Buffer.from(JSON.stringify(v)).toString('base64url'), ok = [1, ['a', 'b'], ['책'], ['퇴근길 불빛'], '퇴근길']
  assert.ok(unpack(enc(ok)))
  for (const bad of [null, {}, [2, ...ok.slice(1)], [1, ['a'], [], ['가나'], '가나'], [1, ['a', 'a'], ['책'], ['퇴근길'], '퇴근길'], [1, ['a', 'b'], [], ['퇴근길'], '퇴근길'], [1, ['a', 'b'], ['책'], [], ''], [1, ['a', 'b'], ['책'], ['x'.repeat(91)], 'x'], [1, ['a', 'b'], ['책'], ['퇴근길'], '다른말'], [1, ['a', 'b'], ['책'], [7], '퇴근길']]) assert.equal(unpack(enc(bad)), null, JSON.stringify(bad))
  assert.equal(unpack(pack({ r: ['a', 'b'], b: ['책'], l: ['퇴근길 불빛'], w: '퇴근길' }).slice(0, -5)), null); assert.equal(unpack('%%%'), null); assert.equal(unpack(''), null); assert.equal(unpack('A'.repeat(7000)), null)
})
test('모임 일정: 하루짜리, 10분 전 첫마디 알림, 긴 대본은 접힌다', () => {
  const ics = talk({ title: '발표, 모임', url: 'https://x.test/', date: '2026-12-29', time: '19:00', script: '첫째 줄\n둘째; 줄 ' + '가'.repeat(80), first: '퇴근길 불빛', now: new Date('2026-12-28T01:00:00Z') })
  assert.match(ics, /DTSTART;TZID=Asia\/Seoul:20261229T190000/); assert.match(ics, /TRIGGER:-PT10M/); assert.match(ics, /DESCRIPTION:첫마디: 퇴근길 불빛/); assert.doesNotMatch(ics, /RRULE/)
  for (const l of ics.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l)
  assert.match(ics.replaceAll('\r\n ', ''), /첫째 줄\\n둘째\\; 줄/)
})
test('새 판을 만들 때 같은 부류에서는 지난 판의 독자를 먼저 쓴다', () => {
  const raw = rawEdition('2026-12-27'), twin = structuredClone(raw[1]); twin.question.slug = 'aaa-relationship'; const rs = [...raw, twin].map(r => normalizeResult(r, { slug: r.question.slug })), slugs = o => atlasOf(rs, { min: 2, ...o }).readers.map(r => r.slug)
  assert.ok(slugs({}).includes('aaa-relationship')); assert.ok(slugs({ keep: ['test-relationship'] }).includes('test-relationship')); assert.ok(!slugs({ keep: ['test-relationship'] }).includes('aaa-relationship'))
})
