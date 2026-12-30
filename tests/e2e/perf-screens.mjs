// P38: moving between the app's screens at 4× CPU, with 60 sets in the library and 100 questions in the open one.
// Prints the long tasks (goal: none over 50 ms on a quiet machine); fails only on a real freeze, since the sandbox is noisy.
// Run: npm run build && node tests/e2e/perf-screens.mjs
import { chromium, serve, seed, watch, check, failures, mcqSource } from './lib.mjs'

const LIMIT = 130
const { srv, url } = await serve()
const browser = await chromium.launch()
const errors = []
const page = await (await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage()
watch(page, errors)
await page.addInitScript(() => {
  window.__long = []
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)) }).observe({ type: 'longtask' })
})
await seed(page, url, 'big', mcqSource(100))
await page.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const t = db.transaction('keyval', 'readwrite')
  const now = Date.now()
  t.objectStore('keyval').put(Array.from({ length: 60 }, (_, i) => ({
    id: i ? `x${i}` : 'big', title: `${i ? 'Bộ' : 'ĐẦU:'} ôn tập rất dài về Sóng cơ, giao thoa và sóng dừng số ${i}`, subject: ['Vật lí', 'Hóa học', 'Sinh học'][i % 3], count: 100, updatedAt: now - i * 1e8,
  })), 'sets:index')
  await new Promise((ok) => (t.oncomplete = ok))
})
await page.reload()
await page.locator('.main').first().waitFor()
await page.waitForTimeout(800)
check('every card arrives', (await page.locator('.slot .main').count()) >= 60)
const cdp = await page.context().newCDPSession(page)
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })

async function step(name, act) {
  await page.evaluate(() => (window.__long.length = 0))
  await act()
  await page.waitForTimeout(900)
  const long = await page.evaluate(() => [...window.__long])
  console.log(`      ${name}: ${long.length ? long.join(', ') + ' ms' : 'nothing over 50 ms'}`)
  check(`${name} does not freeze`, Math.max(0, ...long) <= LIMIT, long.join(' '))
}
const hash = (h) => () => page.evaluate((h) => { location.hash = h }, h)

await step('opening a set', () => page.locator('.main', { hasText: 'ĐẦU:' }).last().click())
await step('starting', () => page.locator('dialog[open] .btn.primary').last().click())
await step('answering', () => page.locator('.deck .slot').last().locator('.opts [role=radio]').first().click())
await step('back to the library', hash('#/'))
await step('Lướt đề', hash('#/read/big'))
await page.waitForTimeout(1500)
check('Lướt đề ends with every question', (await page.locator('.read .q').count()) === 100)
await step('Đáp án', hash('#/key/big'))
await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
check('a print has every question', (await page.locator('.key ol > li').count()) === 100)
await hash('#/')()
await page.waitForTimeout(900)
await step('settings', () => page.getByLabel('Cài đặt').locator('visible=true').first().click())
await page.waitForTimeout(500)
const glass = await page.evaluate(() => ({ moving: 'moving' in document.documentElement.dataset, filter: getComputedStyle(document.querySelector('dialog[open] .glass')).backdropFilter, tier: document.documentElement.dataset.glass }))
check('glass comes back once the sheet rests', !glass.moving && (glass.tier === 'solid' || glass.filter.includes('blur(16px)')), JSON.stringify(glass))
check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '))
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
