// P30: start panel line, Lướt đề, flash swipe + repeat, removed Thử thách links. Run: npm run build && node tests/e2e/study.mjs
import { chromium, serve, seed, watch, overflow, check, failures, mcqSource } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', hasTouch: true, isMobile: true })
const page = await ctx.newPage()
const errors = []
watch(page, errors)
const ID = 'e2e-study'
const flash = (n) => `--- flash\nThẻ số ${n}: bước sóng $\\lambda$ là gì?\n>>>\nQuãng đường sóng truyền trong một chu kì ${n}.\n\n`
await seed(page, url, ID, mcqSource(3, flash(1) + flash(2)))
await page.reload()

const noScroll = async (label) => {
  const o = await overflow(page)
  check(`no horizontal scroll: ${label}`, o.sw <= o.cw, JSON.stringify(o))
}
const shot = (name) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
const openSet = async () => {
  await page.goto(`${url}#/`)
  await page.goto(`${url}#/challenge/${ID}`)
  await page.getByRole('button', { name: 'Bắt đầu' }).waitFor()
}

// Old Thử thách link opens the set; nothing about the last attempt yet.
await openSet()
check('old challenge link lands on the library', new URL(page.url()).hash === '#/', page.url())
check('no "Lần trước" before the first attempt', (await page.getByText('Lần trước').count()) === 0)

// One practice run: first question wrong, the rest right.
await page.getByRole('button', { name: 'Bắt đầu' }).click()
for (let i = 0; i < 5; i++) {
  await page.waitForTimeout(450)
  const opts = page.locator('.deck .slot').last().locator('.opts [role=radio]')
  if (await opts.count()) {
    const right = await opts.evaluateAll((o) => o.findIndex((b) => b.textContent.includes('Đúng')))
    await opts.nth(i === 0 || (await page.locator('.count').first().innerText()).startsWith('1 /') ? (right + 1) % 4 : right).click()
    await page.getByRole('button', { name: 'Kiểm tra' }).click()
    await page.getByRole('button', { name: /Câu tiếp|Xong/ }).last().click()
  } else {
    await page.locator('.flip').last().click()
    await page.getByRole('radio', { name: 'Nhớ', exact: true }).last().click()
  }
}
const done = page.getByRole('button', { name: 'Xong' })
if (await done.count()) await done.click()
await page.waitForURL(/result/)

await openSet()
await page.getByText('Lần trước').waitFor()
const line = await page.locator('.last p').innerText()
check('start panel line', /Lần trước .+\/10 · 1 câu sai/.test(line), line)
check('retry button', (await page.getByRole('button', { name: 'Làm lại 1 câu sai' }).count()) === 1)
await noScroll('set sheet')
await page.waitForTimeout(900)
await shot('start')

// Lướt đề
await page.goto(`${url}#/read/${ID}`)
await page.locator('.q').first().waitFor()
check('answers covered', (await page.locator('.q .mark').count()) === 0)
const reveal = page.locator('.reveal').first()
await reveal.focus()
await page.keyboard.press('Enter')
check('reveal by keyboard', (await page.locator('.q').first().locator('.mark').count()) > 0)
await reveal.click()
check('cover again by tap', (await page.locator('.q').first().locator('.mark').count()) === 0)
await page.locator('.reveal').nth(1).click()
await shot('read')
await page.getByRole('button', { name: 'Lật hết' }).click()
check('flip all opens the others', (await page.locator('.q').nth(2).locator('.mark').count()) > 0)
await page.getByRole('switch', { name: 'Câu hay sai' }).click()
check('filter keeps only the wrong one', (await page.locator('.q').count()) === 1, String(await page.locator('.q').count()))
await page.getByRole('switch', { name: 'Câu hay sai' }).click()
await page.getByRole('searchbox').fill('the so 2')
check('search ignores diacritics', (await page.locator('.q').count()) === 1, String(await page.locator('.q').count()))
await noScroll('Lướt đề')

// Printable sheet: right answers stay marked without colour.
await page.getByRole('button', { name: 'In đáp án' }).click()
await page.locator('.key .rows li.good').first().waitFor()
await page.emulateMedia({ media: 'print' })
const tick = await page.locator('.key .rows li.good').first().evaluate((el) => getComputedStyle(el, '::before').content)
check('print marks right answers with a tick', tick.includes('✓'), tick)
await page.emulateMedia({ media: 'screen' })

// Ôn thẻ: ← forgets (card returns once), swipe right remembers.
await openSet()
await page.getByRole('radio', { name: /Ôn thẻ/ }).click()
await page.getByRole('button', { name: 'Bắt đầu' }).last().click()
await page.locator('.flip').last().waitFor()
const count = () => page.locator('.deck .count').last().innerText()
check('two cards to start', (await count()) === '1 / 2', await count())
await noScroll('flash')
await page.keyboard.press('ArrowLeft')
await page.waitForTimeout(700)
check('forgotten card is queued again', (await count()) === '2 / 3', await count())
const cdp = await ctx.newCDPSession(page)
const swipe = async (dx, shotName) => {
  const b = await page.locator('.flip').last().boundingBox()
  const x = b.x + b.width / 2
  const y = b.y + 40
  const touch = (type, tx) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: tx === null ? [] : [{ x: tx, y }] })
  await touch('touchStart', x)
  for (let i = 1; i <= 6; i++) await touch('touchMove', x + (dx * i) / 6)
  if (shotName) await shot(shotName)
  await touch('touchEnd', null)
  await page.waitForTimeout(700)
}
await swipe(140, 'flash')
check('swipe right moves on', (await count()) === '3 / 3', await count())
await swipe(-140)
check('a repeat never repeats again', (await count()) === '3 / 3', await count())
await page.keyboard.press('ArrowRight')
await page.getByRole('button', { name: 'Xong' }).last().click()
await page.waitForURL(/result/)
await page.getByText('Nhớ 2/2 thẻ').first().waitFor({ timeout: 5000 }).catch(() => {})
check('both cards end remembered', (await page.locator('.result').innerText()).includes('Nhớ 2/2 thẻ'))

// Card stack: a finger drag turns a question card, a short one springs back; only one card stays mounted.
await openSet()
await page.getByRole('button', { name: 'Bắt đầu' }).last().click()
await page.locator('.deck .opts').first().waitFor()
await page.waitForTimeout(600)
const drag = async (dx) => {
  const b = await page.locator('.deck .count').last().boundingBox()
  const x = 180 - dx / 2
  const y = b.y + 6
  const touch = (type, tx) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: tx === null ? [] : [{ x: tx, y }] })
  await touch('touchStart', x)
  for (let i = 1; i <= 6; i++) {
    await touch('touchMove', x + (dx * i) / 6)
    await page.waitForTimeout(40)
  }
  await noScroll('dragging a card')
  await touch('touchEnd', null)
  await page.waitForTimeout(700)
}
const at = async () => (await count()).split(' ')[0]
await drag(-40)
check('a short drag springs back', (await at()) === '1', await count())
await drag(-200)
check('drag left turns to the next card', (await at()) === '2', await count())
await drag(200)
check('drag right brings the previous card back', (await at()) === '1', await count())
check('one card mounted', (await page.locator('.deck .slot').count()) === 1)

// A set edited after the attempt: Xem lại says so instead of going blank.
await seed(page, url, 'e2e-stale', mcqSource(2))
await page.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const last = { id: 'a', mode: 'practice', seed: 1, order: ['gone1', 'gone2'], pos: 1, answers: {}, scores: {}, startedAt: 1, finishedAt: 2, percent: 50 }
  const t = db.transaction('keyval', 'readwrite')
  t.objectStore('keyval').put({ current: null, last, history: [], results: {}, mastery: {} }, 'prog:e2e-stale')
  await new Promise((ok) => (t.oncomplete = ok))
})
await page.goto(`${url}#/review/e2e-stale`)
await page.reload()
await page.getByText('Bộ đã được sửa sau lượt làm đó').waitFor({ timeout: 5000 }).catch(() => {})
check('stale review explains itself', (await page.getByText('Bộ đã được sửa').count()) === 1)

check('no console errors', errors.length === 0, errors.join('\n'))
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
