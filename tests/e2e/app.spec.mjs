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
const nap = page => page.locator('[data-stage]').getAttribute('data-asleep').then(Number), n = book.seats.length, opening = `오늘 소개할 책은 『${book.name}』입니다.`
const script = page => page.locator('[data-line] p').evaluateAll(p => p.map(x => { const c = x.cloneNode(true); c.querySelectorAll('sup').forEach(s => s.remove()); return c.textContent.trim() }))
const reply = async (page, text) => { await page.getByLabel('내 대답').fill(text); await page.locator('[data-answer]').click() }
const OWN = ['막차 끊긴 신촌역 벤치에서 읽었습니다', '한 줄에 밑줄을 긋고 십 분을 못 넘겼습니다', '연락이 끊긴 짝꿍이 떠올랐습니다', '미뤄 둔 사과를 했습니다']
const finish = async page => { for (const t of OWN) await reply(page, t); await expect(page.locator('[data-done]')).toBeVisible() }

test('첫 화면: 할 일은 책 고르기 하나이고, 스크롤 없이 보인다', async ({ page }, info) => {
  await page.goto('/'); await page.evaluate(() => document.fonts.ready); await expect(page.getByRole('heading', { level: 1 })).toContainText('객석이 잡니다'); for (const l of [page.getByLabel('어떤 책을 소개하나요?'), page.locator('[data-door] li a').first()]) await expect(l).toBeInViewport({ ratio: .95 })
  await expect(page.locator('[data-fresh=latest]')).toBeVisible(); await fits(page); await axe(page); await shot(page, info, '1-first'); await shot(page, info, '1-home', true)
  await page.getByLabel('어떤 책을 소개하나요?').fill('없는책이름'); await expect(page.getByText('아직 객석이 없습니다')).toBeVisible(); await page.getByLabel('어떤 책을 소개하나요?').fill(book.name.slice(0, 3)); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/\/book\//); await expect(page.locator('[data-ask="1"]')).toBeVisible()
})
test('질문 네 개에 대답하면 관객이 깨고 대본이 완성된다', async ({ page }, info) => {
  await page.goto(url(book)); const was = await nap(page), h = page.getByRole('heading', { level: 1 }); await expect(h).toContainText(`${was}명이`); expect(was).toBeGreaterThan(n / 2); for (const l of [page.getByLabel('내 대답'), page.getByRole('heading', { level: 2, name: '이 책, 어디서 읽었어요?' })]) await expect(l).toBeInViewport({ ratio: .95 }); await expect(page.locator('[data-answer]')).toBeDisabled(); await axe(page); await fits(page); await shot(page, info, '2-ask')
  let last = was; for (const [i, t] of OWN.entries()) { await expect(page.locator(`[data-ask="${i + 1}"]`)).toBeVisible(); await reply(page, t); const z = await nap(page); expect(z).toBeLessThanOrEqual(last); last = z; if (i === 0) { await expect(page.locator('[data-seat][data-new]').first()).toBeAttached(); await expect(page.locator('[data-ask="2"]')).toContainText('명이 깼어요'); await shot(page, info, '3-woke') } }
  const lines = await script(page); expect(lines).toEqual([opening, ...OWN.map(t => `${t}.`), '그래서 오늘 이 책을 들고 왔습니다.']); expect(last).toBe(count(asleep(lines.join(' '), book.words, book.name))); expect(last).toBeLessThan(was / 3); await expect(page.locator('[data-done]')).toContainText(`${was}명이 잡니다`); await axe(page); await fits(page); await shot(page, info, '4-done', true)
  const small = await page.locator('main button:visible').evaluateAll(x => x.filter(b => !b.closest('[data-seat]') && b.getBoundingClientRect().height < 40).map(b => b.textContent)); expect(small).toEqual([])
  await page.getByRole('button', { name: '2번째 문장 고치기' }).click(); await page.getByLabel('2번째 문장').fill(`${book.words[0].f} 이야기입니다`); await page.getByRole('button', { name: '이 문장으로 바꾸기' }).click(); await expect(page.locator('[data-line="1"] mark')).toBeVisible(); expect(await nap(page)).toBeGreaterThanOrEqual(count(book.words[0].b))
  await page.locator('[data-again]').click(); expect(await nap(page)).toBe(was); await expect(page.locator('[data-ask="1"]')).toBeVisible()
})
test('쓰는 동안 흔한 말을 바로 알리고, 예시와 건너뛰기와 되돌아가기가 된다', async ({ page }, info) => {
  await page.goto(url(book)); const w = book.words[0]; await page.getByLabel('내 대답').fill(`버스에서 ${w.f}`); await expect(page.locator('[data-warn]')).toContainText(`${count(w.b)}명이 다시 좁니다`); await axe(page); await shot(page, info, '5-warn'); await page.getByLabel('내 대답').fill('')
  await page.locator('[data-spark]').first().click(); await expect(page.getByLabel('내 대답')).toHaveValue('저는 이 책을 지하철에서 펼쳤습니다.'); await expect(page.getByLabel('내 대답')).toBeFocused(); await page.keyboard.press('Enter'); await expect(page.locator('[data-ask="2"]')).toBeVisible(); await page.locator('[data-pass]').click(); await expect(page.locator('[data-ask="3"]')).toBeVisible()
  await page.getByRole('button', { name: '앞 질문으로' }).click(); await expect(page.locator('[data-ask="2"]')).toBeVisible(); await page.getByRole('button', { name: '앞 질문으로' }).click(); await expect(page.getByLabel('내 대답')).toHaveValue('저는 이 책을 지하철에서 펼쳤습니다.'); for (let i = 0; i < 4; i++) await page.locator('[data-pass]').click(); expect(await script(page)).toEqual([opening, '그래서 오늘 이 책을 들고 왔습니다.'])
})
test('이미 쓴 대본도 같은 규칙으로 센다', async ({ page }) => {
  await page.goto(url(book)); const mine = `<b>${book.words[0].f}</b> 이야기입니다. 저는 새벽 공항에서 읽었습니다.`; await page.locator('[data-paste]').click(); await page.getByLabel('내 대본', { exact: true }).fill(mine); await page.getByRole('button', { name: '객석에 들려주기' }).click(); await expect(page.locator('[data-line]')).toHaveCount(2); expect(await nap(page)).toBe(count(asleep(mine, book.words, book.name))); await expect(page.locator('[data-line="0"]')).toContainText('<b>')
})
test('자리를 누르면 그 답이 나온 질문과 원본 링크가 나온다', async ({ page }) => {
  await page.goto(url(book)); await expect(page.locator('[data-fresh=latest]')).toBeVisible(); await page.locator('[data-seat="20"] button').focus(); await page.keyboard.press('Enter'); const q = e.questions[book.seats[20].q]; await expect(page.locator('[data-who]')).toContainText(q.text); await expect(page.locator('[data-who] a')).toHaveAttribute('href', `https://www.genrank.com/ko-kr/q/${encodeURIComponent(q.slug)}`)
  const c = await page.locator('[data-seat="21"] svg').boundingBox(); await page.mouse.click(c.x + c.width / 2, c.y + c.height * .45); await expect(page.locator('[data-who]')).toContainText('22번 관객')
})
test('처음 열면 AI의 소개에 객석이 잠드는 것부터 보여 준다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto(url(book)); await expect(page.locator('[data-demo]')).toHaveAttribute('data-asleep', '0'); await expect.poll(() => nap(page), { timeout: 15000 }).toBeGreaterThan(n / 2); await expect(page.locator('[data-ask="1"]')).toBeVisible({ timeout: 15000 }); await page.reload(); await page.locator('[data-skip]').click(); await expect(page.locator('[data-ask="1"]')).toBeVisible()
})
const speech = local => `window.webkitSpeechRecognition = window.SpeechRecognition = class extends EventTarget { ${local ? "static async available() { return 'available' }" : ''} start() { window.__rec = this } stop() { this.onend?.() } abort() {} }; window.__say = (...t) => __rec.onresult({ results: t.map(x => Object.assign([{ transcript: x }], { isFinal: true })) })`
test('소리 내어 말하면 객석이 바로 반응하고, 기록이 남는다', async ({ page }, info) => {
  await page.addInitScript(speech(false)); await page.goto(url(book)); await finish(page); await page.getByRole('button', { name: '소리 내어 한 번 해 보기' }).click(); await expect(page.locator('[data-mic=ask]')).toContainText('브라우저 회사의 서버'); await axe(page); await page.getByRole('button', { name: '알겠습니다, 시작하기' }).click()
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', '0'); await page.evaluate(() => window.__say('저는 이 책을 지하철에서 펼쳤습니다')); await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', '0'); const w = book.words[0]; await page.evaluate(t => window.__say('저는 이 책을 지하철에서 펼쳤습니다', t), w.f); await expect(page.locator('[data-stage]')).toHaveAttribute('data-asleep', String(count(asleep(w.f, book.words, book.name)))); await shot(page, info, '6-live')
  await page.getByRole('button', { name: '다 말했습니다' }).click(); await expect(page.locator('[data-report]')).toContainText('끝까지 들었습니다'); await expect(page.locator('[data-report]')).toContainText('알아들은 말'); await axe(page)
})
test('기기 안에서 받아쓸 수 있으면 바로 듣고, 막히면 까닭을 알린다', async ({ page }) => {
  await page.addInitScript(speech(true)); await page.goto(url(book)); await page.getByRole('button', { name: '말로 대답하기' }).click(); await expect(page.locator('[data-mic=on]')).toBeVisible(); await page.evaluate(() => window.__say('막차에서 읽었습니다')); await expect(page.getByLabel('내 대답')).toHaveValue('막차에서 읽었습니다'); expect(await page.evaluate(() => window.__rec.processLocally)).toBe(true)
  await page.evaluate(() => window.__rec.onerror({ error: 'not-allowed' })); await expect(page.locator('[data-mic=fail]')).toContainText('마이크를 쓸 수 없습니다'); await expect(page.getByRole('button', { name: '글로 쓰기' })).toBeVisible()
})
test('가져가기: 캘린더, 그림, 주소, 남겨 두기', async ({ page }, info) => {
  await page.goto(url(book)); await finish(page); const lines = await script(page), get = async f => { const [d] = await Promise.all([page.waitForEvent('download'), f()]); return fs.readFileSync(await d.path()) }
  const b = page.locator('[data-bring]'); await b.getByLabel('발표하는 날').fill('2027-01-05'); await b.getByLabel('시작 시각').fill('18:30'); const ics = (await get(() => b.getByRole('button', { name: '캘린더에 넣기' }).click())).toString().replaceAll('\r\n ', ''); expect(ics).toContain('20270105T183000'); expect(ics).toContain(lines[1].replaceAll(',', '\\,'))
  const png = await get(() => page.locator('[data-save]').click()), im = PNG.sync.read(png); expect([im.width, im.height]).toEqual([1080, 1350]); if (info.project.name === '390x844') fs.writeFileSync(path.join(shots, 'card.png'), png)
  await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }) }); await page.locator('[data-share]').click(); await expect(page.getByText('주소를 복사했습니다')).toBeVisible(); const link = new URL(await page.evaluate(() => navigator.clipboard.readText())), z = await nap(page)
  await page.locator('[data-keep]').click(); await page.goto('about:blank'); await page.goto(link.pathname + link.hash); await expect(page.getByText('받은 소개입니다')).toBeVisible(); expect(await script(page)).toEqual(lines); expect(await nap(page)).toBe(z)
  await page.goto('/'); await expect(page.locator('[data-kept]')).toContainText(book.name); await page.getByRole('button', { name: /대본 지우기/ }).click(); await expect(page.locator('[data-kept]')).toHaveCount(0)
})
test('잘린 주소는 무시하고 처음 대본을 보여 준다', async ({ page }) => { for (const h of ['#t=!!!', '#t=AAAA', `#t=${Buffer.from('{"a":1}').toString('base64url')}`]) { await page.goto('about:blank'); await page.goto(url(book) + h); await expect(page.locator('[data-ask="1"]')).toBeVisible() } })
test('책 찾기, 안 한 말, 자료 상태, 책과 질문 화면', async ({ page }, info) => {
  await page.goto('/books'); await page.getByLabel('소개할 책 제목').fill('사피'); await expect(page.locator('[data-finder] li')).toHaveCount(1); await axe(page); await page.getByLabel('소개할 책 제목').fill('없는책이름'); await expect(page.getByText('아직 객석을 못 채웠습니다')).toBeVisible()
  await page.goto('/never'); await expect(page.getByRole('heading', { level: 1 })).toContainText(e.intros.toLocaleString('ko-KR')); await axe(page); await fits(page); await shot(page, info, '7-never', true)
  await page.goto('/data'); await expect(page.locator('table')).toContainText('책 소개'); await expect(page.locator('a[href*="/ko-kr/q/"]')).toHaveCount(e.questions.length); await axe(page); await fits(page); await shot(page, info, '8-data')
  await page.goto(url(book)); await axe(page); await fits(page); await shot(page, info, '9-book', true); await page.goto(`/question/${e.questions[book.seats[0].q].slug}`); await axe(page); await fits(page)
})
test('갱신 상태: 늦음, 오류, 빈 자료, 새 판, 이전 판', async ({ page }) => {
  for (const [body, state, text] of [[{ edition: null }, 'empty', '새 자료가 비어'], [{ edition: '2099-01-01' }, 'new', '관객이 바뀌었습니다'], [{ edition: e.edition, state: 'failed', message: 'GenRank.com API가 응답하지 않았습니다.' }, 'late', '이전 측정 판'], [503, 'error', '새 판을 확인하지 못했습니다']]) { await page.unrouteAll(); await page.route('**/api/edition', r => (typeof body === 'number' ? r.fulfill({ status: body, body: '{}' }) : r.fulfill({ json: body }))); await page.goto('/data'); await expect(page.locator(`[data-fresh=${state}]`)).toContainText(text) }
  await page.unrouteAll(); await page.route('**/api/edition', async r => { await new Promise(k => setTimeout(k, 4000)); await r.fulfill({ json: { edition: e.edition, state: 'ok' } }) }); await page.goto('/data'); await expect(page.locator('[data-fresh=slow]')).toBeVisible({ timeout: 5000 }); await expect(page.locator('[data-fresh=latest]')).toBeVisible({ timeout: 5000 })
})
test('주소마다 제목, 설명, 대표 주소, 공유 그림이 다르다', async ({ page }) => {
  test.setTimeout(90000); const seen = new Set(); for (const u of ['/', '/books', '/never', '/data', url(e.books[0]), url(e.books[5]), `/question/${e.questions[book.seats[0].q].slug}`]) { await page.goto(u); const m = await page.evaluate(() => [document.title, document.querySelector('meta[name=description]').content, document.querySelector('link[rel=canonical]').href, document.querySelector('meta[property="og:image"]')?.content]); expect(m[3]).toBeTruthy(); for (const x of m.slice(0, 3)) { expect(seen.has(x), x).toBe(false); seen.add(x) } const r = await page.request.get(new URL(m[3]).pathname); expect(r.headers()['content-type']).toBe('image/png') }
})
test('자바스크립트 없이도 객석과 출처가 읽히고, 예전 주소는 이어진다', async ({ browser, request, baseURL }) => {
  const c = await browser.newContext({ javaScriptEnabled: false, baseURL }), p = await c.newPage(); await p.goto('/'); await expect(p.getByRole('heading', { level: 1 })).toContainText('잡니다'); await expect(p.locator('[data-door] li a').first()).toBeVisible(); await expect(p.getByText('출처:').first()).toContainText('GenRank.com'); await c.close()
  for (const [a, b] of [['/relay', '/'], ['/findings', '/never'], ['/category/content-books', '/books']]) { const r = await request.get(a, { maxRedirects: 0 }); expect(r.status()).toBe(307); expect(r.headers().location).toBe(b) } expect((await request.get('/book/nope')).status()).toBe(404)
})
