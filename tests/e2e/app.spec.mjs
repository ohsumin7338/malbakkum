import fs from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PNG } from 'pngjs'
import { asleep, count } from '../../src/core/words.mjs'
const index = JSON.parse(fs.readFileSync('data/index.json')), e = JSON.parse(fs.readFileSync(`data/editions/${index.editions[0]}.json`)), shots = 'docs/screens'; fs.mkdirSync(shots, { recursive: true })
const book = e.books.find(b => b.name === '사피엔스') ?? e.books[0], url = b => `/book/${encodeURIComponent(b.slug)}`
let errors
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', x => errors.push(x.message)); page.on('console', m => m.type() === 'error' && !/404|503/.test(m.text()) && errors.push(m.text())); await page.emulateMedia({ reducedMotion: 'reduce' }) })
test.afterEach(() => expect(errors).toEqual([]))
const fits = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
const axe = async page => { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); expect(r.violations.map(v => `${v.id}: ${v.nodes.slice(0, 3).map(n => n.target).join(' ')}`)).toEqual([]) }
const shot = (page, info, n, full = false) => page.screenshot({ path: path.join(shots, `${info.project.name}-${n}.png`), fullPage: full })
const nap = page => page.locator('[data-stage]').getAttribute('data-asleep').then(Number)
const script = page => page.locator('[data-line] > p').evaluateAll(p => p.map(x => { const c = x.cloneNode(true); c.querySelectorAll('sup, button[aria-label$=고치기]').forEach(s => s.remove()); return c.textContent.trim() }))
const awakeAll = async page => { for (let i = 0; i < 6 && await page.locator('[data-stale]').count(); i++) { const line = await page.locator('[data-line]:has([data-stale])').first().getAttribute('data-line'); await page.locator('[data-stale]').first().click(); await page.locator('[role=tab]').nth(i % 4).click(); await page.locator('[data-spark]').nth(i % 3).click(); expect(line).toBeTruthy() } }

test('첫 화면: 잠든 객석과 대본이 스크롤 없이 보이고, 자는 사람 수가 계산과 같다', async ({ page }, info) => {
  await page.goto('/'); await page.evaluate(() => document.fonts.ready); const h = page.getByRole('heading', { level: 1 })
  await expect(h).toContainText('잡니다'); for (const l of [h, page.locator('[data-seat="0"]'), page.locator('[data-stale]').first()]) await expect(l).toBeInViewport({ ratio: .75 })
  const name = (await h.textContent()).match(/『(.+)』/)[1], b = e.books.find(x => x.name === name), z = count(asleep((await script(page)).join(' '), b.words, b.name)); expect(await nap(page)).toBe(z); expect(z).toBeGreaterThan(b.seats.length / 2); await expect(page.locator('[data-seat]:not([data-on])')).toHaveCount(z)
  await expect(page.locator('[data-fresh=latest]')).toBeVisible(); await fits(page); await axe(page); await shot(page, info, '1-first'); await shot(page, info, '1-home', true)
})
test('잠든 말을 눌러 내 이야기로 바꾸면 깨어난다', async ({ page }, info) => {
  await page.goto(url(book)); const was = await nap(page); await page.locator('[data-next]').click(); await expect(page.locator('[data-swap]')).toBeVisible(); await axe(page); await shot(page, info, '2-swap')
  await page.locator('[data-spark]').first().click(); expect(await nap(page)).toBeLessThan(was); await expect(page.locator('[data-seat][data-new]').first()).toBeAttached()
  await awakeAll(page); expect(await nap(page)).toBeLessThanOrEqual(book.seats.length / 3); await expect(page.locator('[data-bring]')).toBeVisible(); await axe(page); await fits(page); await page.evaluate(() => scrollTo(0, 0)); await shot(page, info, '3-awake')
  const small = await page.locator('main button:visible:not([data-seat] button)').evaluateAll(x => x.filter(b => !b.closest('[data-seat]') && b.getBoundingClientRect().height < 40).map(b => b.textContent)); expect(small).toEqual([])
  await page.getByRole('button', { name: '처음으로' }).click(); expect(await nap(page)).toBe(was)
})
test('직접 쓴 문장과 붙여 넣은 대본도 같은 규칙으로 센다', async ({ page }) => {
  await page.goto(url(book)); await page.locator('[data-stale]').first().click(); await page.getByRole('tab', { name: '직접 쓰기' }).click(); const t = page.getByLabel('바꿀 문장'); await expect(t).toBeFocused(); await t.fill('<b>고래</b> 옆에서 읽었습니다'); await page.getByRole('button', { name: '이 문장으로 바꾸기' }).click(); await expect(page.locator('[data-line="1"]')).toContainText('<b>고래</b>')
  const mine = `${book.words[0].f} 이야기입니다. 저는 새벽 공항에서 읽었습니다.`; await page.locator('[data-paste]').click(); await page.getByLabel('내 대본', { exact: true }).last().fill(mine); await page.getByRole('button', { name: '객석에 앉은 사람에게 들려주기' }).click(); await expect(page.locator('[data-line]')).toHaveCount(2); expect(await nap(page)).toBe(count(asleep(mine, book.words, book.name)))
})
test('자리를 누르면 그 답이 나온 질문과 원본 링크가 나온다', async ({ page }) => {
  await page.goto(url(book)); await expect(page.locator('[data-fresh=latest]')).toBeVisible(); await page.locator('[data-seat="20"] button').focus(); await page.keyboard.press('Enter'); const q = e.questions[book.seats[20].q]; await expect(page.locator('[data-who]')).toContainText(q.text); await expect(page.locator('[data-who] a')).toHaveAttribute('href', `https://www.genrank.com/ko-kr/q/${encodeURIComponent(q.slug)}`)
  const c = await page.locator('[data-seat="21"] svg').boundingBox(); await page.mouse.click(c.x + c.width / 2, c.y + c.height * .45); await expect(page.locator('[data-who]')).toContainText('22번 자리')
})
test('객석에 들려주기: 다 깬 채로 시작해 듣다가 잠든다', async ({ page }, info) => {
  await page.goto(url(book)); const z = await nap(page); await page.locator('[data-play]').click(); await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', '0'); await expect.poll(() => nap(page), { timeout: 15000 }).toBeGreaterThan(z / 2); await shot(page, info, '4-play'); await expect(page.locator('[data-play]')).toBeVisible({ timeout: 15000 }); expect(await nap(page)).toBe(z)
})
const speech = local => `window.webkitSpeechRecognition = window.SpeechRecognition = class extends EventTarget { ${local ? "static async available() { return 'available' }" : ''} start() { window.__rec = this } stop() { this.onend?.() } abort() {} }; window.__say = (...t) => __rec.onresult({ results: t.map(x => Object.assign([{ transcript: x }], { isFinal: true })) })`
test('소리 내어 말하면 객석이 바로 반응하고, 기록이 남는다', async ({ page }, info) => {
  await page.addInitScript(speech(false)); await page.goto(url(book)); await page.getByRole('button', { name: '소리 내어 말해 보기' }).click(); await expect(page.locator('[data-mic=ask]')).toContainText('브라우저 회사의 서버'); await axe(page); await page.getByRole('button', { name: '알겠습니다, 시작하기' }).click()
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', '0'); await page.evaluate(() => window.__say('저는 이 책을 지하철에서 펼쳤습니다')); await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', '0'); const w = book.words[0]; await page.evaluate(t => window.__say('저는 이 책을 지하철에서 펼쳤습니다', t), w.f); await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', String(count(asleep(w.f, book.words, book.name)))); await shot(page, info, '5-live')
  await page.getByRole('button', { name: '다 말했습니다' }).click(); await expect(page.locator('[data-report]')).toContainText('끝까지 깨어 있었습니다'); await expect(page.locator('[data-report]')).toContainText('알아들은 말'); await axe(page)
})
test('기기 안에서 받아쓸 수 있으면 바로 듣고, 막히면 까닭을 알린다', async ({ page }) => {
  await page.addInitScript(speech(true)); await page.goto(url(book)); await page.getByRole('button', { name: '소리 내어 말해 보기' }).click(); await expect(page.locator('[data-mic=on]')).toBeVisible(); expect(await page.evaluate(() => window.__rec.processLocally)).toBe(true)
  await page.evaluate(() => window.__rec.onerror({ error: 'not-allowed' })); await expect(page.locator('[data-mic=fail]')).toContainText('마이크를 쓸 수 없습니다'); await expect(page.getByRole('button', { name: '소리 없이 연습하기' })).toBeVisible()
})
test('가져가기: 캘린더, 그림, 주소, 남겨 두기', async ({ page }, info) => {
  await page.goto(url(book)); await awakeAll(page); const lines = await script(page), get = async f => { const [d] = await Promise.all([page.waitForEvent('download'), f()]); return fs.readFileSync(await d.path()) }
  const b = page.locator('[data-bring]'); await b.getByLabel('발표하는 날').fill('2027-01-05'); await b.getByLabel('시작 시각').fill('18:30'); const ics = (await get(() => b.getByRole('button', { name: '캘린더에 넣기' }).click())).toString().replaceAll('\r\n ', ''); expect(ics).toContain('20270105T183000'); expect(ics).toContain(lines[1].replaceAll(',', '\\,'))
  const png = await get(() => page.locator('[data-save]').click()), im = PNG.sync.read(png); expect([im.width, im.height]).toEqual([1080, 1350]); if (info.project.name === '390x844') fs.writeFileSync(path.join(shots, 'card.png'), png)
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }) }); await page.locator('[data-share]').click(); await expect(page.getByText('주소를 복사했습니다')).toBeVisible(); const link = new URL(await page.evaluate(() => navigator.clipboard.readText())), z = await nap(page)
  await page.locator('[data-keep]').click(); await page.goto('about:blank'); await page.goto(link.pathname + link.hash); await expect(page.getByText('받은 대본입니다')).toBeVisible(); expect(await script(page)).toEqual(lines); expect(await nap(page)).toBe(z)
  await page.goto('/'); await expect(page.locator('[data-kept]')).toContainText(book.name); await page.getByRole('button', { name: /대본 지우기/ }).click(); await expect(page.locator('[data-kept]')).toHaveCount(0)
})
test('잘린 주소는 무시하고 처음 대본을 보여 준다', async ({ page }) => { for (const h of ['#t=!!!', '#t=AAAA', `#t=${Buffer.from('{"a":1}').toString('base64url')}`]) { await page.goto('about:blank'); await page.goto(url(book) + h); await expect(page.locator('[data-line="0"]')).toContainText(book.name) } })
test('책 찾기, 안 한 말, 자료 상태, 책과 질문 화면', async ({ page }, info) => {
  await page.goto('/books'); await page.getByLabel('소개할 책 제목').fill('사피'); await expect(page.locator('[data-finder] li')).toHaveCount(1); await axe(page); await page.getByLabel('소개할 책 제목').fill('없는책이름'); await expect(page.getByText('아직 객석을 못 채웠습니다')).toBeVisible()
  await page.goto('/never'); await expect(page.getByRole('heading', { level: 1 })).toContainText(e.intros.toLocaleString('ko-KR')); await axe(page); await fits(page); await shot(page, info, '6-never', true)
  await page.goto('/data'); await expect(page.locator('table')).toContainText('책 소개'); await expect(page.locator('a[href*="/ko-kr/q/"]')).toHaveCount(e.questions.length); await axe(page); await fits(page); await shot(page, info, '7-data')
  await page.goto(url(book)); await axe(page); await fits(page); await shot(page, info, '8-book', true); await page.goto(`/question/${e.questions[book.seats[0].q].slug}`); await axe(page); await fits(page)
})
test('갱신 상태: 늦음, 오류, 빈 자료, 새 판, 이전 판', async ({ page }) => {
  for (const [body, state, text] of [[{ edition: null }, 'empty', '새 자료가 비어'], [{ edition: '2099-01-01' }, 'new', '관객이 바뀌었습니다'], [{ edition: e.edition, state: 'failed', message: 'GenRank.com API가 응답하지 않았습니다.' }, 'late', '이전 측정 판'], [503, 'error', '새 판을 확인하지 못했습니다']]) { await page.unrouteAll(); await page.route('**/api/edition', r => (typeof body === 'number' ? r.fulfill({ status: body, body: '{}' }) : r.fulfill({ json: body }))); await page.goto('/data'); await expect(page.locator(`[data-fresh=${state}]`)).toContainText(text) }
  await page.unrouteAll(); await page.route('**/api/edition', async r => { await new Promise(k => setTimeout(k, 4000)); await r.fulfill({ json: { edition: e.edition, state: 'ok' } }) }); await page.goto('/data'); await expect(page.locator('[data-fresh=slow]')).toBeVisible({ timeout: 5000 }); await expect(page.locator('[data-fresh=latest]')).toBeVisible({ timeout: 5000 })
})
test('주소마다 제목, 설명, 대표 주소, 공유 그림이 다르다', async ({ page }) => {
  test.setTimeout(90000); const seen = new Set(); for (const u of ['/', '/books', '/never', '/data', url(e.books[0]), url(e.books[5]), `/question/${e.questions[book.seats[0].q].slug}`]) { await page.goto(u); const m = await page.evaluate(() => [document.title, document.querySelector('meta[name=description]').content, document.querySelector('link[rel=canonical]').href, document.querySelector('meta[property="og:image"]')?.content]); expect(m[3]).toBeTruthy(); for (const x of m.slice(0, 3)) { expect(seen.has(x), x).toBe(false); seen.add(x) } const r = await page.request.get(new URL(m[3]).pathname); expect(r.headers()['content-type']).toBe('image/png') }
})
test('자바스크립트 없이도 객석과 출처가 읽히고, 예전 주소는 이어진다', async ({ browser, request, baseURL }) => {
  const c = await browser.newContext({ javaScriptEnabled: false, baseURL }), p = await c.newPage(); await p.goto('/'); await expect(p.getByRole('heading', { level: 1 })).toContainText('잡니다'); await expect(p.getByText('출처:').first()).toContainText('GenRank.com'); await c.close()
  for (const [a, b] of [['/relay', '/'], ['/findings', '/never'], ['/category/content-books', '/books']]) { const r = await request.get(a, { maxRedirects: 0 }); expect(r.status()).toBe(307); expect(r.headers().location).toBe(b) } expect((await request.get('/book/nope')).status()).toBe(404)
})
