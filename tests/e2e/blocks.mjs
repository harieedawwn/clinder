// P27: Xếp khối on a 360×780 phone: drag, invalid drop, tool question (wrong then right), kill the tab and resume.
import { chromium, serve, seed, watch, overflow, check, failures, mcqSource } from './lib.mjs'
import { layout } from '../../src/games/blocks/layout.ts'

const { srv, url } = await serve()
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', hasTouch: true, isMobile: true })
const page = await ctx.newPage()
const errors = []
watch(page, errors)
const ID = 'e2e-blocks'
await seed(page, url, ID, mcqSource(8))
await page.goto(`${url}#/`)
await page.goto(`${url}#/blocks/${ID}`)
const canvas = page.locator('canvas[aria-label="Bàn xếp khối"]')
await canvas.waitFor()
await page.waitForTimeout(1200)

const score = async () => Number((await page.locator('.score [role=img]').first().getAttribute('aria-label')).replace(/\./g, ''))
const left = async () => Number((await page.locator('.left').innerText()).match(/(\d)\/3/)[1])
const box = await canvas.boundingBox()
const L = layout(box.width, box.height, 3, false)
const slotCenter = (i) => ({ x: box.x + L.slots[i].x + L.slots[i].w / 2, y: box.y + L.slots[i].y + L.slots[i].h / 2 })
async function drag(from, to) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await page.mouse.move(to.x, to.y, { steps: 4 })
  await page.mouse.up()
  await page.waitForTimeout(450)
}
const cell = (cx, cy) => ({ x: box.x + L.bx + (cx + 0.5) * L.c, y: box.y + L.by + (cy + 0.5) * L.c })

check('initial score 0', (await score()) === 0)
// invalid drop: outside the board (top-left corner of the screen) leaves everything as it was
const s0 = await score()
await drag(slotCenter(0), { x: box.x + 4, y: box.y + 4 })
check('invalid drop: score unchanged', (await score()) === s0)

// valid drops: place each of the three pieces, trying spots until the score rises
let placed = 0
for (let slot = 0; slot < 3; slot++) {
  const before = await score()
  const spots = [[1, 3], [5, 3], [1, 6], [5, 6], [3, 4], [0, 1], [6, 1], [3, 7]]
  for (const [cx, cy] of spots) {
    await drag(slotCenter(slot), cell(cx, cy + 1))
    if ((await score()) > before) { placed++; break }
  }
}
check('three pieces placed by dragging', placed === 3, `placed ${placed}`)
const afterTray = await score()
check('score is never negative and grows', afterTray > 0)

// tools: a wrong answer changes nothing (counter stays 3/3), a right one spends a use
check('3/3 uses at start', (await left()) === 3)
await page.getByRole('button', { name: 'Xoay', exact: true }).click()
const rad = page.locator('.opts [role=radio]')
await rad.first().waitFor()
const idx = await page.evaluate(() => [...document.querySelectorAll('.opts [role=radio]')].findIndex((b) => b.textContent.includes('Đúng')))
await rad.nth(idx === 0 ? 1 : 0).click()
for (const name of ['Tiếp tục', 'Bỏ qua', 'Đóng']) { const b = page.getByRole('button', { name }); if (await b.isVisible().catch(() => false)) { await page.waitForTimeout(350); await b.click(); break } }
await page.waitForTimeout(1200)
check('wrong tool answer: still 3/3', (await left()) === 3, String(await left().catch(() => 'n/a')))
await page.getByRole('button', { name: 'Xoay', exact: true }).click()
await rad.first().waitFor()
const idx2 = await page.evaluate(() => [...document.querySelectorAll('.opts [role=radio]')].findIndex((b) => b.textContent.includes('Đúng')))
await rad.nth(idx2).click()
for (const name of ['Tiếp tục']) { const b = page.getByRole('button', { name }); if (await b.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) { await page.waitForTimeout(350); await b.click() } }
await page.waitForTimeout(1200)
check('right tool answer arms the tool (hint shown)', await page.getByRole('status').filter({ hasText: 'Chạm khối cần xoay' }).isVisible())
await page.getByRole('button', { name: 'Thôi' }).click()
await page.waitForTimeout(300)
check('right tool answer: 2/3 left', (await left()) === 2, String(await left().catch(() => 'n/a')))

// kill the tab mid-run, reopen: the run resumes with the same score
await page.waitForTimeout(500)
const before = await score()
await page.close()
const page2 = await ctx.newPage()
watch(page2, errors)
await page2.goto(`${url}#/blocks/${ID}`)
await page2.locator('canvas').waitFor()
await page2.waitForTimeout(1200)
const resumed = Number((await page2.locator('.score [role=img]').first().getAttribute('aria-label')).replace(/\./g, ''))
check('resume after killing the tab keeps the score', resumed === before && before > 0, `${resumed} vs ${before}`)
check('resume keeps tool uses (2/3)', Number((await page2.locator('.left').innerText()).match(/(\d)\/3/)?.[1]) === 2)
const o = await overflow(page2)
check('no horizontal scroll', o.sw <= o.cw, JSON.stringify(o))

// Bỏ lượt resets
await page2.getByRole('button', { name: 'Bỏ lượt' }).click()
await page2.waitForTimeout(800)
check('Bỏ lượt starts a fresh run', Number((await page2.locator('.score [role=img]').first().getAttribute('aria-label')).replace(/\./g, '')) === 0)

check('no console errors', errors.length === 0, errors.join(' | '))
await browser.close()
srv.close()
console.log(failures() ? `\n${failures()} FAILED` : '\nblocks passed')
process.exit(failures() ? 1 : 0)
