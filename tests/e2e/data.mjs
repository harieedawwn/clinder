// P37 data-loss checks: a tab that only looked must never write over what another tab saved.
// Run: npm run build && node tests/e2e/data.mjs
import { chromium, serve, seed, watch, check, failures, mcqSource } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block' })
const errors = []
const ID = 'e2e-data'

const open = async () => {
  const page = await ctx.newPage()
  watch(page, errors)
  return page
}
const stored = (page) => page.evaluate(async (key) => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const v = await new Promise((ok) => { const r = db.transaction('keyval').objectStore('keyval').get(key); r.onsuccess = () => ok(r.result) })
  db.close()
  return { history: v?.history.length ?? 0, results: Object.keys(v?.results ?? {}).length }
}, `prog:${ID}`)

// The old tab: the library has read this set's progress for its card.
const old = await open()
await seed(old, url, ID, mcqSource(2))
await old.reload()
await old.locator('.main').first().waitFor()
await old.waitForTimeout(500)

// The other tab does a whole attempt.
const fresh = await open()
await fresh.goto(`${url}#/play/${ID}`)
for (let i = 0; i < 2; i++) {
  const slot = fresh.locator('.deck .slot').last()
  await slot.locator('.opts [role=radio]').first().click()
  await fresh.getByRole('button', { name: 'Kiểm tra' }).click()
  await fresh.getByRole('button', { name: /Câu tiếp|Xong/ }).last().click()
  await fresh.waitForTimeout(500)
}
await fresh.waitForURL(/result/)
await fresh.waitForTimeout(500)
const saved = await stored(fresh)
check('the attempt is saved', saved.history === 1 && saved.results === 2, JSON.stringify(saved))

// The old tab is put away: it has nothing new to say.
await old.evaluate(() => {
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('pagehide'))
})
await old.waitForTimeout(500)
const after = await stored(fresh)
check('closing a tab that only looked keeps the other tab’s results', after.history === 1 && after.results === 2, JSON.stringify(after))

// A set added in the other tab survives the old tab writing its library index again.
const titles = (page) => page.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const v = await new Promise((ok) => { const r = db.transaction('keyval').objectStore('keyval').get('sets:index'); r.onsuccess = () => ok(r.result) })
  db.close()
  return v.map((e) => e.id)
})
await fresh.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const t = db.transaction('keyval', 'readwrite')
  const store = t.objectStore('keyval')
  const index = await new Promise((ok) => { const r = store.get('sets:index'); r.onsuccess = () => ok(r.result) })
  store.put({ id: 'e2e-new', title: 'Bộ thêm ở tab khác', source: '# Bộ thêm ở tab khác', createdAt: 1, updatedAt: 1 }, 'set:e2e-new')
  store.put([...index, { id: 'e2e-new', title: 'Bộ thêm ở tab khác', count: 0, updatedAt: 1 }], 'sets:index')
  await new Promise((ok) => (t.oncomplete = ok))
  db.close()
})
await old.evaluate(() => {
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
})
await old.getByText('Bộ thêm ở tab khác').waitFor({ timeout: 3000 }).catch(() => {})
// opening a set and starting it writes the index
await old.locator('.main').first().click()
await old.getByRole('button', { name: 'Bắt đầu' }).last().click()
await old.locator('.deck .slot').last().waitFor()
await old.waitForTimeout(400)
check('the other tab’s new set stays in the library', (await titles(old)).includes('e2e-new'), (await titles(old)).join())

check('no console errors', errors.length === 0, errors.join('\n'))
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
