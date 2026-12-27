import fs from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { target } from '../../scripts/lib/util.mjs'
import { openerOf } from '../../src/core/select.mjs'
import { findingOf } from '../../src/core/finding.mjs'

const { dataDir, real } = target()
const read = f => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'))
const editions = read('index.json').editions, edition = read(`editions/${editions[0]}.json`), first = edition.pairs[0], opener = openerOf(first)
const play = p => `/play/${edition.edition}/${p.id}`
const shots = path.resolve('docs/screens'); fs.mkdirSync(shots, { recursive: true })
const shot = (page, info, name, fullPage = true) => page.screenshot({ path: path.join(shots, `${info.project.name}-${name}.png`), fullPage, animations: 'disabled' })

let errors
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errors.push(m.text())); await page.emulateMedia({ reducedMotion: 'reduce' }) })
test.afterEach(() => { expect(errors).toEqual([]) })
const fits = async page => expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
const type = async (page, a, b) => { const t = page.locator('section[aria-labelledby=write] textarea'); await t.nth(0).fill(a); await t.nth(1).fill(b) }
const openWrite = async page => { if (opener) { await page.locator('[data-choice=a]').click(); await page.getByRole('button', { name: '이번엔 내가 두 사람에게 말하기' }).click() } }
const axe = async page => { const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze(); expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([]) }

/** 첫 화면의 문제는 날마다 바뀌므로 화면에서 찾는다. */
const onHome = async page => { const lead = await page.locator('[data-finding]').innerText(), name = await page.getByRole('heading', { level: 1 }).innerText(); return edition.pairs.find(p => p.book.name === name && findingOf(p).lead === lead) }

test('첫 화면: 서비스 설명, 발견, 두 질문이 스크롤 없이 보이고 한 번 누르면 반응한다', async ({ page }, info) => {
  await page.goto('/'); const p = await onHome(page), o = openerOf(p); expect(p).toBeTruthy()
  await page.evaluate(() => document.fonts.ready)
  for (const l of [page.getByText('1분 말하기 연습').first(), page.getByRole('heading', { level: 1 }), page.locator('[data-finding]'), page.locator('blockquote'), page.locator('[data-choice=a]'), page.locator('[data-choice=b]')]) await expect(l).toBeInViewport({ ratio: 1 })
  if (real) for (const href of [p.a.slug, p.b.slug].map(x => `https://www.genrank.com/ko-kr/q/${encodeURIComponent(x)}`)) await expect(page.locator(`section[aria-labelledby=book] a[href="${href}"]`)).toBeVisible()
  await expect(page.locator('[data-fresh=latest]')).toBeVisible()
  await fits(page); await axe(page); await shot(page, info, '1-first', false); await shot(page, info, '1-home')
  await page.locator(`[data-choice=${o.side}]`).click()
  await expect(page.getByText('쓴 사람의 의도와 같습니다.')).toBeVisible()
  const cells = page.locator('section[aria-labelledby=why] table')
  for (const [i, s] of [p.a, p.b].entries()) { await expect(page.locator(`[data-proof="${i}"]`)).toContainText(`${s.hits}/${s.n}`); expect(await cells.locator(`tbody td:nth-child(${i + 2}) [data-on]`).count()).toBe(s.hits) }
  await fits(page); await axe(page); await shot(page, info, '2-proof')
})

test('지금 할 일: 결과에 맞는 한 가지를 권하고 화면에서 이어진다', async ({ page }) => {
  await page.goto(play(first)); await openWrite(page); await page.getByRole('button', { name: '연습 예문으로 먼저 보기' }).click(); await page.getByRole('button', { name: '같은 말 접기' }).click()
  const todo = page.locator('[data-todo]'); await expect(todo).toContainText('똑같이 말했습니다'); await todo.getByRole('button', { name: '둘째 문장 고치기' }).click()
  await page.locator('#fix1').fill('답장을 미룬 사람을 떠올리며 펴 보세요.'); await page.getByRole('button', { name: '고친 문장 쓰기' }).click()
  await expect(todo).toContainText('갈라졌습니다'); await todo.getByRole('button', { name: '옆 사람에게 확인받기' }).click()
  const d = page.getByRole('dialog'); await d.getByRole('button', { name: '받았어요, 문장 보기' }).click(); await d.getByRole('button', { name: '소리로 듣기' }).click(); await d.getByRole('button', { name: '구분이 안 돼요' }).click(); await d.getByRole('button', { name: '고를 말이 없어요' }).click(); await d.getByRole('button', { name: '말한 사람에게 돌려주기' }).click()
  await todo.getByRole('button', { name: '연습지 만들러 가기' }).click(); await page.getByRole('button', { name: '연습지 미리보기' }).click()
  const after = page.locator('[data-after]'); await expect(after).toBeVisible(); await axe(page)
  await after.getByRole('link', { name: /모임 진행표/ }).click(); await expect(page.locator('[data-round]').first()).toHaveAttribute('data-round', first.id)
})

test('다시 올 이유: 날마다 다른 문제, 연습한 날 표시, 캘린더', async ({ page }) => {
  await page.goto('/'); const days = page.locator('ol li a', { has: page.locator('span') }), names = await days.allInnerTexts(); expect(names.length).toBeGreaterThanOrEqual(3); expect(names[0]).toContain('오늘'); expect(new Set(names).size).toBe(names.length)
  await page.goto(play(first)); await openWrite(page); await page.getByRole('button', { name: '연습 예문으로 먼저 보기' }).click(); await page.getByRole('button', { name: '같은 말 접기' }).click()
  await page.goto('/'); await expect(page.getByText('1일 연습했습니다.')).toBeVisible()
  await page.getByLabel('요일').first().selectOption('5'); const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '내 캘린더에 넣기' }).first().click()])
  expect(fs.readFileSync(await dl.path(), 'utf8')).toContain('BYDAY=FR')
})

test('두 사람 고르기: 고른 질문에 따라 책이 달라진다', async ({ page }) => {
  await page.goto('/category/content-books'); const f = page.locator('[data-finder]'), one = f.locator('select').nth(0), seen = new Set()
  for (const v of await one.locator('option').evaluateAll(o => o.map(x => x.value))) {
    await one.selectOption(v); const two = await f.locator('select').nth(1).inputValue(), want = edition.pairs.filter(p => [p.a.slug, p.b.slug].sort().join() === [v, two].sort().join()).map(p => p.book.name).sort()
    expect((await f.locator('h3').allInnerTexts()).sort()).toEqual(want); seen.add(want.join())
  }
  expect(seen.size).toBeGreaterThan(1)
})

test('갱신 상태: 늦음, 실패, 빈 자료, 새 판을 각각 알린다', async ({ page }) => {
  const at = async body => { await page.unrouteAll(); await page.route('**/api/edition', body); await page.goto(play(first)) }, json = o => r => r.fulfill({ json: o })
  await at(json({ edition: '2099-01-04' })); await expect(page.locator('[data-fresh=new]')).toContainText('새 측정 판이 나왔습니다')
  await at(json({ edition: null })); await expect(page.locator('[data-fresh=empty]')).toBeVisible()
  await at(json({ edition: edition.edition, state: 'failed', message: 'GenRank.com API가 응답하지 않았습니다.' })); await expect(page.locator('[data-fresh=late]')).toContainText('이전 측정 판을 보여 드립니다')
  await at(r => new Promise(ok => setTimeout(() => ok(r.fulfill({ json: { edition: edition.edition } })), 3500))); await expect(page.locator('[data-fresh=slow]')).toBeVisible(); await expect(page.locator('[data-fresh=latest]')).toBeVisible()
  await at(r => r.abort()); await expect(page.locator('[data-fresh=error]')).toBeVisible(); errors.length = 0
  await page.unrouteAll(); await page.getByRole('button', { name: '다시 확인' }).click(); await expect(page.locator('[data-fresh=latest]')).toBeVisible()
})

test('쓰기, 접기, 고치기, 복사, 저장, 초기화', async ({ page }, info) => {
  await page.goto(play(first)); await openWrite(page)
  const compare = page.getByRole('button', { name: '이 책과 비교해서 말하기' })
  if (await compare.count()) { await compare.click(); await expect(page.getByText('먼저 권할 이유 한 가지만').first()).toBeVisible() }
  const submit = page.getByRole('button', { name: '두 문장 나란히 보기' })
  await expect(submit).toBeDisabled(); await type(page, '오늘 이 책을 권합니다.', ''); await expect(submit).toBeDisabled()
  await type(page, '오늘 이 책을 권합니다.', '오늘 이 책을 권합니다.'); await submit.click()
  await page.getByRole('button', { name: '같은 말 접기' }).click()
  await expect(page.getByText('접고 나니 남는 말이 없습니다.')).toBeVisible()
  await expect(page.locator('[data-sentence="0"] [data-folded=true]')).toHaveCount(4)
  await page.locator('[data-fix="1"]').click(); await page.locator('#fix1').fill('자꾸 말이 엇갈리는 사람을 떠올리며 이 책을 펴 보세요.')
  await page.getByRole('button', { name: '고친 문장 쓰기' }).click()
  await expect(page.locator('[data-diff]')).toContainText('자꾸 말이 엇갈리는'); await expect(page.locator('[data-diff]')).toContainText('오늘 이 책을 권합니다.')
  await expect(page.getByText(/겹친 말 2개\(이, 책을\)/)).toBeVisible()
  await page.getByRole('button', { name: '전후 문장 복사' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('후: 자꾸 말이 엇갈리는')
  await fits(page); await axe(page); await shot(page, info, '3-fold')
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('엇갈리는')
  await page.getByRole('button', { name: '이 브라우저에 저장' }).click(); await expect(page.getByText('이 브라우저에 저장했습니다.')).toBeVisible()
  await page.locator('[data-restart]').click(); await expect(page.locator('[data-result]')).toHaveCount(0)
  await page.goto('/'); await expect(page.getByRole('heading', { name: '이 브라우저에 저장한 연습' })).toBeVisible()
  await page.getByRole('button', { name: /연습 지우기/ }).click(); await expect(page.getByRole('heading', { name: '이 브라우저에 저장한 연습' })).toHaveCount(0)
})

test('건네기: 답하기 전에는 대응을 숨기고, 단서와 결과를 남긴다', async ({ page }, info) => {
  await page.goto(play(first)); await openWrite(page)
  await type(page, '퇴근길 한 정거장만 읽어 보세요.', '말이 엇갈린 사람을 떠올려 보세요.'); await page.getByRole('button', { name: '두 문장 나란히 보기' }).click()
  await page.getByRole('button', { name: '상대에게 건네기' }).click()
  const d = page.getByRole('dialog'); await expect(d).not.toContainText('퇴근길'); await shot(page, info, '4-cover', false)
  await d.getByRole('button', { name: '받았어요, 문장 보기' }).click(); await expect(d).toContainText('퇴근길'); await axe(page); await shot(page, info, '5-judge', false)
  const isA = (await d.locator('[data-card="0"]').innerText()).includes('퇴근길')
  await d.locator(`[data-pick="${isA ? 0 : 1}"]`).click(); await expect(d).not.toContainText('의도와')
  await d.getByRole('button', { name: '정거장만' }).click(); await expect(d).toContainText('말한 사람의 의도와 같습니다'); await shot(page, info, '6-reveal', false)
  await d.getByRole('button', { name: '말한 사람에게 돌려주기' }).click()
  await expect(page.locator('[data-verdict=match]')).toContainText('정거장만'); expect(page.url()).toContain(play(first))
  // 뒤로 가기로 말한 사람의 화면을 훔쳐볼 수 없다
  await page.getByRole('button', { name: '다시 건네기' }).click(); await d.getByRole('button', { name: '받았어요, 문장 보기' }).click()
  await page.goBack(); await expect(d).toContainText('건네기를 멈췄습니다'); await expect(d).not.toContainText('퇴근길')
  await d.getByRole('button', { name: '돌려받았어요' }).click(); await expect(page.locator('[data-verdict=match]')).toBeVisible()
  await page.getByRole('button', { name: '다시 건네기' }).click(); await page.keyboard.press('Escape'); await expect(d).toContainText('건네기를 멈췄습니다')
})

test('연습지: 1080×1350 PNG, 문장 없는 공유 링크', async ({ page }, info) => {
  await page.goto(play(first)); await openWrite(page)
  await type(page, '<img src=x onerror=alert(1)> 퇴근길 한 정거장만 읽어 보세요.', '아주 긴 문장입니다 '.repeat(12).slice(0, 119)); await page.getByRole('button', { name: '두 문장 나란히 보기' }).click()
  await expect(page.locator('[data-sentence="0"]')).toContainText('<img src=x'); expect(await page.locator('[data-sentence] img').count()).toBe(0); await fits(page)
  await page.getByRole('button', { name: '연습지 미리보기' }).click()
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'PNG 저장' }).click()])
  const png = PNG.sync.read(fs.readFileSync(await dl.path())); expect([png.width, png.height]).toEqual([1080, 1350])
  if (info.project.name === '1440x900') fs.copyFileSync(await dl.path(), path.join(shots, 'sheet-stress.png'))
  await page.getByRole('button', { name: '그림 복사' }).click(); await expect(page.getByText('연습지를 복사했습니다.')).toBeVisible()
  if (!info.project.use.hasTouch) { await page.getByRole('button', { name: '같은 문제 공유하기' }).click(); const link = await page.evaluate(() => navigator.clipboard.readText()); expect(link.endsWith(play(first))).toBe(true) }
})

test('타이머: 시작, 일시정지, 끝나면 다음 사람', async ({ page }) => {
  await page.clock.install(); await page.goto(play(first)); await openWrite(page)
  await page.getByRole('button', { name: '가 독자에게 20초 말하기 시작' }).click(); await page.clock.runFor(5000); await expect(page.getByRole('timer')).toHaveText('15초')
  await page.getByRole('button', { name: '가 독자에게 말하기 일시정지' }).click(); await page.clock.runFor(9000); await expect(page.getByRole('timer')).toHaveText('15초')
  await page.getByRole('button', { name: '가 독자에게 이어서 말하기' }).click(); await page.clock.runFor(16000)
  // 아직 안 썼으면 말한 문장을 적을 칸으로, 이미 썼으면 다음 사람에게로
  const box = page.locator('section[aria-labelledby=write] textarea'); await expect(box.nth(0)).toBeFocused()
  await box.nth(0).fill('한 장만 펴 볼까요?'); await page.getByRole('button', { name: '가 독자에게 20초 말하기 시작' }).click(); await page.clock.runFor(21000); await expect(box.nth(1)).toBeFocused()
})

test('키보드만으로 첫 문제와 접기를 끝낸다', async ({ page }, info) => {
  test.skip(info.project.use.hasTouch || !opener); await page.goto(play(first))
  await page.locator('[data-choice=a]').focus(); await page.keyboard.press('Enter'); await expect(page.locator('[data-proof="0"]')).toBeVisible()
  await page.getByRole('button', { name: '이번엔 내가 두 사람에게 말하기' }).press('Enter'); await page.getByRole('button', { name: '연습 예문으로 먼저 보기' }).press('Enter')
  await page.getByRole('button', { name: '같은 말 접기' }).press('Space'); await expect(page.getByRole('button', { name: '원문 펼치기' })).toHaveAttribute('aria-pressed', 'true')
})

test('띠를 끌어당겨도 접힌다', async ({ page }) => {
  await page.goto(play(first)); await openWrite(page); await page.getByRole('button', { name: '연습 예문으로 먼저 보기' }).click()
  const s = page.getByRole('button', { name: '같은 말 접기' }); await s.scrollIntoViewIfNeeded(); await page.waitForTimeout(100); const b = await s.boundingBox()
  await page.mouse.move(b.x + 60, b.y + 20); await page.mouse.down(); await page.mouse.move(b.x + 60, b.y + 50, { steps: 4 }); await page.mouse.up()
  await expect(page.getByRole('button', { name: '원문 펼치기' })).toBeVisible()
})

test('개별 주소: 고유한 제목과 설명, canonical, 공유 그림', async ({ page, request }, info) => {
  const pages = ['/', '/category/content-books', '/rounds', '/findings', `/book/${encodeURIComponent(first.book.slug)}`, `/question/${encodeURIComponent(first.a.slug)}`, play(first), `/play/${editions.at(-1)}/${read(`editions/${editions.at(-1)}.json`).pairs[0].id}`]
  const titles = new Set(), descs = new Set()
  for (const [i, u] of pages.entries()) {
    const html = await (await request.get(u)).text()
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]); descs.add(html.match(/name="description" content="(.*?)"/)[1])
    expect(html).toContain('rel="canonical"'); expect(html).toMatch(/<h1/)
    const og = html.match(/property="og:image" content="(.*?)"/)[1].replaceAll('&amp;', '&'), img = await request.get(new URL(og).pathname + new URL(og).search)
    expect(img.headers()['content-type']).toBe('image/png')
    if (info.project.name === '1440x900' && i < 7) fs.writeFileSync(path.join(shots, `og-${i}.png`), await img.body())
    await page.goto(u); await fits(page); await axe(page); if (i > 0 && i < 6) await shot(page, info, `7-page${i}`)
  }
  const same = editions.length > 1 ? 0 : 1
  expect(titles.size).toBeGreaterThanOrEqual(pages.length - same); expect(descs.size).toBeGreaterThanOrEqual(pages.length - same)
})

test('자바스크립트 없이도 책, 질문, 출처가 읽힌다', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toContain('1분 말하기 연습'); if (real) expect((html.match(/genrank\.com\/ko-kr\/(q|e)\//g) ?? []).length).toBeGreaterThan(8)
  for (const s of [first.a.text, first.b.text, real ? 'GenRank.com' : '가상']) expect(html).toContain(s)
  if (real) { expect(html).not.toContain('noindex'); expect(await (await request.get('/robots.txt')).text()).toContain('Allow: /'); expect(await (await request.get('/sitemap.xml')).text()).toContain('/play/') } else expect(html).toContain('noindex')
})

test('없는 문제는 404와 안내, 개발 화면은 운영에 없다', async ({ page }) => {
  for (const u of ['/play/2020-01-05/none', '/book/none', '/dev']) { const r = await page.goto(u); expect(r.status(), u).toBe(404) }
  await page.goto('/play/2020-01-05/none'); await expect(page.getByRole('link', { name: '최신 문제로 시작하기' })).toBeVisible()
})

test('진행표: A4 한 장, 겹치지 않는 라운드, 읽히는 QR', async ({ page }, info) => {
  await page.goto('/rounds'); const rows = page.locator('[data-round]'), ids = await rows.evaluateAll(e => e.map(x => x.dataset.round))
  expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeLessThanOrEqual(3)
  for (let i = 0; i < ids.length; i++) { const png = PNG.sync.read(await rows.nth(i).locator('svg[role=img]').screenshot({ scale: 'device' })); expect(jsQR(new Uint8ClampedArray(png.data), png.width, png.height)?.data).toContain(`/play/${edition.edition}/${ids[i]}`) }
  await page.getByRole('button', { name: '오늘 3라운드 다시 뽑기' }).click(); expect(await rows.count()).toBeGreaterThan(0)
  if (info.project.name === '1440x900') { await page.emulateMedia({ media: 'print' }); const pdf = await page.pdf({ format: 'A4', preferCSSPageSize: true, printBackground: true, path: path.join(shots, 'rounds-a4.pdf') }); expect(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1) }
})

test('누르는 곳은 44px 이상이다', async ({ page }) => {
  await page.goto(play(first)); await openWrite(page); await page.getByRole('button', { name: '연습 예문으로 먼저 보기' }).click()
  const small = await page.locator('button:visible, .btn:visible').evaluateAll(e => e.filter(x => x.getBoundingClientRect().height < 44).map(x => x.textContent)); expect(small).toEqual([])
})
