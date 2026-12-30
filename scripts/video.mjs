// 실제 앱을 조작하며 화면을 녹화한다. 자막과 효과음, 약 1분. 효과음은 앱의 코 고는 소리와 같은 식으로 만든다.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import { serve } from './lib/app.mjs'
import { at, readJson } from './lib/util.mjs'

const edition = readJson(at(`data/editions/${readJson(at('data/index.json')).editions[0]}.json`)), book = edition.books.find(b => b.name === '사피엔스') ?? edition.books[0]
const ffmpeg = [process.env.FFMPEG_PATH, 'ffmpeg'].find(f => f && spawnSync(f, ['-version']).status === 0)
if (!ffmpeg) { console.log('영상을 만들려면 ffmpeg가 필요합니다.'); process.exit(3) }
const out = at('demo'), tmp = at('.cache/video'), name = 'malbakkum-demo', num = n => n.toLocaleString('ko-KR')
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true })

const app = await serve(), browser = await chromium.launch()
const context = await browser.newContext({ baseURL: app.url, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'] })
const page = await context.newPage()
await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#cap{position:fixed;inset:auto 0 0;z-index:9;pointer-events:none;margin:0;border:0;width:100%;max-width:none;box-sizing:border-box;padding:16px 40px;background:#FFD35C;color:#17151F;font:600 24px/1.5 "IBM Plex Sans KR",sans-serif;text-align:center}#cap:empty{display:none}html{scrollbar-width:none;scroll-padding-top:12px}body{padding-bottom:120px}[data-stage] h1{font-size:44px!important}#cur{position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:30px;height:38px;transition:transform .38s cubic-bezier(.3,.7,.3,1)}#cur i{position:absolute;left:-19px;top:-19px;width:42px;height:42px;border:4px solid #FF6A3D;border-radius:50%;opacity:0}#cur.on i{animation:tap .45s ease-out}@keyframes tap{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(1.3)}}'; document.head.append(s) }))

const frames = []; let live = false, base = 0, total = 0
let timer = null, busy = false
/** 실제 화면을 초당 약 12장 찍는다. 앞뒤 이동 중에는 멈춘다. */
const roll = () => { live = true; base = Date.now(); timer = setInterval(async () => { if (busy || !live) return; busy = true; const s = Date.now(); try { const b = await page.screenshot({ type: 'jpeg', quality: 92, timeout: 1500 }); if (live) { const f = path.join(tmp, `${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(f, b); frames.push({ f, t: total + (s - base) / 1000 }) } } catch { /* 이동 중 */ } busy = false }, 80) }
/** 찍던 화면이 끝난 뒤에 자른다. 안 그러면 페이지를 옮길 때 녹화가 멈춘다. */
const cut = async () => { live = false; clearInterval(timer); total += (Date.now() - base) / 1000; while (busy) await page.waitForTimeout(20) }
const clock = () => total + (live ? (Date.now() - base) / 1000 : 0)
/** 자막은 팝오버로 띄워 전체 화면 대화상자 위에도 보인다. */
const say = text => page.evaluate(v => { document.getElementById('cap')?.remove(); const c = Object.assign(document.createElement('div'), { id: 'cap', textContent: v }); c.popover = 'manual'; c.setAttribute('aria-hidden', 'true'); (document.querySelector('dialog[open]') ?? document.body).append(c); if (v) c.showPopover() }, text)
/** 화면에 커서를 그린다. 실제로 누르는 위치를 따라가고, 누를 때 원이 퍼진다. */
const cursor = () => page.evaluate(() => {
  let c = document.getElementById('cur')
  if (!c) { c = document.createElement('div'); c.id = 'cur'; c.popover = 'manual'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<i></i><svg width="30" height="38" viewBox="0 0 15 19"><path d="M1 1v14l3.6-3.2 2.3 5.4 2.6-1.1-2.3-5.3H12z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>'; c.style.transform = window.__cur ?? 'translate(900px,420px)' }
  const home = document.querySelector('dialog[open]') ?? document.body
  if (c.parentElement !== home) home.append(c)
  if (c.matches(':popover-open')) c.hidePopover()
  c.showPopover()
})
const tap = async l => {
  await l.waitFor(); await cursor()
  const inView = await l.evaluate(e => { const r = e.getBoundingClientRect(); return r.top > 10 && r.bottom < innerHeight - 90 })
  if (!inView) { await l.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await page.waitForTimeout(650) }
  const b = await l.boundingBox(), x = b.x + Math.min(b.width * .5, 170), y = b.y + b.height * .55
  await page.evaluate(([x, y]) => { const c = document.getElementById('cur'); window.__cur = `translate(${x}px,${y}px)`; c.style.transform = window.__cur }, [x, y])
  await page.waitForTimeout(480)
  await page.evaluate(() => { const c = document.getElementById('cur'); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on') })
  await page.waitForTimeout(140); await l.click(); await cursor().catch(() => {})
}
const btn = n => page.getByRole('button', { name: n }), events = []
/** 잠든 사람이 늘면 코 고는 소리, 줄면 깨는 소리 */
await page.exposeFunction('__ev', (type, n) => { if (live) events.push({ t: clock(), type, n }) })
await page.addInitScript(`window.webkitSpeechRecognition = window.SpeechRecognition = class extends EventTarget { static async available() { return 'available' } start() { window.__rec = this } stop() {} abort() {} }; addEventListener('DOMContentLoaded', () => { const e = document.querySelector('[data-stage]'); if (!e) return; let was = +e.dataset.asleep; new MutationObserver(() => { const n = +e.dataset.asleep; if (n !== was) window.__ev(n > was ? 'snore' : 'ding', Math.abs(n - was)); was = n }).observe(e, { attributes: true, attributeFilter: ['data-asleep'] }) })`)
const open = async u => { await page.goto(u); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500) }, wait = ms => page.waitForTimeout(ms), up = () => page.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }))
const reply = async t => { const f = page.getByLabel('내 대답'); await tap(f); await f.pressSequentially(t, { delay: 55 }); await wait(700); await tap(page.locator('[data-answer]')); await up(); await wait(1900) }

try {
  await open('/'); await say('내일 책을 소개하나요? 책부터 고릅니다'); roll(); await wait(1600); const f = page.getByLabel('어떤 책을 소개하나요?'); await tap(f); await f.pressSequentially(book.name.slice(0, 3), { delay: 130 }); await wait(700); await tap(page.locator('[data-door] li a').first()); await cut()
  await page.waitForURL(/book/); await page.reload(); await page.evaluate(() => document.fonts.ready); await say('먼저 AI가 써 준 대로 소개해 봅니다'); roll(); await page.locator('[data-ask]').waitFor({ timeout: 20000 }); await wait(1200)
  await say('관객 한 명은 이 책을 추천한 실제 AI의 답 한 편. 자기가 한 말을 들으면 잡니다'); await tap(page.locator('[data-seat="7"] svg')); await wait(3000)
  await say('잠든 관객이 묻습니다. 대답이 AI의 문장을 한 줄씩 밀어냅니다'); await reply('막차 끊긴 신촌역 벤치에서 읽었습니다.')
  await say(`AI는 책을 ${num(edition.intros)}번 소개하면서 “울었다”고 한 적이 ${edition.never['울었다']}번입니다`); await tap(page.locator('[data-spark="울었다"]')); await wait(900); await tap(page.locator('[data-answer]')); await up(); await wait(1900)
  const top = book.words[0]; await say(`흔한 말을 쓰면 바로 다시 좁니다. ‘${top.s}’는 소개 ${book.n}편 중 ${top.t}편에 나온 말입니다`); const g = page.getByLabel('내 대답'); await tap(g); await g.pressSequentially(`${top.s} 선생님이`, { delay: 110 }); await wait(2300); await g.fill(''); await say('읽은 사람만 할 수 있는 말로 바꿉니다'); await reply('수업 시간에 졸던 짝꿍이 떠올랐습니다.'); await reply('그날 밤 짝꿍에게 먼저 연락했습니다.')
  await say('네 번 대답하면 내 소개가 완성됩니다'); await wait(2600); await page.locator('[data-line="3"]').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await wait(2200)
  await say('소리 내어 말하면 객석이 바로 반응합니다 (시험용 받아쓰기로 시연)'); await tap(btn('소리 내어 한 번 해 보기')); await wait(700)
  for (const t of ['막차 끊긴', '막차 끊긴 신촌역 벤치에서 읽었습니다', '막차 끊긴 신촌역 벤치에서 읽었습니다 짝꿍이 떠올랐습니다']) { await page.evaluate(v => window.__rec.onresult({ results: [Object.assign([{ transcript: v }], { isFinal: true })] }), t); await wait(900) } await tap(btn('다 말했습니다')); await wait(1200)
  await say('시작 10분 전에 대본이 뜨도록 캘린더에 넣습니다'); await page.locator('[data-bring]').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await wait(900); await tap(btn('캘린더에 넣기')); await wait(1700); await cut()
  await open('/'); await say('데이터 출처 GenRank.com.  malbakkum.vercel.app'); roll(); await wait(3600); await cut()
} finally { await context.close(); await browser.close(); app.stop() }

const gap = Math.max(...frames.map((x, i) => (frames[i + 1]?.t ?? total) - x.t)); if (gap > 2) { console.error(`녹화가 ${gap.toFixed(1)}초 멈췄습니다. 다시 실행하세요.`); process.exit(1) }
// 효과음
const hz = 44100, pcm = new Float32Array(Math.ceil(total * hz) + hz), add = (at, len, f) => { const s = Math.floor(at * hz); for (let i = 0; i < len * hz && s + i < pcm.length; i++) pcm[s + i] += f(i / hz) }
let low = 0; for (const { t, type, n } of events) if (type === 'snore') { const g = Math.min(1, .35 + n / 14); add(t, 1.1, x => { low += (Math.random() * 2 - 1 - low) * (.035 + .03 * x); return low * 2.6 * g * Math.sin(Math.PI * x / 1.1) ** 2 * (.55 + .45 * Math.sin(2 * Math.PI * 27 * x)) }) } else for (const [k, f] of [660, 990].entries()) add(t + k * .08, .4, x => .13 * Math.exp(-x * 9) * Math.sin(2 * Math.PI * f * x))
const wav = Buffer.alloc(44 + pcm.length * 2); wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcm.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(hz, 24); wav.writeUInt32LE(hz * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length * 2, 40); pcm.forEach((v, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 30000), 44 + i * 2)); fs.writeFileSync(path.join(tmp, 'a.wav'), wav)
fs.writeFileSync(path.join(tmp, 'list.txt'), frames.map((x, i) => `file '${x.f.replaceAll('\\', '/')}'\nduration ${Math.max(.02, (frames[i + 1]?.t ?? total) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replaceAll('\\', '/')}'\n`)
const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-i', path.join(tmp, 'a.wav'), '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '128k', '-t', total.toFixed(2), '-movflags', '+faststart', path.join(out, `${name}.mp4`)], { stdio: 'inherit' }); if (r.status) process.exit(1)
fs.rmSync(tmp, { recursive: true, force: true }); console.log(`영상: demo/${name}.mp4 (${total.toFixed(0)}초, 화면 ${frames.length}장, 효과음 ${events.length}번)`)
