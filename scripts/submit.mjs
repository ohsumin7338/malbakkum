// docs/SUBMIT.md 의 자동 구역만 현재 상태로 바꾼다. 없는 링크는 '아직 없음'으로 둔다.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { at, env, readJson, target, writeAtomic } from './lib/util.mjs'
const t = target(), index = readJson(path.join(t.dataDir, 'index.json')), e = index && readJson(path.join(t.dataDir, 'editions', `${index.editions[0]}.json`))
const report = readJson(at('test-results/report.json')), s = report?.stats
const git = (...a) => { const r = spawnSync('git', a, { cwd: at(), encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : '' }
const video = ['mp4', 'webm'].map(x => `demo/malbakkum-demo.${x}`).find(f => fs.existsSync(at(f)))
const site = env('NEXT_PUBLIC_SITE_URL') || readJson(at('package.json')).homepage
const lines = [
  '| 항목 | 상태 |', '|---|---|',
  `| 데이터 | ${t.real ? `실측 ${e.edition} 판, AI의 책 소개 ${e.intros}편, 책 ${e.books.length}권, 동기화 ${e.syncedAt.slice(0, 10)}` : '실측 없음. 가상 자료로 내부 리허설만 했음'} |`,
  `| 브라우저 테스트 | ${s ? `통과 ${s.expected}, 실패 ${s.unexpected}, 건너뜀 ${s.skipped} (${t.real ? '실측 판' : '가상 자료'})` : '기록 없음'} |`,
  `| 배포 주소 | ${site || '아직 없음'} |`, `| 저장소 | ${git('remote', 'get-url', 'origin') || '아직 없음'} |`, '| 제출할 커밋 | 제출 직전 저장소의 main 최신 커밋 주소(…/commit/…). 배포된 커밋과 같아야 함 |',
  `| 제출용 시연 영상 | ${t.real && video ? `${video} (공개한 영상은 이전 판. 새 파일로 교체 필요)` : '아직 없음. 가상 자료 리허설 영상은 제출할 수 없음'} |`,
]
const f = at('docs/SUBMIT.md'), text = fs.readFileSync(f, 'utf8')
writeAtomic(f, text.replace(/(<!-- auto -->)[\s\S]*?(<!-- \/auto -->)/, `$1\n${lines.join('\n')}\n$2`))
console.log('docs/SUBMIT.md의 상태표를 갱신했습니다')
