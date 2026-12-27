// 실제 앱을 조작하며 화면을 녹화한다. 무음, 자막, 약 50초. 실측 판이 없으면 '내부 리허설' 파일로 따로 만든다.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { chromium } from '@playwright/test'
import { serve } from './lib/app.mjs'
import { openerOf } from '../src/core/select.mjs'
import { at, readJson, target } from './lib/util.mjs'

const t = target(), index = readJson(path.join(t.dataDir, 'index.json')), edition = readJson(path.join(t.dataDir, 'editions', `${index.editions[0]}.json`))
const pair = edition.pairs[0], opener = openerOf(pair), url = `/play/${edition.edition}/${pair.id}`
const ffmpeg = [process.env.FFMPEG_PATH, 'ffmpeg'].find(f => f && spawnSync(f, ['-version']).status === 0)
const out = at('demo'), tmp = at('.cache/video'), name = t.real ? 'malbakkum-demo' : 'rehearsal-not-for-submission'
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true }); fs.mkdirSync(out, { recursive: true })

const app = await serve(), browser = await chromium.launch()
const context = await browser.newContext({ baseURL: app.url, viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5, locale: 'ko-KR', permissions: ['clipboard-read', 'clipboard-write'], ...(ffmpeg ? {} : { recordVideo: { dir: tmp, size: { width: 1280, height: 720 } } }) })
const page = await context.newPage()
await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '#cap{position:fixed;inset:auto 0 0;z-index:9;pointer-events:none;margin:0;border:0;width:100%;max-width:none;box-sizing:border-box;padding:16px 40px;background:#192B26;color:#F8F5EC;font:600 24px/1.5 "IBM Plex Sans KR",sans-serif;text-align:center}#cap:empty{display:none}html{scrollbar-width:none;scroll-padding-top:12px}body{padding-bottom:120px}'; document.head.append(s) }))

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
const show = async l => { await l.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await page.waitForTimeout(700) }
const btn = n => page.getByRole('button', { name: n })
const intoWrite = async () => { if (opener) { await page.locator(`[data-choice=${opener.side}]`).click(); await page.waitForTimeout(500) } }
const credit = t.real ? 'GenRank.com API' : '가상 자료(실측 아님)'

try {
  // 0~5초: 같은 두 문장이 접혀 사라진다
  await page.goto(url); await page.evaluate(() => document.fonts.ready); await intoWrite(); if (opener) await btn('이번엔 내가 두 사람에게 말하기').click()
  await btn('연습 예문으로 먼저 보기').click(); await page.waitForTimeout(900)
  await page.locator('[data-result]').evaluate(e => e.scrollIntoView({ block: 'start' })); await say('분명 다른 사람한테 말했는데, 왜 똑같지?'); await page.waitForTimeout(400)
  roll(); await until(1.5); await btn('같은 말 접기').click(); await until(5); await cut()
  // 5~13초: 첫 문제
  await page.goto('/'); await page.evaluate(() => document.fonts.ready); await say(opener ? '이 첫마디는 두 독자 중 누구에게 한 말일까요?' : '같은 책을 묻는 두 독자가 있습니다'); await page.waitForTimeout(300)
  roll(); await until(9.5); await intoWrite(); await page.locator('[data-proof="0"]').waitFor({ timeout: 3000 }).catch(() => {})
  await until(12.5)
  // 13~22초: 근거와 옆자리 책
  if (await page.locator('[data-proof="0"]').count()) { await say(`${credit}: 두 질문에 같은 책이 나왔습니다`); await show(page.locator('#proof')); await page.locator('#proof').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'smooth' })); await until(16.5); await say('독자마다 함께 나온 옆자리 책은 다릅니다. 여기서 말할 거리를 찾습니다'); await until(22) }
  const compare = btn('이 책과 비교해서 말하기'); if (await compare.count()) await compare.click(); else if (opener) await btn('이번엔 내가 두 사람에게 말하기').click()
  await say('두 사람에게 할 첫 문장을 직접 씁니다 (연습 예문)'); await page.waitForTimeout(700)
  const box = page.locator('section[aria-labelledby=write] textarea')
  await box.nth(0).pressSequentially('이 책은 오늘 한 장만 읽어 보세요.', { delay: 85 }); await box.nth(1).pressSequentially('이 책은 오늘 천천히 읽어 보세요.', { delay: 85 })
  await btn('두 문장 나란히 보기').click(); await until(32); await say('같은 말을 접으면 누구에게만 한 말인지 드러납니다'); await show(page.locator('[data-sentence="1"]')); await btn('같은 말 접기').click(); await until(35.5)
  await say('한 문장만 다시 고칩니다'); await page.locator('[data-fix="1"]').click(); await page.locator('#fix1').fill(''); await page.locator('#fix1').pressSequentially('답장을 미룬 사람을 떠올리며 읽어 보세요.', { delay: 75 }); await btn('고친 문장 쓰기').click(); await until(42)
  await page.locator('#ask').evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await say('옆 사람에게 건네면 질문을 가리고 순서를 섞습니다'); await page.waitForTimeout(900); await btn('상대에게 건네기').click()
  await say('기능 시연입니다. 실제 청중의 답이 아닙니다'); await until(45.5); await btn('건네지 않기').click(); await page.waitForTimeout(200)
  await say('질문, 전후 문장, 측정 주와 출처를 담아 한 장으로 저장합니다'); await show(btn('연습지 미리보기')); await btn('연습지 미리보기').click(); await page.locator('figure img').waitFor(); await page.locator('figure').evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'smooth' })); await until(50)
  await say('같은 책으로 당신이라면 어떻게 시작할까요? 말바꿈'); await until(54); await cut()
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
