import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { excludeReason, josa, titleOf } from '../../src/core/books.mjs'
import { talk } from '../../src/core/calendar.mjs'
import { hall, PEOPLE, person } from '../../src/core/crowd.mjs'
import { checkEdition } from '../../src/core/edition.mjs'
import { ASKS, SPARKS } from '../../src/core/sparks.mjs'
import { asleep, common, count, heard, label, passages, stem } from '../../src/core/words.mjs'
import { build } from '../../scripts/lib/pipeline.mjs'
import { createClient } from '../../scripts/lib/client.mjs'

const index = JSON.parse(fs.readFileSync('data/index.json')), e = JSON.parse(fs.readFileSync(`data/editions/${index.editions[0]}.json`))
test('조사와 어미를 떼어 같은 말로 본다', () => { for (const [a, b] of [['인류의', '인류'], ['인류를', '인류'], ['따뜻한', '따뜻'], ['역사적인', '역사'], ['편지를', '편지'], ['과학적으로', '과학']]) assert.equal(stem(a), b) })
test('이름표에서 조사를 뗀다', () => { assert.equal(label('문명', '문명의'), '문명'); assert.equal(label('따뜻', '따뜻한'), '따뜻한') })
test('누구나 쓰는 말은 세지 않는다', () => { for (const w of ['책을', '책입니다', '저는', '때는', '추천합니다', '있습니다']) assert.ok(common(w), w); for (const w of ['인류', '사랑과', '지하철에서']) assert.ok(!common(w), w) })
test('소개한 대목은 제목부터 다음 책 제목 전까지다', () => {
  const p = passages('추천합니다.\n1. **가나다 이야기** - 바다를 건너는 고래와 소년의 우정\n2. **라마바** (홍길동): 산속 오두막에서 벌어진 하룻밤 사건', [{ id: 'a', name: '가나다 이야기 (소설)' }, { id: 'b', name: '라마바' }, { id: 'c', name: '없는 책' }])
  assert.match(p.get('a'), /고래와 소년/); assert.doesNotMatch(p.get('a'), /오두막/); assert.match(p.get('b'), /오두막/); assert.equal(p.has('c'), false)
})
test('겹친 말을 한 자리만 잠든다. 제목은 세지 않는다', () => {
  const v = [{ s: '인류', f: '인류의', b: 0b101, t: 2 }, { s: '고래', f: '고래를', b: 0b010, t: 1 }]
  assert.equal(asleep('인류의 발자국', v, '사피엔스'), 0b101); assert.equal(asleep('저는 지하철에서 읽었습니다', v, '사피엔스'), 0); assert.equal(asleep('고래가 나옵니다', v, '고래'), 0); assert.equal(count(asleep('인류와 고래', v, '')), 3)
  const [h] = heard('아, 인류의!', v, ''); assert.equal('아, 인류의!'.slice(h.at, h.end), '인류의')
})
const fake = () => { const say = (x, i) => `**푸른 문** (김도윤 지음) 조용한 ${x}와 ${i % 2 ? '항구를 지나는 겨울 기억' : '겨울을 다룬 이야기, 항구 기억을 담은 책'}`; return { questions: [{ slug: 'q1', text: '책 추천' }, { slug: 'q2', text: '소설 추천' }], weeks: ['2026-12-27', '2026-12-20'], methodology: '7.3', now: 0, got: [0, 1].flatMap(q => [0, 1].map(w => ({ q, w, r: { responses: Array.from({ length: 6 }, (_, i) => ({ text: say(i % 3 ? '등대' : '파도', i), entities: [{ id: 'b', slug: '푸른-문', name: '푸른 문' }] })) } }))) } }
test('답변 원문은 남기지 않고 낱말과 자리만 남긴다', () => {
  const x = build(fake()), [b] = x.books; assert.equal(x.answers, 24); assert.equal(x.intros, 24); assert.equal(b.n, 24); assert.equal(b.seats.length, 24)
  assert.equal(count(b.words.find(w => w.s === '등대').b), 16); assert.equal(count(b.words.find(w => w.s === '파도').b), 8); assert.ok(!b.words.some(w => w.s === '김도윤'), '저자 이름은 세지 않는다'); assert.ok(!JSON.stringify(x).includes('다룬 이야기'))
})
test('공개한 판이 검사를 통과하고, 망가진 판은 막는다', () => {
  assert.deepEqual(checkEdition(e), []); assert.ok(checkEdition({}).length); const x = structuredClone(e); x.books[0].words[0].t = 0; assert.ok(checkEdition(x).length); const y = structuredClone(e); y.books[0].seats[0].q = 9999; assert.ok(checkEdition(y).length); assert.ok(checkEdition({ ...e, note: 'response_text' }).length)
})
test('바꿀 문장은 어느 객석도 절반 넘게 재우지 않는다', () => { for (const s of SPARKS) for (const b of e.books) assert.ok(count(asleep(s.line, b.words, b.name)) <= b.seats.length / 2, `${s.word} / ${b.name}`) })
test('안 한 말의 횟수가 고르는 말마다 있고, 말이 겹치지 않는다', () => { assert.equal(new Set(SPARKS.map(s => s.word)).size, SPARKS.length); assert.equal(ASKS.length, 4); for (const s of SPARKS) { assert.equal(typeof e.never[s.word], 'number'); assert.ok(new RegExp(s.re).source) } })
test('스물네 사람이 모두 다르고, 잠든 모습과 깬 모습이 다르다', () => { assert.equal(PEOPLE.length, 24); const a = PEOPLE.map((_, i) => person(i, true)), z = PEOPLE.map((_, i) => person(i, false)); assert.equal(new Set(a).size, 24); a.forEach((x, i) => assert.notEqual(x, z[i])); assert.doesNotMatch(hall({ on: i => i === 3, n: 24, cols: 6, w: 600, h: 400 }), /NaN|undefined/) })
test('제목 표기, 조사, 제외 규칙', () => { assert.equal(titleOf('《강아지 똥》'), '강아지 똥'); assert.equal(titleOf('아몬드 (소설)'), '아몬드'); assert.equal(josa('모순', '을', '를'), '을'); assert.equal(josa('사피엔스', '을', '를'), '를'); const q = { text: '좋은 소설 추천', status: 'active', intent: 'best', gate: { published: true } }; assert.equal(excludeReason(q), null); for (const bad of [{ status: 'retired' }, { region_id: 'x' }, { intent: 'compare' }, { text: '최고의 작가는?' }, { text: '전자책 앱 추천' }]) assert.ok(excludeReason({ ...q, ...bad })) })
test('일정에는 10분 전 알림과 대본이 든다', () => { const s = talk({ title: '소개', url: 'https://x.test', date: '2027-01-05', time: '18:30', script: '첫 줄\n둘째 줄', first: '첫 줄', now: new Date(0) }).replaceAll('\r\n ', ''); assert.match(s, /DTSTART;TZID=Asia\/Seoul:20270105T183000/); assert.match(s, /TRIGGER:-PT10M/); assert.match(s, /첫 줄\\n둘째 줄/) })

const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers }), make = (fetchImpl, more = {}) => createClient({ key: 'k', ledgerFile: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mb-')), 'l.json'), fetchImpl, sleep: async () => {}, ...more })
test('API: 키는 헤더로만 보내고 주소에 넣지 않는다', async () => { let seen; await make(async (u, o) => { seen = [String(u), o.headers.Authorization]; return reply(200, { ok: 1 }) }).get('/runs', { language: 'ko' }); assert.ok(!seen[0].includes('k=') && seen[1] === 'Bearer k') })
test('API: 401은 바로 멈추고, 503은 다시 시도한 뒤 멈춘다', async () => { let n = 0; await assert.rejects(make(async () => { n++; return reply(401, {}) }).get('/runs'), { kind: 'auth' }); assert.equal(n, 1); n = 0; await assert.rejects(make(async () => { n++; return reply(503, {}) }).get('/runs'), { kind: 'unavailable' }); assert.equal(n, 3) })
test('API: 한도를 다 쓰면 멈추고, 늦으면 늦었다고 한다', async () => { await assert.rejects(make(async () => reply(429, { code: 'QUOTA_EXCEEDED' })).get('/runs'), { kind: 'quota' }); await assert.rejects(make(async () => { throw Object.assign(new Error('t'), { name: 'TimeoutError' }) }).get('/runs'), { kind: 'timeout' }); const c = make(async () => reply(200, {}), { limits: { minute: 9, day: 1, month: 9 } }); await c.get('/a'); await assert.rejects(c.get('/b'), { kind: 'quota' }) })
