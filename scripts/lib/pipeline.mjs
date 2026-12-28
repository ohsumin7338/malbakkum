// 수집 → 검증 → 선별. 네트워크는 client로만 나가므로 테스트에서 가짜 client를 넣을 수 있다.
import fs from 'node:fs'
import path from 'node:path'
import { normalizeResult, oneEdition, SchemaError } from '../../src/core/normalize.mjs'
import { selectPairs, summarize, MIN_HITS, MIN_TRIALS, MIN_BOOKS } from '../../src/core/select.mjs'
import { contextOf, excludeReason, titleOf, typeIsNotBook } from '../../src/core/contexts.mjs'
import { atlasBooks, atlasOf, mapBooks } from '../../src/core/way.mjs'
import { checkEdition, modeOf } from '../../src/core/edition.mjs'
import { readJson, writeAtomic } from './util.mjs'

export const CATEGORY = 'content-books'
export const PROBE = ['books-best-general-2', 'books-selfhelp-best-general-5']
/** 독자를 넓게 잡으려고 스물네 질문부터 읽는다. 하루 상한 80건 안에서 책 확인까지 끝난다. */
const STEPS = [24, 36, 52]
const EXPLORE_MIN = 1
const HANGUL = /[가-힣]/

export async function listQuestions(client, log) {
  const all = []
  for (let offset = 0; ;) {
    const body = await client.get(`/categories/${CATEGORY}/questions`, { language: 'ko', limit: 100, offset })
    if (!Array.isArray(body?.questions) || !Number.isSafeInteger(body?.total)) throw new SchemaError('질문 목록: questions 또는 total이 없습니다')
    all.push(...body.questions)
    offset += body.questions.length
    if (!body.questions.length || offset >= body.total) break
  }
  const seen = new Set(), usable = [], excluded = []
  for (const q of all) {
    if (typeof q?.slug !== 'string' || typeof q?.text !== 'string') { excluded.push({ slug: String(q?.slug), why: 'slug나 원문이 없음' }); continue }
    if (seen.has(q.slug)) continue
    seen.add(q.slug)
    const why = excludeReason(q)
    if (why) excluded.push({ slug: q.slug, text: q.text, why }); else usable.push({ slug: q.slug, text: q.text })
  }
  log(`질문 ${seen.size}개 중 ${usable.length}개를 씁니다. 제외 ${excluded.length}개`)
  return { usable, excluded }
}

/** 확인용 두 질문을 먼저, 나머지는 청중 상황이 고르게 섞이도록 번갈아 고른다. */
export function orderQuestions(usable) {
  const first = PROBE.flatMap(s => usable.filter(q => q.slug === s))
  const groups = new Map()
  for (const q of usable) if (!first.includes(q)) { const k = contextOf(q.text).key; groups.set(k, [...(groups.get(k) ?? []), q]) }
  const general = groups.get('general') ?? []; groups.delete('general')
  const out = [...first], lists = [...groups.values(), general]
  while (lists.some(l => l.length)) for (const l of lists) if (l.length) out.push(l.shift())
  return out
}

export async function completedWeeks(client) {
  const body = await client.get('/runs', { language: 'ko', scope: 'national', weeks: 8 })
  if (!Array.isArray(body?.runs)) throw new SchemaError('/runs: runs가 없습니다')
  return [...new Set(body.runs.filter(r => r.status === 'completed' && r.scope === 'national' && (r.language === 'ko' || r.language === null)).map(r => r.week_start))].sort().reverse()
}

/** 한 질문의 정규화된 결과. 답변 원문과 헤더는 저장하지 않는다. */
const cached = (cacheDir, slug, week) => path.join(cacheDir, week, `${slug.replace(/[^\w-]/g, '_')}.json`)
async function result(client, cacheDir, slug, week, log) {
  const file = cached(cacheDir, slug, week)
  const saved = readJson(file)
  if (saved) return saved
  try {
    const r = normalizeResult(await client.get(`/questions/${encodeURIComponent(slug)}/results`, { language: 'ko', week }), { slug, week })
    writeAtomic(file, JSON.stringify(r))
    return r
  } catch (e) {
    if (e instanceof SchemaError || ['notfound', 'gone', 'badjson'].includes(e.kind)) { log(`제외 ${slug}: ${e.message}`); return null }
    throw e
  }
}

/** 화면에 나갈 책만 상세를 확인한다. 책이 아니라고 적혀 있으면 빼고 다시 고른다. */
async function verifyBooks(client, cacheDir, results, choose, log) {
  const file = path.join(cacheDir, 'entity-types.json')
  const known = readJson(file) ?? {}
  const reject = new Set(Object.entries(known).filter(([, v]) => v.reject).map(([id]) => id))
  const nameOf = new Map(results.flatMap(r => r.entities.map(e => [e.id, e.name])))
  // 한글 이름이 없는 책은 API가 주는 별칭에서 한글 제목을 찾는다. 없으면 원래 이름을 쓴다.
  const needs = id => !known[id] || (!known[id].reject && known[id].ko === undefined && !HANGUL.test(nameOf.get(id) ?? ''))
  let budget = 40, chosen = choose(reject)
  for (let round = 0; round < 3; round++) {
    const ids = [...new Set(chosen.pairs.flatMap(p => [p.book.id, p.neighborA?.book.id, p.neighborB?.book.id]).concat(atlasBooks(chosen.atlas)).filter(id => id && needs(id)))]
    if (!ids.length || budget <= 0) break
    let changed = false
    for (const id of ids) {
      if (budget-- <= 0) break
      try {
        const e = (await client.get(`/entities/${encodeURIComponent(id)}`, { language: 'ko' }))?.entity
        const type = typeof e?.type === 'string' ? e.type : ''
        known[id] = { type, reject: typeIsNotBook(type), ko: (Array.isArray(e?.aliases) ? e.aliases : []).find(a => typeof a === 'string' && HANGUL.test(a)) ?? null }
      } catch (x) {
        if (['gone', 'moved', 'notfound'].includes(x.kind)) known[id] = { type: x.kind, reject: true }
        else if (x.kind === 'quota' || x.kind === 'rate') { log('한도 때문에 나머지 책의 종류 확인은 다음 실행으로 미룹니다.'); budget = 0; break }
        else throw x
      }
      if (known[id].reject) { reject.add(id); changed = true }
      writeAtomic(file, JSON.stringify(known))
    }
    if (!changed) break
    chosen = choose(reject)
  }
  const types = {}
  for (const v of Object.values(known)) types[v.type || '(없음)'] = (types[v.type || '(없음)'] ?? 0) + 1
  log(`책 종류 확인: ${Object.entries(types).map(([k, n]) => `${k} ${n}`).join(', ') || '없음'}`)
  const local = b => b && { ...b, name: titleOf(HANGUL.test(b.name) || !known[b.id]?.ko ? b.name : known[b.id].ko) }
  const near = n => n && { ...n, book: local(n.book) }
  return { ...chosen, reject, atlas: mapBooks(chosen.atlas, local), pairs: chosen.pairs.map(p => ({ ...p, book: local(p.book), neighborA: near(p.neighborA), neighborB: near(p.neighborB) })) }
}

function toEdition(results, chosen, min, now) {
  const r = results[0]
  return {
    schema: 1, synthetic: false, edition: r.week_start, methodology: r.methodology_version, from: r.cells_4w.from_week, to: r.cells_4w.to_week,
    syncedAt: new Date(now).toISOString(), mode: modeOf(chosen.pairs.length, min),
    rule: { minHits: min, minTrials: MIN_TRIALS, minBooks: MIN_BOOKS }, questionsRead: results.length, summary: summarize(results), atlas: chosen.atlas, pairs: chosen.pairs,
  }
}

/** 한 주만 본다. 다른 주와 섞지 않는다. */
export async function buildWeek(client, cacheDir, ordered, week, log, { steps = STEPS, now = Date.now(), keep = [] } = {}) {
  // 같은 판을 다시 만들 때 문제가 바뀌지 않도록, 이미 받은 질문을 먼저 쓴다.
  const has = q => fs.existsSync(cached(cacheDir, q.slug, week))
  const first = q => has(q) || keep.includes(q.slug)
  ordered = [...ordered.filter(first), ...ordered.filter(q => !first(q))]
  const results = []
  let taken = 0, limited = false
  for (const step of steps) {
    for (const q of ordered.slice(taken, step)) {
      try { const r = await result(client, cacheDir, q.slug, week, log); if (r) results.push(r) }
      catch (e) { if (e.kind === 'quota' && results.length >= 2) { log(e.message); limited = true; break } throw e }
    }
    taken = step
    const { kept, dropped } = oneEdition(results)
    if (dropped.length) log(`집계 구간이나 산식이 달라 섞지 않은 질문: ${dropped.join(', ')}`)
    const quick = selectPairs(kept)
    log(`${week} 판: 질문 ${kept.length}개에서 실측 짝 ${quick.pairs.length}개`)
    if (new Set(quick.pairs.map(p => p.book.id)).size >= 6 || limited || taken >= ordered.length || step === steps.at(-1)) {
      for (const min of [MIN_HITS, EXPLORE_MIN]) {
        const choose = reject => ({ ...selectPairs(kept, { min, reject }), atlas: atlasOf(kept, { min, reject, keep }) })
        if (!choose(new Set()).pairs.length) continue
        const chosen = await verifyBooks(client, cacheDir, kept, choose, log)
        if (chosen.pairs.length) return { edition: toEdition(kept, chosen, min, now), results: kept, skipped: chosen.skipped }
      }
      return null
    }
  }
  return null
}

export async function run({ client, cacheDir, log, probe = false, now = Date.now(), keep = [] }) {
  const { usable, excluded } = await listQuestions(client, log)
  writeAtomic(path.join(cacheDir, 'excluded.json'), JSON.stringify(excluded, null, 1))
  const ordered = orderQuestions(usable)
  for (const s of PROBE) if (!usable.some(q => q.slug === s)) log(`확인용 질문 ${s}가 목록에 없어 다른 질문으로 대신합니다.`)
  const weeks = await completedWeeks(client)
  if (!weeks.length) throw new SchemaError('완료된 한국판 측정 주가 없습니다')
  log(`가장 최근 완료 판: ${weeks[0]}`)
  if (probe) {
    const found = []
    for (const q of ordered.slice(0, 2)) { const r = await result(client, cacheDir, q.slug, weeks[0], log); if (r) found.push(r) }
    return { probe: found, week: weeks[0] }
  }
  for (const week of weeks.slice(0, 4)) {
    const built = await buildWeek(client, cacheDir, ordered, week, log, { now, keep })
    if (built) return { ...built, latestWeek: weeks[0] }
    log(`${week} 판에는 쓸 수 있는 짝이 없습니다. 더 이전 판을 따로 확인합니다.`)
  }
  return { edition: null }
}

/** 남겨 둔 문제도 지금의 분류와 제목 규칙으로 읽는다. */
const refresh = p => {
  const n = x => x && { ...x, book: { ...x.book, name: titleOf(x.book.name) } }
  return { ...p, book: { ...p.book, name: titleOf(p.book.name) }, a: { ...p.a, context: contextOf(p.a.text).key }, b: { ...p.b, context: contextOf(p.b.text).key }, neighborA: n(p.neighborA), neighborB: n(p.neighborB) }
}

/** 검사를 통과한 판만, 파일 단위로 바꿔 끼운다. */
export function publish(edition, dataDir) {
  const bad = checkEdition(edition)
  if (bad.length) throw new SchemaError(`공개하지 않았습니다. ${bad.join(' / ')}`)
  const dir = path.join(dataDir, 'editions')
  const file = path.join(dir, `${edition.edition}.json`)
  const before = readJson(file)
  if (before) {
    // 이미 공유된 주소가 깨지지 않도록 같은 판의 기존 문제를 남긴다.
    const same = { ...edition, syncedAt: before.syncedAt }
    if (JSON.stringify(same) === JSON.stringify(before)) return { changed: false, file }
    if (before.methodology === edition.methodology && before.from === edition.from && before.rule.minHits === edition.rule.minHits) edition = { ...edition, pairs: [...edition.pairs, ...before.pairs.filter(p => p.a.byModel && !edition.pairs.some(q => q.id === p.id)).map(refresh)] }
  }
  writeAtomic(file, JSON.stringify(edition, null, 1) + '\n')
  const editions = fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(f => f.slice(0, 10)).sort().reverse()
  writeAtomic(path.join(dataDir, 'index.json'), JSON.stringify({ schema: 1, editions }, null, 1) + '\n')
  return { changed: true, file }
}
