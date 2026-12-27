// 동기화부터 제출자료까지 한 번에. 키나 권한이 없어도 할 수 있는 일은 끝까지 한다.
import fs from 'node:fs'
import { build, node, NEXT } from './lib/app.mjs'
import { at, target } from './lib/util.mjs'
const results = []
const step = (name, retry, f) => { console.log(`\n■ ${name}`); let c; try { c = f() } catch (e) { console.error(e.message); c = 1 } const state = c === 0 ? 'pass' : c === 3 ? 'blocked' : 'fail'; results.push([state, name, retry]); return state === 'pass' }
if (!fs.existsSync(at('node_modules'))) { console.log('먼저 npm install 을 실행하세요.'); process.exit(1) }

step('데이터 동기화', 'npm run sync', () => node(['scripts/sync.mjs']))
step('데이터 검증', 'npm run validate', () => node(['scripts/validate.mjs']))
if (!target().real) { console.log('\n실측 판이 없어 이후 단계는 가상 자료로 하는 내부 리허설입니다.'); node(['scripts/rehearsal-data.mjs']) }
step('단위 테스트', 'npm test', () => node(['--test', ...fs.readdirSync(at('tests/unit')).map(f => `tests/unit/${f}`)]))
step('타입 검사', 'npm run typecheck', () => { node([NEXT, 'typegen']); return node([at('node_modules/typescript/bin/tsc'), '--noEmit']) })
step('린트', 'npm run lint', () => node([at('node_modules/eslint/bin/eslint.js'), '.']))
const built = step('빌드', 'npm run ready', build)
step('키 노출 검사', 'node scripts/secrets.mjs', () => node(['scripts/secrets.mjs']))
if (built) {
  const { chromium } = await import('@playwright/test')
  if (!fs.existsSync(chromium.executablePath())) node([at('node_modules/@playwright/test/cli.js'), 'install', 'chromium'])
  step('브라우저 테스트와 화면 캡처', 'npm run e2e', () => node(['scripts/e2e.mjs']))
  step(target().real ? '시연 영상 초안' : '시연 영상 리허설(제출 불가)', 'npm run video', () => node(['scripts/video.mjs']))
}
step('제출자료 갱신', 'node scripts/submit.mjs', () => node(['scripts/submit.mjs']))
console.log('\n결과'); for (const [s, n, r] of results) console.log(`  ${s.padEnd(8)}${n}${s === 'pass' ? '' : `  다시 실행: ${r}`}`)
if (!target().real) console.log('\n공개 준비 미완료: 실측 판이 없습니다. .env.local에 GENRANK_API_KEY를 저장하고 npm run ready를 다시 실행하세요.')
process.exit(results.some(([s]) => s === 'fail') ? 1 : 0)
