// P27: plays every game start→finish on a 360×780 phone. Run: npm run build && node tests/e2e/games.mjs
import { chromium, serve, seed, watch, overflow, check, failures, mcqSource } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', hasTouch: true, isMobile: true })
const page = await ctx.newPage()
const errors = []
watch(page, errors)
const ID = 'e2e-games'
await seed(page, url, ID, mcqSource(14))

const noScroll = async (label) => {
  const o = await overflow(page)
  check(`no horizontal scroll: ${label}`, o.sw <= o.cw, JSON.stringify(o))
}
const options = () => page.locator('.opts [role=radio]')
/** Click the right (or a wrong) mcq option. */
async function answer(right) {
  await options().first().waitFor({ timeout: 5000 }).catch(async (e) => { console.log((await page.locator('body').innerText()).slice(0, 600)); throw e })
  const idx = await page.evaluate((right) => {
    const o = [...document.querySelectorAll('.opts [role=radio]')]
    const i = o.findIndex((b) => b.textContent.includes('Đúng'))
    return right ? i : o.findIndex((_, k) => k !== i)
  }, right)
  await options().nth(idx).click()
}
const settle = async () => {
  // with an explanation the card waits for a tap; without one it moves on by itself
  const next = page.getByRole('button', { name: 'Tiếp tục' })
  if (await next.waitFor({ state: 'visible', timeout: 1500 }).then(() => true, () => false)) { await page.waitForTimeout(350); await next.click() }
}
const goPicker = async () => { await page.goto(`${url}#/`); await page.waitForTimeout(150); await page.goto(`${url}#/challenge/${ID}`); await page.getByText('Chọn một trò chơi').waitFor() }
const bestOf = (name) => page.locator('.rec', { hasText: 'Kỷ lục' })

// ---------- Leo thang: win ----------
await goPicker()
await noScroll('picker')
await page.getByRole('button', { name: 'Chơi' }).nth(0).click()
let helps = { skipDisabledAfter: false }
for (let step = 1; step <= 12; step++) {
  if (step === 2) {
    await page.getByRole('button', { name: /Bỏ hai/ }).click()
    check('Leo thang: Bỏ hai leaves 2 options', (await options().count()) === 2, String(await options().count()))
    await page.getByRole('button', { name: /Đổi câu/ }).click()
    check('Leo thang: Đổi câu spent only once', await page.getByRole('button', { name: /Đổi câu \(đã dùng\)/ }).isDisabled())
  }
  if (step === 3) await noScroll('Leo thang question')
  await answer(true)
  await settle()
}
await page.getByText('Qua đủ mọi bậc').waitFor({ timeout: 5000 })
const winTxt = await page.locator('body').innerText()
check('Leo thang win pays 5.000 at step 12', /5\.000\s*điểm/.test(winTxt.replace(/\s+/g, ' ')))
await noScroll('Leo thang result')

// ---------- Leo thang: fall to safe point ----------
await page.getByRole('button', { name: 'Chơi lại' }).click()
for (let step = 1; step <= 5; step++) { await answer(true); await settle() }
await answer(false)
await settle()
await page.getByText(/Dừng ở bậc 6\/12/).waitFor({ timeout: 5000 })
const fallTxt = await page.locator('body').innerText()
const m = fallTxt.match(/([\d.]+)\s*điểm/)
const got = m ? Number(m[1].replace(/\./g, '')) : -1
check('Leo thang: falling at step 6 keeps safe point 4 (prize 500)', got === 500, `got ${got}`)
check('Leo thang: result offers retry of missed items', await page.getByRole('button', { name: /Làm lại câu sai \(1\)/ }).isVisible())

// ---------- Ba chặng ----------
await goPicker()
await page.getByRole('button', { name: 'Chơi' }).nth(1).click()
await page.getByRole('button', { name: 'Bắt đầu' }).click()
check('Ba chặng: timer visible', await page.getByRole('timer').isVisible())
await noScroll('Ba chặng warm-up')
for (let i = 0; i < 4; i++) { await answer(true); await page.waitForTimeout(550) }
await page.waitForTimeout(45500)
await page.getByRole('button', { name: 'Bắt đầu' }).click()
for (let i = 0; i < 4; i++) { await answer(true); await settle() }
await page.getByRole('button', { name: /Vào chặng cuối/ }).click()
for (let i = 0; i < 3; i++) {
  await page.getByRole('button', { name: /Chốt/ }).click()
  await answer(i !== 1)
  await settle()
}
await page.getByText(/Đạt|Khá|Tốt|điểm/).first().waitFor({ timeout: 5000 })
const stagesTxt = await page.locator('body').innerText()
const sm = stagesTxt.match(/(-?[\d.]+)\s*điểm/)
check('Ba chặng: score never negative', sm && Number(sm[1].replace(/\./g, '')) >= 0, stagesTxt.slice(0, 200))

// ---------- Rút thẻ ----------
await goPicker()
await page.getByRole('button', { name: 'Chơi' }).nth(2).click()
for (let t = 1; t <= 10; t++) {
  await answer(t !== 4)
  if (t === 4) { await settle(); continue }
  // cards appear after a right answer (auto-hold 700 ms when no explain; here explain exists → tap)
  await settle()
  await page.locator('.hand .face').first().click()
  await page.getByRole('button', { name: /Lượt tiếp|Xem kết quả/ }).click()
}
await page.getByText('Chọn trò khác').waitFor({ timeout: 5000 })
const drawTxt = await page.locator('body').innerText()
const dm = drawTxt.match(/(-?[\d.]+)\s*điểm/)
check('Rút thẻ: 10 turns, score never negative', dm && Number(dm[1].replace(/\./g, '')) >= 0, drawTxt.slice(0, 200))
await noScroll('Rút thẻ result')

check('no console errors', errors.length === 0, errors.join(' | '))
await browser.close()
srv.close()
console.log(failures() ? `\n${failures()} FAILED` : '\nall games passed')
process.exit(failures() ? 1 : 0)
