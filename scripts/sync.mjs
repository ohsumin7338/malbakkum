import { createClient } from './lib/client.mjs'
import { run, publish } from './lib/pipeline.mjs'
import { tallies } from '../src/core/select.mjs'
import { at, env, readJson, writeAtomic } from './lib/util.mjs'

const probe = process.argv.includes('--probe')
const log = m => console.log(`  ${m}`)
const key = env('GENRANK_API_KEY')
if (!key) {
  console.log('실측 검증에만 API 키가 필요합니다. .env.local의 GENRANK_API_KEY에 직접 저장해 주세요. 채팅에 붙이지 마세요.')
  process.exit(3)
}
/** 화면에서 '마지막 확인'을 알려 주기 위한 기록. 실패해도 이전 판은 그대로다. */
const note = (state, message, found = {}) => {
  if (probe) return
  const checkedAt = new Date().toISOString(), log = readJson(at('data/status.json'))?.log ?? []
  writeAtomic(at('data/status.json'), JSON.stringify({ checkedAt, state, message, log: [{ at: checkedAt, state, ...found }, ...log].slice(0, 12) }, null, 1) + '\n')
}
/** 지난 판에 있던 독자. 새 판에서도 먼저 읽어 공유한 주소를 지킨다. */
const readers = () => { const w = readJson(at('data/index.json'))?.editions?.[0]; return (w && readJson(at(`data/editions/${w}.json`))?.atlas?.readers.map(r => r.slug)) || [] }
const cacheDir = at('.cache/genrank')
const client = createClient({ key, ledgerFile: at('.cache/genrank/ledger.json'), log })
try {
  const out = await run({ client, cacheDir, log, probe, keep: readers() })
  if (probe) {
    for (const r of out.probe) {
      const models = new Set(r.cells_4w.cells.map(c => c.model_id)), t = tallies(r)
      console.log(`\n${r.question.slug}\n  ${r.question.text}\n  ${r.week_start} 판, 산식 ${r.methodology_version}, 집계 ${r.cells_4w.from_week}~${r.cells_4w.to_week}, 모델 ${models.size}개`)
      const full = [...t.values()].filter(v => v.models.length === models.size).length
      console.log(`  책 ${t.size}권 중 모든 모델의 셀이 있는 책 ${full}권, 0회 언급 셀 ${r.cells_4w.cells.filter(c => c.mentions === 0).length}개`)
      for (const e of r.entities.filter(e => t.has(e.id)).sort((a, b) => t.get(b.id).hits - t.get(a.id).hits).slice(0, 8)) console.log(`  ${t.get(e.id).hits}/${t.get(e.id).n}  ${e.name}`)
    }
  } else if (!out.edition) {
    console.log('최근 네 판에서 쓸 수 있는 짝을 찾지 못했습니다. 이전에 공개한 판은 그대로 둡니다. 공개 준비 미완료.')
    note('empty', '새 판에서 쓸 수 있는 문제를 찾지 못했습니다.')
    process.exitCode = 2
  } else {
    const { changed } = publish(out.edition, at('data'))
    note('ok', '', { edition: out.edition.edition, questions: out.edition.atlas.asked, books: out.edition.summary.books, changed })
    log(`건너뛴 후보: ${JSON.stringify(out.skipped)}`)
    if (out.edition.edition !== out.latestWeek) log(`가장 최근 판 ${out.latestWeek}이 아니라 ${out.edition.edition} 판을 씁니다.`)
    console.log(`${changed ? '저장' : '변경 없음'}: ${out.edition.edition} 판, 문제 ${out.edition.pairs.length}개 (${out.edition.mode})`)
  }
  console.log(`API 요청 ${client.stats.calls}건, 오늘 ${client.ledger.dayCount}건`)
} catch (e) {
  note('failed', { quota: 'GenRank.com API 한도를 다 써서 확인을 미뤘습니다.', rate: 'GenRank.com API가 바빠서 확인을 미뤘습니다.', timeout: 'GenRank.com API 응답이 늦어 확인을 미뤘습니다.', unavailable: 'GenRank.com API가 응답하지 않았습니다.' }[e.kind] ?? '새 측정 자료를 확인하지 못했습니다.')
  console.error(`동기화 실패(${e.kind ?? e.name}): ${e.message}\n이전에 공개한 판은 그대로 둡니다.`)
  process.exitCode = 1
}
