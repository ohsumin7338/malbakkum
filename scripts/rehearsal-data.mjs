// 내부 리허설용 가상 판을 .rehearsal-data/ 에 만든다. data/ 는 건드리지 않는다.
import { pathToFileURL } from 'node:url'
import { rawEdition, WEEKS } from '../tests/fixtures/synthetic.mjs'
import { normalizeResult } from '../src/core/normalize.mjs'
import { selectPairs, summarize, MIN_BOOKS, MIN_HITS, MIN_TRIALS } from '../src/core/select.mjs'
import { atlasOf } from '../src/core/way.mjs'
import { checkEdition, modeOf } from '../src/core/edition.mjs'
import { at, writeAtomic } from './lib/util.mjs'

export function syntheticEdition(week, shift = 0) {
  const results = rawEdition(week, shift).map(r => normalizeResult(r, { slug: r.question.slug, week }))
  const { pairs } = selectPairs(results)
  return {
    schema: 1, synthetic: true, edition: week, methodology: 'test-0', from: results[0].cells_4w.from_week, to: week, syncedAt: `${week}T12:00:00.000Z`,
    mode: modeOf(pairs.length, MIN_HITS), rule: { minHits: MIN_HITS, minTrials: MIN_TRIALS, minBooks: MIN_BOOKS }, questionsRead: results.length, summary: summarize(results), atlas: atlasOf(results, { min: MIN_HITS }), pairs,
  }
}
export function writeRehearsal() {
  WEEKS.forEach((w, i) => {
    const e = syntheticEdition(w, i)
    const bad = checkEdition(e)
    if (bad.length) throw new Error(bad.join('\n'))
    writeAtomic(at('.rehearsal-data/editions', `${w}.json`), JSON.stringify(e, null, 1))
  })
  writeAtomic(at('.rehearsal-data/index.json'), JSON.stringify({ schema: 1, editions: WEEKS }))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { writeRehearsal(); console.log('가상 판을 만들었습니다: .rehearsal-data/') }
