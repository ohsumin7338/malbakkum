import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const at = (...p) => path.join(ROOT, ...p)
export const readJson = (f, fallback = null) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { if (e.code === 'ENOENT') return fallback; throw e } }

/** 임시 파일에 다 쓴 다음 이름을 바꾼다. 중간에 끊겨도 이전 파일이 남는다. */
export function writeAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, text)
  fs.renameSync(tmp, file)
}

/** .env.local 에서 값을 읽는다. 값은 어디에도 출력하지 않는다. */
export function env(name) {
  if (process.env[name]) return process.env[name].trim()
  for (const f of ['.env.local', '.env']) {
    const file = at(f)
    if (!fs.existsSync(file)) continue
    const line = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).find(l => l.trim().startsWith(`${name}=`))
    const v = line?.slice(line.indexOf('=') + 1).trim().replace(/^(['"])(.*)\1$/, '$2')
    if (v) return v
  }
  return ''
}

/** 실측 판이 있으면 그것, 없으면 가상 자료로 하는 내부 리허설. */
export function target() {
  const index = readJson(at('data/index.json'))
  if (index?.editions?.length) return { real: true, dataDir: at('data'), distDir: '.next' }
  return { real: false, dataDir: at('.rehearsal-data'), distDir: '.next-rehearsal' }
}
