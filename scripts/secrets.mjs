// 저장소에 올라갈 파일과 브라우저로 나가는 파일에 키가 없는지 본다. 값은 출력하지 않는다.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { at, env, target } from './lib/util.mjs'
const key = env('GENRANK_API_KEY'), hit = []
const walk = d => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? (['node_modules', '.git', '.cache'].includes(e.name) ? [] : walk(path.join(d, e.name))) : [path.join(d, e.name)])) : [])
const git = spawnSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: at(), encoding: 'utf8' })
const tracked = git.status === 0 ? git.stdout.split('\n').filter(Boolean).map(f => at(f)).filter(f => fs.existsSync(f)) : walk(at()).filter(f => !/^(node_modules|\.next[^\\/]*|\.git|\.cache|test-results|playwright-report)[\\/]|^\.env(\.(?!example)|$)/.test(path.relative(at(), f)))
for (const f of [...tracked, ...walk(at(target().distDir, 'static')), ...walk(at(target().distDir, 'server/app'))]) { const s = fs.readFileSync(f, 'latin1'); if (/grk_[A-Za-z0-9_-]{12,}/.test(s) || (key && s.includes(key))) hit.push(path.relative(at(), f)) }
if (tracked.some(f => /(^|[\\/])\.env(\.(?!example)|$)/.test(f))) hit.push('.env 파일이 git에 잡힙니다')
console.log(hit.length ? `키로 보이는 값: ${hit.join(', ')}` : `키 노출 없음 (저장소 파일 ${tracked.length}개와 빌드 결과 확인)`)
process.exit(hit.length ? 1 : 0)
