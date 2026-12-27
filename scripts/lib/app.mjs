// 운영 빌드를 띄우고 끄는 도우미. npm.cmd 대신 node로 직접 실행해 Windows에서도 같다.
import { spawn, spawnSync } from 'node:child_process'
import net from 'node:net'
import { at, target } from './util.mjs'

export const NEXT = at('node_modules/next/dist/bin/next')
export function appEnv(t = target()) {
  const e = { ...process.env, MALBAKKUM_DIST: t.distDir, NEXT_TELEMETRY_DISABLED: '1' }
  delete e.GENRANK_API_KEY
  if (!t.real) Object.assign(e, { MALBAKKUM_DATA_DIR: t.dataDir, MALBAKKUM_REHEARSAL: '1' })
  return e
}
export const node = (args, env = process.env) => spawnSync(process.execPath, args, { cwd: at(), env, stdio: 'inherit' }).status ?? 1
export const build = () => node([NEXT, 'build'], appEnv())
const freePort = () => new Promise(ok => { const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)) }) })
export async function serve() {
  const port = await freePort(), url = `http://localhost:${port}`
  const p = spawn(process.execPath, [NEXT, 'start', '-p', String(port)], { cwd: at(), env: appEnv(), stdio: ['ignore', 'ignore', 'inherit'] })
  for (let i = 0; ; i++) {
    try { if ((await fetch(url)).ok) break } catch { /* 아직 뜨는 중 */ }
    if (i > 80 || p.exitCode !== null) { p.kill(); throw new Error('앱이 뜨지 않았습니다. 먼저 빌드하세요.') }
    await new Promise(r => setTimeout(r, 250))
  }
  return { url, stop: () => p.kill() }
}
