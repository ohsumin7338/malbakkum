import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createClient } from '../../scripts/lib/client.mjs'
import { publish, run } from '../../scripts/lib/pipeline.mjs'
import { rawEdition, SYNTHETIC_QUESTIONS } from '../fixtures/synthetic.mjs'
import { syntheticEdition } from '../../scripts/rehearsal-data.mjs'

const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'mbk-'))
const reply = (status, body, headers = {}) => new Response(status === 204 ? null : typeof body === 'string' ? body : JSON.stringify(body), { status, headers })
function client(replies, more = {}) {
  let clock = Date.parse('2026-12-28T03:00:00Z'); const slept = [], urls = []
  const c = createClient({ key: 'test-key', ledgerFile: path.join(dir(), 'l.json'), now: () => clock, sleep: async ms => { slept.push(ms); clock += ms }, ...more,
    fetchImpl: async (u, o) => { urls.push(String(u)); const r = typeof replies === 'function' ? replies(new URL(u), o) : replies.shift(); if (r instanceof Error) throw r; return r } })
  return { c, slept, urls }
}
const kind = k => e => e.kind === k

test('인증 오류는 한 번만 시도하고 멈춘다', async () => { const { c, urls } = client([reply(401, { code: 'UNAUTHORIZED' }), reply(200, {})]); await assert.rejects(c.get('/x'), kind('auth')); assert.equal(urls.length, 1) })
test('429는 Retry-After만큼 기다린다', async () => { const { c, slept } = client([reply(429, { code: 'RATE_LIMITED' }, { 'Retry-After': '17' }), reply(200, { ok: 1 })]); assert.deepEqual(await c.get('/x'), { ok: 1 }); assert.ok(slept.includes(17000)) })
test('계정 한도 초과는 다시 시도하지 않는다', async () => { const { c, urls } = client([reply(429, { code: 'QUOTA_EXCEEDED' })]); await assert.rejects(c.get('/x'), kind('quota')); assert.equal(urls.length, 1) })
test('503이 이어지면 세 번 만에 멈춘다', async () => { const { c, urls } = client(() => reply(503, { code: 'UNAVAILABLE' })); await assert.rejects(c.get('/x'), kind('unavailable')); assert.equal(urls.length, 3) })
test('시간 초과를 네트워크 오류와 구분한다', async () => { const e = Object.assign(new Error('t'), { name: 'TimeoutError' }); const { c } = client(() => e); await assert.rejects(c.get('/x'), kind('timeout')) })
test('JSON이 아닌 200과 합쳐진 항목', async () => {
  await assert.rejects(client([reply(200, '<html>')]).c.get('/x'), kind('badjson'))
  await assert.rejects(client([reply(301, { redirected_to: { id: 'n' } })]).c.get('/x'), e => e.kind === 'moved' && e.to.id === 'n')
})
test('오래된 응답 표시를 센다', async () => { const { c } = client([reply(200, {}, { 'X-GenRank-Stale': '1' })]); await c.get('/x'); assert.equal(c.stats.stale, 1) })
test('분당 8건, 하루 상한을 스스로 지킨다', async () => {
  const { c, slept } = client(() => reply(200, {})); for (let i = 0; i < 9; i++) await c.get('/x'); assert.equal(slept.length, 1); assert.ok(slept[0] > 59000)
  const d = client(() => reply(200, {}), { limits: { minute: 99, day: 2, month: 9 } }); await d.c.get('/x'); await d.c.get('/x'); await assert.rejects(d.c.get('/x'), kind('quota')); assert.equal(d.urls.length, 2)
})
test('키는 헤더로만 보내고 주소에 넣지 않는다', async () => { let h; const { c, urls } = client((u, o) => { h = o.headers; return reply(200, {}) }); await c.get('/x', { language: 'ko' }); assert.equal(h.Authorization, 'Bearer test-key'); assert.ok(!urls[0].includes('test-key')) })

function server({ weeks = ['2026-12-27', '2026-12-20'], empty = [], types = {}, aliases = {}, rename = {} } = {}) {
  return u => {
    const p = decodeURIComponent(u.pathname.replace('/api/v2', ''))
    assert.ok(u.searchParams.get('language') === 'ko')
    if (p === '/runs') return reply(200, { runs: [{ week_start: '2027-01-03', scope: 'national', language: 'ko', status: 'running' }, ...weeks.map(w => ({ week_start: w, scope: 'national', language: 'ko', status: 'completed' }))] })
    if (p === '/categories/content-books/questions') {
      const all = SYNTHETIC_QUESTIONS.map(([slug, text]) => ({ slug, text, status: 'active', intent: 'best', gate: { published: true } })), o = Number(u.searchParams.get('offset'))
      return reply(200, { questions: all.slice(o, o + 4), total: all.length })
    }
    if (p.startsWith('/entities/')) return reply(200, { entity: { id: p.split('/')[2], type: types[p.split('/')[2]] ?? 'product', aliases: aliases[p.split('/')[2]] ?? [] } })
    const [, , slug] = p.split('/'), week = u.searchParams.get('week')
    if (empty.includes(week)) return reply(404, { code: 'WEEK_NOT_MEASURED' })
    const r = rawEdition(week).find(r => r.question.slug === slug); r.entities.forEach(e => { e.name = rename[e.id] ?? e.name })
    return reply(200, r)
  }
}
const go = (s, cacheDir = dir()) => { const x = client(s); return run({ client: x.c, cacheDir, log: () => {}, now: 0 }).then(out => ({ out, ...x, cacheDir })) }

test('수집: 진행 중인 주는 쓰지 않고, 모든 요청에 주를 명시한다', async () => {
  const { out, urls } = await go(server()); assert.equal(out.edition.edition, '2026-12-27'); assert.ok(out.edition.pairs.length >= 3)
  assert.ok(urls.filter(u => u.includes('/results')).every(u => u.includes('week=2026-12-27')))
})
test('수집: 다시 실행하면 받은 질문을 또 부르지 않는다', async () => { const s = server(); const { cacheDir } = await go(s); const { urls } = await go(s, cacheDir); assert.equal(urls.filter(u => u.includes('/results') || u.includes('/entities/')).length, 0) })
test('수집: 최신 판이 비면 이전 판을 통째로 쓴다', async () => { const { out } = await go(server({ empty: ['2026-12-27'] })); assert.equal(out.edition.edition, '2026-12-20'); assert.equal(out.latestWeek, '2026-12-27') })
test('수집: 모든 판이 비면 만들어 내지 않는다', async () => { const { out } = await go(server({ empty: ['2026-12-27', '2026-12-20'] })); assert.equal(out.edition, null) })
test('수집: 종류가 사람인 항목은 빼고 다시 고른다', async () => {
  const { out } = await go(server({ types: { t1: 'person' } })); const ids = out.edition.pairs.flatMap(p => [p.book.id, p.neighborA?.book.id, p.neighborB?.book.id])
  assert.ok(!ids.includes('t1')); assert.ok(out.edition.pairs.length)
})
test('수집: 영문 이름은 API 별칭의 한글 제목으로 보여 준다', async () => {
  const { out } = await go(server({ rename: { t4: 'Test Gardener', t9: 'Test Letters' }, aliases: { t4: ['TG', '모의 정원사 (책)'] } })); const s = JSON.stringify(out.edition)
  assert.ok(s.includes('"모의 정원사"') && !s.includes('Test Gardener') && s.includes('Test Letters'))
})
test('공개: 검사에 걸린 판은 쓰지 않고 이전 판을 남긴다', () => {
  const d = dir(); const e = { ...syntheticEdition('2026-12-27') }; publish(e, d); const before = fs.readFileSync(path.join(d, 'editions/2026-12-27.json'), 'utf8')
  const bad = structuredClone(e); bad.pairs[0].a.hits = 0; assert.throws(() => publish(bad, d)); assert.equal(fs.readFileSync(path.join(d, 'editions/2026-12-27.json'), 'utf8'), before)
  assert.equal(publish(e, d).changed, false)
  publish(syntheticEdition('2026-12-20', 1), d); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(d, 'index.json'))).editions, ['2026-12-27', '2026-12-20'])
})
