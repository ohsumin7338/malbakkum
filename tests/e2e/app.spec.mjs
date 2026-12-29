import fs from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'
import { target } from '../../scripts/lib/util.mjs'
import { openerOf } from '../../src/core/select.mjs'
import { allWays, dailyWays, factsOf, wayBetween } from '../../src/core/way.mjs'

const { dataDir, real } = target()
const read = f => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'))
const editions = read('index.json').editions, edition = read(`editions/${editions[0]}.json`), first = edition.pairs[0], opener = openerOf(first)
const atlas = edition.atlas, far = dailyWays(atlas)[0], ends = w => [w.readers[0].slug, w.readers.at(-1).slug], wayUrl = (a, b) => `/way/${encodeURIComponent(a)}/${encodeURIComponent(b)}`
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

const person = (page, i) => page.locator(`[data-person="${i}"]`), box = (page, i) => person(page, i).locator('textarea'), lent = (page, i) => person(page, i).locator('[data-lent]')
/** 빌린 말이면 내 말로 고치기를 누르고 쓴다 */
const fill = async (page, list) => { for (const [i, v] of list.entries()) { if (await lent(page, i).count()) await person(page, i).locator('[data-edit]').click(); await box(page, i).fill(v) } }
/** 낱말만 눌러 끝까지 건넌다 */
const cross = async (page, n) => { for (let i = 1; i < n; i++) { const w = person(page, i - 1).locator('[data-take]'), k = await w.nth(1).getAttribute('data-take'); await w.nth(1).click(); await expect(lent(page, i)).toContainText(k); await expect(page.locator(`[data-stone="${i - 1}"] [data-carried]`)).toContainText(k) } }
const chain = ['퇴근길 불 켜진 곳에 들른 적 있나요?', '퇴근길에 전화를 걸 사람을 떠올려 보세요.', '전화를 먼저 거는 사람이 회의도 먼저 엽니다.']

test('첫 화면: 설명, 두 사람, 길, 첫 책이 스크롤 없이 보인다', async ({ page }, info) => {
  await page.goto('/'); await page.evaluate(() => document.fonts.ready)
  for (const l of [page.getByText('1분 말하기 연습').first(), page.getByRole('heading', { level: 1 }), page.locator('[data-end="0"]'), page.locator('[data-end="1"]'), lent(page, 0), page.locator('[data-take]').first()]) await expect(l).toBeInViewport({ ratio: 1 })
  if (info.project.name !== '360x800') await expect(page.locator('[data-stone="0"]')).toBeInViewport({ ratio: .5 })
  const [a, b] = [await page.locator('[data-end="0"]').inputValue(), await page.locator('[data-end="1"]').inputValue()], w = wayBetween(atlas, a, b)
  for (const [i, s] of w.stones.entries()) { await expect(page.locator(`[data-stone="${i}"]`)).toContainText(s.book.name); await expect(page.locator(`[data-stone="${i}"]`)).toContainText(`${s.a.n}번 중 ${s.a.hits}번`); if (real) await expect(page.locator(`[data-stone="${i}"] a`).first()).toHaveAttribute('href', `https://www.genrank.com/ko-kr/e/${encodeURIComponent(s.book.slug)}`) }
  if (real) for (const [i, r] of w.readers.entries()) await expect(page.locator(`[data-person="${i}"] a`).first()).toHaveAttribute('href', `https://www.genrank.com/ko-kr/q/${encodeURIComponent(r.slug)}`)
  await expect(page.locator('[data-fresh=latest]')).toBeVisible(); await fits(page); await axe(page); await shot(page, info, '1-first', false); await shot(page, info, '1-home')
})

test('두 사람을 바꾸면 길이 달라지고, 모든 짝이 계산과 같다', async ({ page }) => {
  await page.goto(wayUrl(...ends(far))); const box = page.locator('[data-way]')
  for (const { from, to, way } of allWays(atlas)) {
    await page.locator('[data-end="0"]').selectOption(from); await page.locator('[data-end="1"]').selectOption(to)
    // 같은 사람을 고르면 방향이 바뀌므로 다시 맞춘다
    if (await page.locator('[data-end="0"]').inputValue() !== from) await page.locator('[data-end="0"]').selectOption(from)
    if (await page.locator('[data-end="1"]').inputValue() !== to) await page.locator('[data-end="1"]').selectOption(to)
    await expect(box).toHaveAttribute('data-way', String(way ? way.stones.length : 0))
    if (way) for (const [i, s] of way.stones.entries()) await expect(page.locator(`[data-stone="${i}"]`)).toContainText(s.book.name); else await expect(page.locator('[data-none]')).toBeVisible()
  }
})

test('이어 말하기: 말 이어받기, 접기, 끊긴 곳 고치기, 한 장으로 남기기', async ({ page }, info) => {
  await page.goto(wayUrl(...ends(far))); const n = far.readers.length, close = page.getByRole('button', { name: /가운데를 접어/ })
  await expect(close).toBeDisabled(); await fill(page, [chain[0]])
  await page.locator('[data-person="1"] [data-take]').first().click(); await expect(lent(page, 1)).toContainText('퇴근길'); await expect(page.locator('[data-stone="0"] [data-carried]')).toContainText('퇴근길')
  await fill(page, [chain[0], '전혀 다른 말입니다', chain[2]].slice(0, n)); await close.click()
  const todo = page.locator('[data-todo]'); await expect(todo).toContainText('끊겼습니다'); await todo.getByRole('button', { name: '끊긴 문장 고치기' }).click(); await expect(box(page, 1)).toBeFocused()
  await fill(page, chain.slice(0, n)); await fits(page); await axe(page); await shot(page, info, '2-way')
  await close.click(); await expect(todo).toContainText('모든 문장이 이어졌습니다'); if (n > 2) await expect(page.locator('[data-person="1"]')).toHaveAttribute('inert', '')
  await page.waitForTimeout(200); await fits(page); await axe(page); await shot(page, info, '3-folded', false)
  await todo.getByRole('button', { name: '한 장으로 남기기' }).click(); const card = page.locator('[data-card]'); await expect(card).toBeVisible()
  const [dl] = await Promise.all([page.waitForEvent('download'), card.getByRole('link', { name: 'PNG 저장' }).click()]), png = PNG.sync.read(fs.readFileSync(await dl.path())); expect([png.width, png.height]).toEqual([1080, 1350])
  if (info.project.name === '1440x900') fs.copyFileSync(await dl.path(), path.join(shots, 'way-card.png'))
  await card.getByRole('button', { name: '대본 복사' }).click(); expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(chain[0])
  await expect(card.getByRole('link', { name: /다음 길/ })).toBeVisible(); expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('퇴근길')
  const small = await page.locator('main button:visible, .btn:visible').evaluateAll(e => e.filter(x => x.getBoundingClientRect().height < 44).map(x => x.textContent)); expect(small).toEqual([])
})

test('첫 화면에서 낱말만 눌러 건너고, 건넌 책이 책장에 남는다', async ({ page }, info) => {
  await page.goto('/'); const n = Number(await page.locator('ol[data-count]').getAttribute('data-count')), shelf = page.locator('[data-shelf]'); await expect(shelf).toHaveAttribute('data-shelf', '0')
  await cross(page, n); await axe(page); await fits(page); await shot(page, info, '2-tap')
  // 앞 낱말을 바꾸면 뒤에 빌린 말도 다시 고르게 빈다
  if (n > 2) { await person(page, 0).locator('[data-take]').first().click(); await expect(lent(page, 2)).toHaveCount(0); await cross(page, n) }
  await page.getByRole('button', { name: /가운데를 접어/ }).click(); await expect(page.locator('[data-added]')).toContainText('새로 꽂았습니다'); await expect(shelf).toHaveAttribute('data-shelf', String(n - 1)); await axe(page)
  await page.reload(); await expect(shelf).toHaveAttribute('data-shelf', String(n - 1)); await shelf.screenshot({ path: path.join(shots, `${info.project.name}-shelf.png`) })
  await shelf.getByRole('link').last().click(); await expect(page).toHaveURL(/\/way\//)
})

test('자료 상태 화면: 갱신 기록, 오류 때 안내, 질문 원본 링크', async ({ page }, info) => {
  await page.goto('/data'); await expect(page.getByRole('heading', { level: 1 })).toContainText('측정 판을 쓰고 있습니다'); await expect(page.locator('main')).toContainText('응답이 느릴 때'); await axe(page); await fits(page); await shot(page, info, 'data')
  if (real) { await expect(page.locator('table tbody tr').first()).toContainText('질문'); await expect(page.locator('a[href^="https://www.genrank.com/ko-kr/q/"]').first()).toBeVisible() }
})

test('가장 긴 길도 칸이 무너지지 않고 그림에 다 담긴다', async ({ page }, info) => {
  const w = allWays(atlas).flatMap(x => (x.way ? [x.way] : [])).sort((x, y) => y.stones.length - x.stones.length)[0]; await page.goto(wayUrl(...ends(w))); await fits(page); await expect(page.locator('[data-person]')).toHaveCount(w.readers.length)
  // 세로로 선 책 제목은 획이 줄 폭을 조금 넘으므로 칸 밖으로 나갔는지만 본다
  const out = () => page.locator('[data-person] a, [data-person] textarea, [data-stone] a, [data-stone] span, main button').evaluateAll(e => e.filter(x => { const r = x.getBoundingClientRect(), p = (x.closest('li') ?? document.body).getBoundingClientRect(); return r.left < p.left - 1 || r.right > p.right + 1 || (x.tagName === 'BUTTON' && r.height > r.width * 2) }).map(x => x.textContent))
  if (!info.project.use.hasTouch) for (const width of [768, 1024, 1100, 1440]) { await page.setViewportSize({ width, height: 900 }); expect(await out(), String(width)).toEqual([]); await fits(page) } else expect(await out()).toEqual([])
  await axe(page); await shot(page, info, '2-longest')
  await cross(page, w.readers.length); await page.getByRole('button', { name: /가운데를 접어/ }).click(); await expect(page.locator('[data-todo]')).toContainText('모든 문장이 이어졌습니다'); await page.getByRole('button', { name: '한 장으로 남기기' }).click()
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'PNG 저장' }).click()]); if (info.project.name === '1440x900') fs.copyFileSync(await dl.path(), path.join(shots, 'way-card-long.png'))
})

test('첫마디 빌리기와 모임에 가져가기: 알림이 든 일정, 도서관, 원본 링크', async ({ page }) => {
  await page.goto(wayUrl(...ends(far))); expect((await lent(page, 0).textContent()).length).toBeGreaterThan(5)
  await fill(page, chain.slice(0, far.readers.length)); await page.getByRole('button', { name: /가운데를 접어/ }).click(); const b = page.locator('[data-bring]'); await axe(page)
  await b.getByLabel('모임 날짜').fill('2027-01-05'); await b.getByLabel('모임 시각').fill('18:30'); const [dl] = await Promise.all([page.waitForEvent('download'), b.getByRole('button', { name: '대본을 일정에 넣기' }).click()])
  const ics = fs.readFileSync(await dl.path(), 'utf8').replaceAll('\r\n ', ''); expect(ics).toContain('20270105T183000'); expect(ics).toContain(`첫마디: ${chain[0]}`); expect(ics).toContain('TRIGGER:-PT10M')
  for (const s of far.stones) await expect(b.locator(`a[href$="keyword1=${encodeURIComponent(s.book.name)}"]`)).toBeVisible()
  if (real) { await expect(b.getByRole('link', { name: 'GenRank.com 원본' })).toHaveCount(far.stones.length); await page.getByRole('button', { name: '다시 펼치기' }).click(); await expect(page.getByRole('link', { name: 'GenRank.com 책 원본' })).toHaveCount(far.stones.length); await expect(page.getByRole('link', { name: 'GenRank.com 질문 원본' })).toHaveCount(far.readers.length) }
})

test('접은 뒤 창 크기를 바꿔도 두 칸이 화면을 채운다', async ({ page }, info) => {
  test.skip(info.project.use.hasTouch); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto(wayUrl(...ends(far))); await fill(page, chain.slice(0, far.readers.length)); await page.getByRole('button', { name: /가운데를 접어/ }).click(); await page.waitForTimeout(900)
  const wide = () => page.locator('[data-person]:not([data-inner])').evaluateAll(e => e.reduce((n, x) => n + x.getBoundingClientRect().width, 0))
  for (const width of [1440, 700, 1100, 1300]) { await page.setViewportSize({ width, height: 900 }); const got = await wide(); expect(got).toBeGreaterThan(width >= 1100 ? width - 2 : width * 2 - 2) }
})

test('폴더블을 접으면 병풍도 접히고, 두 손가락으로 오므려도 접힌다', async ({ page, context }, info) => {
  await page.goto(wayUrl(...ends(far))); const strip = page.locator('ol[data-count]'), cdp = await context.newCDPSession(page)
  await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'folded' } }); await page.waitForTimeout(150); await expect(strip).toHaveAttribute('data-folded', 'false') // 아직 안 썼으면 접히지 않는다
  await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'continuous' } }); await fill(page, chain.slice(0, far.readers.length))
  if (await page.evaluate(() => 'devicePosture' in navigator)) { await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'folded' } }); await expect(strip).toHaveAttribute('data-folded', 'true'); await cdp.send('Emulation.setDevicePostureOverride', { posture: { type: 'continuous' } }); await expect(strip).toHaveAttribute('data-folded', 'false') }
  if (info.project.use.hasTouch) {
    await strip.scrollIntoViewIfNeeded(); const at = (type, d) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 180, y: 300 - d, id: 0 }, { x: 180, y: 300 + d, id: 1 }] })
    await at('touchStart', 120); await at('touchMove', 90); await at('touchMove', 40); await expect(strip).toHaveAttribute('data-folded', 'true'); await at('touchEnd')
  }
})

test('접어서 넘기기: 다음 사람은 말 하나만 보고, 끝에서 펼친다', async ({ page }, info) => {
  const n = far.readers.length; test.skip(n < 3); await page.goto(`/relay#from=${far.readers[0].slug}&to=${far.readers.at(-1).slug}`)
  const box = page.locator('textarea'), link = page.getByRole('button', { name: '접어서 링크로 보내기' }), url = async () => (await page.evaluate(() => navigator.clipboard.readText())).split('\n').at(-1).replace(/^https?:\/\/[^/]+/, '')
  await expect(page.locator('[data-relay=start]')).toBeVisible(); await axe(page); await fits(page); await shot(page, info, '8-relay-start', false)
  await box.fill(chain[0]); await expect(link).toBeDisabled(); await page.locator('[data-word="퇴근길"]').click(); await link.click(); await expect(page.locator('[data-relay=sent]')).toContainText('퇴근길')
  const second = await url(); expect(second).toContain('/relay#'); expect(decodeURIComponent(second)).not.toContain('불 켜진')
  await page.goto('about:blank'); await page.goto(second); await expect(page.getByRole('heading', { level: 1 })).toContainText('퇴근길'); await expect(page.locator('main')).not.toContainText('불 켜진'); await axe(page); await shot(page, info, '8-relay-turn', false)
  await box.fill('전혀 다른 말'); await expect(page.locator('[data-word]')).toHaveCount(0); await box.fill(''); await page.locator('[data-take]').click(); await expect(box).toHaveValue('퇴근길 ')
  await box.fill(chain[1]); await page.locator('[data-word="전화를"]').click(); await page.getByRole('button', { name: '접어서 옆 사람에게 폰 건네기' }).click(); await expect(page.locator('[data-relay=cover]')).toBeVisible(); await expect(page.locator('main')).not.toContainText('떠올려'); await axe(page)
  await page.getByRole('button', { name: '받았어요' }).click(); await box.fill(chain[2]); await page.getByRole('button', { name: '다 썼어요, 펼치러 가기' }).click(); await expect(page.locator('main')).not.toContainText('회의도')
  await page.getByRole('button', { name: '펼쳐 보기' }).click(); for (const c of chain) await expect(page.locator('main')).toContainText(c); await axe(page); await fits(page); await shot(page, info, '8-relay-open')
  await page.getByRole('button', { name: '완성본 보내기' }).click(); const whole = await url(); await page.goto('about:blank'); await page.goto(whole); await page.getByRole('button', { name: '펼쳐 보기' }).click(); await expect(page.locator('main')).toContainText(chain[1])
  await page.goto('about:blank'); await page.goto(second.slice(0, -9)); await expect(page.locator('[data-relay=broken]')).toBeVisible(); await page.getByRole('button', { name: '새 종이로 시작하기' }).click(); await expect(page.locator('[data-relay=start]')).toBeVisible()
  await page.goto('about:blank'); await page.goto(`/relay#${Buffer.from(JSON.stringify([1, ['gone-a', 'gone-b'], ['책'], ['퇴근길 불빛'], '퇴근길'])).toString('base64url')}`); await expect(page.locator('main')).toContainText('길이 바뀌었습니다')
})

test('목소리로 건너기: 녹음하고 접으면 이어 들을 수 있다', async ({ page }, info) => {
  await page.goto(wayUrl(...ends(far))); const n = far.readers.length
  for (let i = 0; i < n; i++) { const v = page.locator(`[data-person="${i}"] [data-voice]`); await v.getByRole('button', { name: /목소리로 말하기/ }).click(); await page.waitForTimeout(1300); await v.getByRole('button', { name: /말하기 마치기/ }).click(); await expect(v).toHaveAttribute('data-voice', 'take') }
  await axe(page); await page.getByRole('button', { name: /가운데를 접어/ }).click(); const todo = page.locator('[data-todo]'); await expect(todo).toContainText(/목소리로 \d+초/); await todo.locator('[data-hear]').click(); await expect(todo.locator('[data-hear]')).toHaveText('멈추기'); await expect(todo.locator('[data-hear]')).toHaveText('첫마디와 끝마디 이어 듣기', { timeout: 9000 })
  await axe(page); await shot(page, info, '9-voice', false)
})

test('마이크를 막으면 글로 쓰라고 알린다', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')) }); await page.goto(wayUrl(...ends(far)))
  await page.getByRole('button', { name: /목소리로 말하기/ }).first().click(); await expect(page.getByText('마이크를 쓸 수 없습니다')).toBeVisible()
})

test('긴 문장과 태그를 넣어도 화면이 깨지지 않는다', async ({ page }) => {
  await page.goto(wayUrl(...ends(far))); await fill(page, far.readers.map(() => '<img src=x onerror=alert(1)> ' + '가나다라마바사'.repeat(8))); await page.getByRole('button', { name: /가운데를 접어/ }).click(); await page.waitForTimeout(150)
  expect(await page.locator('[data-person] img').count()).toBe(0); await fits(page)
})

test('못 건넌 책: 계산과 같은 책, 같은 수', async ({ page }) => {
  await page.goto('/findings'); const f = factsOf(atlas); expect(await page.locator('[data-stuck]').evaluateAll(e => e.map(x => x.dataset.stuck))).toEqual(f.stuck.map(r => r.slug)); await expect(page.locator('[data-key]')).toHaveCount(f.keys.length)
  for (const r of f.stuck) await expect(page.locator(`[data-stuck="${r.slug}"]`)).toContainText(`${r.top.hits}/${r.top.n}`)
})

test('한 권 연습: 고르면 반응하고 기록이 맞다', async ({ page }, info) => {
  await page.goto(play(first)); await page.locator(`[data-choice=${opener.side}]`).click(); await expect(page.getByText('쓴 사람의 의도와 같습니다.')).toBeVisible(); await page.getByText('답변 기록 자세히 보기').click()
  const cells = page.locator('section[aria-labelledby=why] table')
  for (const [i, s] of [first.a, first.b].entries()) { await expect(page.locator(`[data-proof="${i}"]`)).toContainText(`${s.hits}/${s.n}`); expect(await cells.locator(`tbody td:nth-child(${i + 2}) [data-on]`).count()).toBe(s.hits) }
  await fits(page); await axe(page); await shot(page, info, '4-one')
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

test('다시 올 이유: 날마다 다른 두 사람, 연습한 날 표시, 캘린더', async ({ page }) => {
  await page.goto('/'); const days = page.locator('[data-week] a'), names = await days.allInnerTexts(); expect(names.length).toBeGreaterThanOrEqual(3); expect(names[0]).toContain('오늘'); expect(new Set(names).size).toBe(names.length)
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
  await fits(page); await axe(page); await shot(page, info, '5-fold')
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
  const d = page.getByRole('dialog'); await expect(d).not.toContainText('퇴근길'); await shot(page, info, '6-cover', false)
  await d.getByRole('button', { name: '받았어요, 문장 보기' }).click(); await expect(d).toContainText('퇴근길'); await axe(page); await shot(page, info, '6-judge', false)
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
  const pages = ['/', '/category/content-books', '/rounds', '/findings', '/relay', `/book/${encodeURIComponent(first.book.slug)}`, `/question/${encodeURIComponent(first.a.slug)}`, play(first), wayUrl(...ends(far)), `/play/${editions.at(-1)}/${read(`editions/${editions.at(-1)}.json`).pairs[0].id}`]
  const titles = new Set(), descs = new Set()
  for (const [i, u] of pages.entries()) {
    const html = await (await request.get(u)).text()
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]); descs.add(html.match(/name="description" content="(.*?)"/)[1])
    expect(html).toContain('rel="canonical"'); expect(html).toMatch(/<h1/)
    const og = html.match(/property="og:image" content="(.*?)"/)[1].replaceAll('&amp;', '&'), img = await request.get(new URL(og).pathname + new URL(og).search)
    expect(img.headers()['content-type']).toBe('image/png')
    if (info.project.name === '1440x900' && i < 9) fs.writeFileSync(path.join(shots, `og-${i}.png`), await img.body())
    await page.goto(u); await fits(page); await axe(page); if (i > 0 && i < 7 && i !== 4) await shot(page, info, `7-page${i}`)
  }
  const same = editions.length > 1 ? 0 : 1
  expect(titles.size).toBeGreaterThanOrEqual(pages.length - same); expect(descs.size).toBeGreaterThanOrEqual(pages.length - same)
})

test('자바스크립트 없이도 책, 질문, 출처가 읽힌다', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toContain('1분 말하기 연습'); if (real) expect((html.match(/genrank\.com\/ko-kr\/(q|e)\//g) ?? []).length).toBeGreaterThan(8)
  for (const s of [atlas.readers[0].text.length ? '번 중' : '', real ? 'GenRank.com' : '가상']) expect(html).toContain(s)
  if (real) { expect(html).not.toContain('noindex'); expect(await (await request.get('/robots.txt')).text()).toContain('Allow: /'); expect(await (await request.get('/sitemap.xml')).text()).toContain('/way/') } else expect(html).toContain('noindex')
})

test('없는 문제는 404와 안내, 개발 화면은 운영에 없다', async ({ page }) => {
  for (const u of ['/play/2020-01-05/none', '/book/none', '/way/none/none', '/dev']) { const r = await page.goto(u); expect(r.status(), u).toBe(404) }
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
