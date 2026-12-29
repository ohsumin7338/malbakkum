// 실제 앱을 조작하며 화면을 녹화한다. 무음, 자막, 약 1분 10초. 실측 판이 없으면 '내부 리허설' 파일로 따로 만든다.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import { serve } from './lib/app.mjs'
import { allWays, dailyWays, factsOf, nameOf, wayBetween } from '../src/core/way.mjs'
import { at, readJson, target } from './lib/util.mjs'

const t = target(), index = readJson(path.join(t.dataDir, 'index.json')), edition = readJson(path.join(t.dataDir, 'editions', `${index.editions[0]}.json`))
const atlas = edition.atlas, has = s => atlas.readers.some(r => r.slug === s)
const A = 'books-romance-best-general', B = 'leadership-books-ko', known = has(A) && has(B) ? wayBetween(atlas, A, B) : null
const way = known?.stones.length === 2 ? known : dailyWays(atlas).find(w => w.stones.length === 2) ?? dailyWays(atlas)[0], from = way.readers[0].slug, to = way.readers.at(-1).slug
const ffmpeg = [process.env.FFMPEG_PATH, 'ffmpeg'].find(f => f && spawnSync(f, ['-version']).status === 0)
const out = at('demo'), tmp = at('.cache/video'), name = t.real ? 'malbakkum-demo' : 'rehearsal-not-for-submission'
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true })

const app = await serve(), browser = await chromium.launch()
const context = await browser.newContext({ baseURL: app.url, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'], ...(ffmpeg ? {} : { recordVideo: { dir: tmp, size: { width: 1280, height: 720 } } }) })
const page = await context.newPage()
await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#cap{position:fixed;inset:auto 0 0;z-index:9;pointer-events:none;margin:0;border:0;width:100%;max-width:none;box-sizing:border-box;padding:16px 40px;background:#1D2128;color:#F5F7F7;font:600 24px/1.5 "IBM Plex Sans KR",sans-serif;text-align:center}#cap:empty{display:none}html{scrollbar-width:none;scroll-padding-top:12px}body{padding-bottom:120px}#cur{position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;pointer-events:none;width:30px;height:38px;transition:transform .38s cubic-bezier(.3,.7,.3,1)}#cur i{position:absolute;left:-19px;top:-19px;width:42px;height:42px;border:4px solid #B4233C;border-radius:50%;opacity:0}#cur.on i{animation:tap .45s ease-out}@keyframes tap{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(1.3)}}'; document.head.append(s) }))

const frames = []; let live = false, base = 0, total = 0
let timer = null, busy = false
/** 실제 화면을 초당 약 12장 찍는다. 앞뒤 이동 중에는 멈춘다. */
const roll = () => { live = true; base = Date.now(); timer = setInterval(async () => { if (busy || !live) return; busy = true; const s = Date.now(); try { const b = await page.screenshot({ type: 'jpeg', quality: 92, timeout: 1500 }); if (live) { const f = path.join(tmp, `${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(f, b); frames.push({ f, t: total + (s - base) / 1000 }) } } catch { /* 이동 중 */ } busy = false }, 80) }
/** 찍던 화면이 끝난 뒤에 자른다. 안 그러면 페이지를 옮길 때 녹화가 멈춘다. */
const cut = async () => { live = false; clearInterval(timer); total += (Date.now() - base) / 1000; while (busy) await page.waitForTimeout(20) }
const clock = () => total + (live ? (Date.now() - base) / 1000 : 0)
const until = async s => { const left = s - clock(); if (left > 0) await page.waitForTimeout(left * 1000) }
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
const btn = n => page.getByRole('button', { name: n })
const site = (readJson(at('package.json')).homepage ?? '말바꿈').replace('https://', '')
const credit = t.real ? 'GenRank.com API' : '가상 자료(실측 아님)'

try {
  const url = (x, y) => `/way/${encodeURIComponent(x)}/${encodeURIComponent(y)}`, stage = page.locator('ol[data-count]'), box = i => page.locator(`[data-person="${i}"] textarea`)
  const top = l => l.evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 16, behavior: 'smooth' }))
  const mid = way.readers[1].slug, F = nameOf(way.readers[0]), T = nameOf(way.readers.at(-1))
  // 첫 장면: 가장 먼 두 독자
  const long = allWays(atlas).flatMap(w => (w.way && w.way.stones.length < 4 ? [w.way] : [])).sort((x, y) => y.stones.length - x.stones.length || Number(y.stones[0].book.name === '어린 왕자') - Number(x.stones[0].book.name === '어린 왕자'))[0], lead = long.stones.length > 2 ? 5 : 0
  if (lead) { await page.goto(url(long.readers[0].slug, long.readers.at(-1).slug)); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); await say(`${nameOf(long.readers[0])}에서 ${nameOf(long.readers.at(-1))}까지, ${long.stones.map(s => `『${s.book.name}』`).join(' ')}`); await page.waitForTimeout(300); roll(); await until(lead); await cut() }
  // 마지막 사람을 바꾸면 길이 다시 놓인다
  await page.goto(url(from, way.readers.length > 2 ? mid : to)); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500); await say(`${F}만 읽는 사람에게, ${T}까지 권할 수 있을까요?`); await page.waitForTimeout(300)
  roll(); await until(lead + 2); await tap(page.locator('[data-end="1"]')); await page.keyboard.press('Escape'); await page.locator('[data-end="1"]').selectOption(to); await until(lead + 5.5)
  // 데이터
  await say(`${credit}: 두 질문에 두 번 이상 함께 나온 책은 없지만, 한 사람을 거치면 이어집니다`); await top(stage); await until(lead + 11)
  // 쓰기
  await say('첫마디는 빌려 드립니다. 낱말 하나를 누르면 다음 사람에게 할 말이 됩니다'); await page.waitForTimeout(1600)
  const word = i => page.locator(`[data-person="${i}"] [data-take]`); let last = ''
  for (let i = 0; i < way.readers.length - 1; i++) { const w = word(i).nth(i ? 1 : 0); last = await w.getAttribute('data-take'); await tap(w); await page.waitForTimeout(1900) }
  await say('마지막 한마디는 내 말로 고쳐 봅니다'); const end = way.readers.length - 1; await tap(page.locator(`[data-person="${end}"] [data-edit]`)); await box(end).fill(''); await box(end).pressSequentially(`‘${last}’라는 말, 회의에서 먼저 꺼내 보세요.`, { delay: 60 })
  await say('이어받은 말은 책등에 꽂힙니다'); await page.waitForTimeout(2600)
  // 접기
  await say('가운데를 접으면, 첫마디와 끝마디가 마주 봅니다'); await tap(btn(/가운데를 접어/)); await page.waitForTimeout(3600)
  await say('결과에 맞는 지금 할 일을 하나만 알려 줍니다'); await page.locator('[data-todo]').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await page.waitForTimeout(1800)
  await tap(btn('한 장으로 남기기')); await page.locator('[data-card] img').waitFor(); await say('내일 모임에서 볼 한 장. 그림과 대본으로 가져갑니다'); await page.locator('[data-card]').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'smooth' })); await page.waitForTimeout(3600); await cut()
  // 접어서 넘기기
  if (way.readers.length > 2) {
    await page.goto(`/relay#from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`); await page.evaluate(() => document.fonts.ready); await say('여럿이면 접어서 넘깁니다. 다음 사람은 말 하나만 봅니다'); await page.waitForTimeout(400); roll()
    const area = page.locator('textarea'); await tap(area); await area.pressSequentially('답장을 썼다 지운 밤, 어디로 걸어가 봤나요?', { delay: 35 }); await tap(page.locator('[data-word="답장을"]')); await tap(btn('접어서 옆 사람에게 폰 건네기')); await page.waitForTimeout(900)
    await tap(btn('받았어요')); await say('앞 문장은 접혀 있고, 넘어온 말은 ‘답장을’ 하나뿐입니다 (기능 시연)'); await page.waitForTimeout(1500)
    await tap(area); await area.pressSequentially('답장을 기다리는 사람에게 먼저 물어보세요.', { delay: 35 }); await tap(page.locator('[data-word="먼저"]')); await tap(btn('접어서 옆 사람에게 폰 건네기')); await page.waitForTimeout(500); await tap(btn('받았어요'))
    await say('세 번째 사람에게는 ‘먼저’만 보입니다 (기능 시연)'); await tap(area); await area.pressSequentially('먼저 묻는 팀장이 회의를 바꿉니다.', { delay: 35 }); await tap(btn('다 썼어요, 펼치러 가기')); await say('끝까지 가서 다 같이 펼칩니다'); await page.waitForTimeout(500); await tap(btn('펼쳐 보기')); await page.waitForTimeout(3600); await cut()
  }
  // 못 건넌 책
  const f = factsOf(atlas), lost = f.stuck[0]?.top
  if (lost) { await page.goto('/findings'); await page.evaluate(() => document.fonts.ready); await say(`${lost.n}번 중 ${lost.hits}번 나온 『${lost.book.name}』, 나머지 질문 ${atlas.asked - 1}개에서는 0번`); await page.waitForTimeout(400); roll(); await page.waitForTimeout(1200); await top(page.locator('#stuck')); await page.waitForTimeout(3000); await cut() }
  // 다시 올 이유
  await page.goto('/'); await page.evaluate(() => document.fonts.ready); await page.evaluate(() => document.getElementById('shelf').scrollIntoView({ behavior: 'instant' })); await say('건넌 책은 내 책장에 꽂히고, 자정마다 새로운 두 사람이 옵니다'); await page.waitForTimeout(900); roll(); await page.waitForTimeout(3800); await cut()
  await page.goto(url(from, to)); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500); await say(`당신은 누구에게서 누구에게로 건너가 볼까요?  ${site}`); roll(); await page.waitForTimeout(4500); await cut()
} finally { await context.close(); await browser.close(); app.stop() }

const gap = ffmpeg ? Math.max(...frames.map((x, i) => (frames[i + 1]?.t ?? total) - x.t)) : 0
if (gap > 2) { console.error(`녹화가 ${gap.toFixed(1)}초 멈췄습니다. 영상을 만들지 않았습니다. 다시 실행하세요.`); process.exit(1) }
if (ffmpeg) {
  const list = frames.map((x, i) => `file '${x.f.replaceAll('\\', '/')}'\nduration ${Math.max(.02, (frames[i + 1]?.t ?? total) - x.t).toFixed(3)}`).join('\n') + `\nfile '${frames.at(-1).f.replaceAll('\\', '/')}'\n`
  fs.writeFileSync(path.join(tmp, 'list.txt'), list)
  const file = path.join(out, `${name}.mp4`)
  const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-vf', 'fps=30,scale=1920:1080,format=yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-t', total.toFixed(2), '-movflags', '+faststart', file], { stdio: 'inherit' })
  if (r.status) process.exit(1)
  fs.rmSync(tmp, { recursive: true, force: true })
  console.log(`영상: demo/${name}.mp4 (${total.toFixed(0)}초, 화면 ${frames.length}장)`)
} else {
  const webm = fs.readdirSync(tmp).find(f => f.endsWith('.webm')); fs.copyFileSync(path.join(tmp, webm), path.join(out, `${name}.webm`))
  console.log(`ffmpeg가 없어 WebM으로 남겼습니다: demo/${name}.webm\nMP4로 바꾸려면 ffmpeg를 설치하고 npm run video를 다시 실행하세요.`)
}
