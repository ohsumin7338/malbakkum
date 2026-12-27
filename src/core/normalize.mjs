// @ts-check
// API 응답과 엔진 사이의 검문소. 모양이 다르면 고치지 않고 거절한다.

export class SchemaError extends Error {
  /** @param {string} message */
  constructor(message) { super(message); this.name = 'SchemaError' }
}

/**
 * @typedef {{ id: string, slug: string, name: string }} Entity
 * @typedef {{ entity_id: string, model_id: string, trials: number, mentions: number }} Cell
 * @typedef {{ week_start: string, methodology_version: string,
 *   question: { slug: string, text: string, topic: string | null, intent: string | null },
 *   entities: Entity[], cells_4w: { from_week: string, to_week: string, cells: Cell[] },
 *   dropped: { zeroTrials: number, unknownEntity: number } }} Result
 */

/** @param {unknown} v @param {string} at @returns {Record<string, unknown>} */
function obj(v, at) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new SchemaError(`${at}: 객체가 아닙니다`)
  return /** @type {Record<string, unknown>} */ (v)
}
/** @param {unknown} v @param {string} at @returns {string} */
function str(v, at) {
  if (typeof v !== 'string' || !v.trim()) throw new SchemaError(`${at}: 빈 값이거나 문자열이 아닙니다`)
  return v.normalize('NFC')
}
/** @param {unknown} v @param {string} at @returns {unknown[]} */
function arr(v, at) {
  if (!Array.isArray(v)) throw new SchemaError(`${at}: 배열이 아닙니다`)
  return v
}
/** @param {unknown} v @param {string} at @returns {string} */
export function week(v, at) {
  const s = str(v, at)
  const d = new Date(`${s}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new SchemaError(`${at}: 날짜가 아닙니다`)
  if (d.getUTCDay() !== 0) throw new SchemaError(`${at}: 일요일이 아닙니다`)
  return s
}

/** @param {unknown} raw @param {{ slug: string, week?: string }} expected @returns {Result} */
export function normalizeResult(raw, expected) {
  const r = obj(raw, 'result')
  const q = obj(r.question, 'question')
  const slug = str(q.slug, 'question.slug')
  if (slug !== expected.slug) throw new SchemaError(`question.slug: ${expected.slug}를 요청했는데 ${slug}가 왔습니다`)
  const week_start = week(r.week_start, 'week_start')
  if (expected.week && expected.week !== week_start) throw new SchemaError(`week_start: ${expected.week} 판을 요청했는데 ${week_start}가 왔습니다`)

  const c4 = obj(r.cells_4w, 'cells_4w')
  const from_week = week(c4.from_week, 'cells_4w.from_week')
  const to_week = week(c4.to_week, 'cells_4w.to_week')
  if (from_week > to_week || to_week > week_start) throw new SchemaError('cells_4w: 집계 구간이 측정 주와 맞지 않습니다')

  /** @type {Map<string, Entity>} */
  const entities = new Map()
  arr(r.entities, 'entities').forEach((e, i) => {
    const x = obj(e, `entities[${i}]`)
    const id = str(x.id, `entities[${i}].id`)
    entities.set(id, { id, slug: str(x.slug, `entities[${i}].slug`), name: str(x.name, `entities[${i}].name`) })
  })

  const dropped = { zeroTrials: 0, unknownEntity: 0 }
  /** @type {Cell[]} */
  const cells = []
  const seen = new Set()
  arr(c4.cells, 'cells_4w.cells').forEach((c, i) => {
    const x = obj(c, `cells[${i}]`)
    const entity_id = str(x.entity_id, `cells[${i}].entity_id`)
    const model_id = str(x.model_id, `cells[${i}].model_id`)
    const { trials, mentions } = x
    if (typeof trials !== 'number' || typeof mentions !== 'number' || !Number.isSafeInteger(trials) || !Number.isSafeInteger(mentions) || trials < 0 || mentions < 0 || mentions > trials) throw new SchemaError(`cells[${i}]: 언급 수와 시행 수가 맞지 않습니다`)
    const key = JSON.stringify([entity_id, model_id])
    if (seen.has(key)) throw new SchemaError(`cells[${i}]: 같은 책과 모델이 두 번 나왔습니다`)
    seen.add(key)
    if (trials === 0) { dropped.zeroTrials++; return }
    if (!entities.has(entity_id)) { dropped.unknownEntity++; return }
    cells.push({ entity_id, model_id, trials, mentions })
  })

  return {
    week_start, methodology_version: str(r.methodology_version, 'methodology_version'),
    question: { slug, text: str(q.text, 'question.text'), topic: typeof q.topic === 'string' ? q.topic : null, intent: typeof q.intent === 'string' ? q.intent : null },
    entities: [...entities.values()], cells_4w: { from_week, to_week, cells }, dropped,
  }
}

/** 같은 판, 같은 산식, 같은 구간끼리 묶는다. @param {Result} r */
export function editionKey(r) {
  return [r.week_start, r.methodology_version, r.cells_4w.from_week, r.cells_4w.to_week].join('/')
}

/** 가장 많은 질문이 속한 한 묶음만 쓴다. 섞지 않는다. @param {Result[]} results */
export function oneEdition(results) {
  /** @type {Map<string, Result[]>} */
  const groups = new Map()
  for (const r of results) groups.set(editionKey(r), [...(groups.get(editionKey(r)) ?? []), r])
  const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? 1 : -1))
  const kept = sorted[0]?.[1] ?? []
  return { kept, dropped: results.filter(r => !kept.includes(r)).map(r => r.question.slug) }
}
