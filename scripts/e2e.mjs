import { build, node, serve } from './lib/app.mjs'
import { at, target } from './lib/util.mjs'
if (!target().real) (await import('./rehearsal-data.mjs')).writeRehearsal()
if (process.argv.includes('--build') && build()) process.exit(1)
const app = await serve()
let code = 1
try { code = node([at('node_modules/@playwright/test/cli.js'), 'test', ...process.argv.slice(2).filter(a => a !== '--build')], { ...process.env, BASE_URL: app.url }) } finally { app.stop() }
process.exit(code)
