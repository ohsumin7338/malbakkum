import { createClient } from './lib/client.mjs'
import { publish, run } from './lib/pipeline.mjs'
import { at, env, readJson, writeAtomic } from './lib/util.mjs'
const log = m => console.log(`  ${m}`), key = env('GENRANK_API_KEY')
if (!key) { console.log('자료를 새로 받을 때만 API 키가 필요합니다. .env.local의 GENRANK_API_KEY에 직접 저장해 주세요. 채팅에 붙이지 마세요.'); process.exit(3) }
/** 화면에서 '마지막 확인'을 알려 주기 위한 기록. 실패해도 이전 판은 그대로다. */
const note = (state, message, found = {}) => { const checkedAt = new Date().toISOString(), past = readJson(at('data/status.json'))?.log ?? []; writeAtomic(at('data/status.json'), JSON.stringify({ checkedAt, state, message, log: [{ at: checkedAt, state, ...found }, ...past].slice(0, 12) }, null, 1) + '\n') }
const client = createClient({ key, ledgerFile: at('.cache/genrank/ledger.json'), log })
try {
  const { edition } = await run({ client, cacheDir: at('.cache/genrank'), log })
  if (!edition) { console.log('쓸 수 있는 자료를 찾지 못했습니다. 이전 판은 그대로 둡니다.'); note('empty', '새 판에서 쓸 수 있는 자료를 찾지 못했습니다.'); process.exitCode = 2 } else {
    const { changed } = publish(edition, at('data')); note('ok', '', { edition: edition.edition, questions: edition.questions.length, answers: edition.answers, intros: edition.intros, books: edition.books.length, changed })
    console.log(`${changed ? '저장' : '변경 없음'}: ${edition.edition} 판, 답 ${edition.answers}편에서 책 소개 ${edition.intros}편, 객석을 채운 책 ${edition.books.length}권`)
  }
} catch (e) {
  note('failed', { quota: 'GenRank.com API 한도를 다 써서 확인을 미뤘습니다.', rate: 'GenRank.com API가 바빠서 확인을 미뤘습니다.', timeout: 'GenRank.com API 응답이 늦어 확인을 미뤘습니다.', unavailable: 'GenRank.com API가 응답하지 않았습니다.' }[e.kind] ?? '새 측정 자료를 확인하지 못했습니다.')
  console.error(`동기화 실패(${e.kind ?? e.name}): ${e.message}\n이전에 공개한 판은 그대로 둡니다.`); process.exitCode = 1
}
console.log(`API 요청 ${client.stats.calls}건, 오늘 ${client.ledger.dayCount}건`)
