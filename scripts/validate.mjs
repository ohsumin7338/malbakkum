import fs from 'node:fs'
import { checkEdition } from '../src/core/edition.mjs'
import { at, env, readJson } from './lib/util.mjs'

const index = readJson(at('data/index.json'))
if (!index?.editions?.length) { console.log('실측 판이 아직 없습니다.'); process.exit(3) }
let bad = 0
for (const w of index.editions) {
  const e = readJson(at(`data/editions/${w}.json`))
  const problems = checkEdition(e)
  if (e?.synthetic) problems.push('가상 자료가 data/에 들어 있습니다')
  if (e && e.edition !== w) problems.push('파일 이름과 판이 다릅니다')
  problems.forEach(p => console.log(`  ${w}: ${p}`)); bad += problems.length
}
const key = env('GENRANK_API_KEY')
if (key) for (const f of fs.readdirSync(at('data'), { recursive: true })) {
  const p = at('data', String(f)); if (fs.statSync(p).isFile() && fs.readFileSync(p, 'utf8').includes(key)) { console.log(`  키가 들어 있습니다: ${f}`); bad++ }
}
console.log(bad ? `문제 ${bad}건` : `판 ${index.editions.length}개 정상`)
process.exit(bad ? 1 : 0)
