// 질문 → 답변 원문 → 책마다 소개한 대목 → 낱말. 원문은 .cache에만 두고 낱말과 자리 번호만 공개한다.
import fs from 'node:fs'
import path from 'node:path'
import { excludeReason, looksLikeBook, titleOf } from '../../src/core/books.mjs'
import { checkEdition, SEATS } from '../../src/core/edition.mjs'
import { SPARKS } from '../../src/core/sparks.mjs'
import { common, count, label, nounForm, passages, stem, tokens } from '../../src/core/words.mjs'
import { readJson, writeAtomic } from './util.mjs'

export class SchemaError extends Error { constructor(m) { super(m); this.name = 'SchemaError'; this.kind = 'schema' } }
const CATEGORY = 'content-books', WEEKS = 4, MIN = 12

export async function questionsOf(client) {
  const out = []
  for (let offset = 0; ; offset += 100) {
    const b = await client.get(`/categories/${CATEGORY}/questions`, { language: 'ko', limit: 100, offset })
    if (!Array.isArray(b?.questions)) throw new SchemaError('질문 목록이 없습니다')
    out.push(...b.questions); if (out.length >= (b.total ?? 0) || !b.questions.length) return out
  }
}
export async function weeksOf(client) {
  const b = await client.get('/runs', { language: 'ko', scope: 'national', weeks: 8 })
  if (!Array.isArray(b?.runs)) throw new SchemaError('/runs: runs가 없습니다')
  return [...new Set(b.runs.filter(r => r.status === 'completed' && r.scope === 'national' && (r.language === 'ko' || r.language === null)).map(r => r.week_start))].sort().reverse()
}
/** 이미 받은 주는 저장본을 쓴다. 완료된 주의 숫자는 바뀌지 않는다. */
async function resultOf(client, dir, slug, week) {
  const f = path.join(dir, 'raw', week, `${slug}.json`), hit = readJson(f); if (hit) return hit
  let b; try { b = await client.get(`/questions/${encodeURIComponent(slug)}/results`, { language: 'ko', week }) } catch (e) { if (e.kind === 'notfound' || e.kind === 'request') return null; throw e }
  if (b?.week_start !== week || !Array.isArray(b.responses)) throw new SchemaError(`${slug}: 요청한 주의 답이 아닙니다`)
  const r = { week, methodology: b.methodology_version, responses: b.responses.filter(x => x.status === 'ok' && x.response_text).map(x => ({ text: x.response_text, entities: (x.entities ?? []).map(({ id, slug, name }) => ({ id, slug, name })) })) }
  writeAtomic(f, JSON.stringify(r)); return r
}

/** 질문을 돌아가며 최근 주부터 자리를 채운다. 한 질문이 객석을 다 차지하지 않는다. */
function seat(list) {
  const by = Map.groupBy([...list].sort((a, b) => a.w - b.w || a.q - b.q || a.k - b.k), x => x.q), out = []
  while (out.length < SEATS && [...by.values()].some(l => l.length)) for (const l of by.values()) if (l.length && out.length < SEATS) out.push(l.shift())
  return out
}
/** 제목 바로 뒤에 거듭 붙는 이름은 저자로 본다. 소개할 때 안 할 수 없는 말이라 세지 않는다. */
const authorsOf = list => { const at = new Map; for (const x of list) { const head = tokens(x.s.slice(0, 18)).slice(0, 2).map(stem); for (const s of new Set(head)) at.set(s, (at.get(s) ?? 0) + 1) } return new Set([...at].filter(([, n]) => n >= Math.max(3, list.length * .3)).map(([s]) => s)) }

export function bookOf({ id, slug, name, list }) {
  const title = titleOf(name), own = new Set(tokens(title).map(stem)), who = authorsOf(list), seats = seat(list), map = new Map
  const add = (x, bit) => { for (const [s, f] of new Map(tokens(x.s).map(t => [stem(t), t]))) { if (common(f) || own.has(s) || who.has(s)) continue; const v = map.get(s) ?? { s, b: 0, t: 0, f: {}, noun: 0, tone: 0 }; v.t++; if (bit >= 0) v.b |= 2 ** bit; v.f[f] = (v.f[f] ?? 0) + 1; if (nounForm(f)) v.noun++; if (/(한|적인|로운|스러운)$/.test(f)) v.tone++; map.set(s, v) } }
  for (const x of list) add(x, seats.indexOf(x))
  const top = v => Object.entries(v.f).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0], all = [...map.values()].filter(v => v.b).sort((a, b) => count(b.b) - count(a.b) || b.t - a.t || (a.s < b.s ? -1 : 1))
  const noun = v => v.noun === v.t && !/(는지|었|았|게|던|면|서로|으로)$/.test(v.s) && v.f[v.s] && Object.keys(v.f).some(f => /^(을|를|의|와|과|이|가)$/.test(f.slice(v.s.length)) && f.startsWith(v.s)), tone = all.find(v => v.tone >= 3 && v.tone > v.noun)
  return { id, slug, name: title, n: list.length, seats: seats.map(({ q, w }) => ({ q, w })), words: all.map(v => ({ s: v.s, f: label(v.s, top(v)), b: v.b, t: v.t })), lead: all.filter(noun).slice(0, 6).map(v => v.s), tone: tone ? Object.entries(tone.f).filter(([f]) => /(한|적인|로운|스러운)$/.test(f)).sort((a, b) => b[1] - a[1])[0][0] : null, who: [...who] }
}

export async function run({ client, cacheDir, log = () => {}, now = Date.now() }) {
  const questions = (await questionsOf(client)).filter(q => !excludeReason(q)).map(({ slug, text }) => ({ slug, text })), weeks = (await weeksOf(client)).slice(0, WEEKS)
  if (!weeks.length || !questions.length) return { edition: null }
  log(`질문 ${questions.length}개, 측정 주 ${weeks.join(', ')}`)
  const got = []
  for (const [q, x] of questions.entries()) for (const [w, week] of weeks.entries()) { const r = await resultOf(client, cacheDir, x.slug, week); if (r) got.push({ q, w, r }) }
  const major = got.find(g => g.w === 0)?.r.methodology; if (!major) return { edition: null }
  return { edition: build({ questions, weeks, got, methodology: major, now }), latestWeek: weeks[0] }
}
export function build({ questions, weeks, got, methodology, now }) {
  const books = new Map, asked = questions.map(() => 0); let answers = 0, intros = 0
  const never = Object.fromEntries(SPARKS.map(s => [s.word, 0])), res = SPARKS.map(s => [s.word, new RegExp(s.re)])
  for (const { q, w, r } of got) for (const [k, a] of r.responses.entries()) {
    answers++; asked[q]++
    for (const [id, s] of passages(a.text, a.entities)) { const e = a.entities.find(x => x.id === id); if (!looksLikeBook(e.name)) continue; intros++; for (const [word, re] of res) if (re.test(s)) never[word]++; const v = books.get(id) ?? { ...e, list: [] }; v.list.push({ q, w, k, s }); books.set(id, v) }
  }
  const seen = new Set, out = [...books.values()].filter(b => b.list.length >= MIN).sort((a, b) => b.list.length - a.list.length || (a.slug < b.slug ? -1 : 1)).map(bookOf).filter(b => b.lead.length >= 3 && !seen.has(b.name) && seen.add(b.name))
  return { schema: 2, edition: weeks[0], weeks: weeks.slice(0, Math.max(...got.map(g => g.w)) + 1), methodology, syncedAt: new Date(now).toISOString(), answers, intros, never, questions: questions.map((x, i) => ({ ...x, answers: asked[i] })), books: out }
}

/** 검사를 통과한 판만 바꿔 끼운다. 최근 네 판을 남겨 지난주와 견준다. */
export function publish(edition, dataDir) {
  const bad = checkEdition(edition); if (bad.length) throw new SchemaError(`공개하지 않았습니다. ${bad.join(' / ')}`)
  const dir = path.join(dataDir, 'editions'), file = path.join(dir, `${edition.edition}.json`), before = readJson(file)
  if (before && JSON.stringify({ ...edition, syncedAt: before.syncedAt }) === JSON.stringify(before)) return { changed: false }
  writeAtomic(file, JSON.stringify(edition) + '\n')
  const editions = fs.readdirSync(dir).filter(f => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(f => f.slice(0, 10)).sort().reverse()
  writeAtomic(path.join(dataDir, 'index.json'), JSON.stringify({ schema: 2, editions: editions.slice(0, 4) }, null, 1) + '\n')
  return { changed: true }
}
