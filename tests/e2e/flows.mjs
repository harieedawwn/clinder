// P37: library → mode picker → every mode start→finish, on a phone (touch) and a desktop (mouse + keyboard), both themes.
// Run: npm run build && node tests/e2e/flows.mjs   (SHOTS=<dir> also writes one screenshot per screen)
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, serve, seed, watch, overflow, check, failures, ROOT } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const sample = await readFile(join(ROOT, 'public/samples/vat-li-11-song-co.txt'), 'utf8')
const LONG = 'Ôn thi học kì I — Vật lí 11: Sóng cơ, giao thoa, sóng dừng và những bài tập tổng hợp khó nhằn nhất về bước sóng $\\lambda = \\dfrac{v}{f}$ cùng tần số riêng'
const SOURCE = sample.replace(/^# .*$/m, `# ${LONG}`)
const ID = 'e2e-flows'

async function device(name, viewport, theme) {
  const phone = viewport.width < 600
  const tag = `${name} ${theme}`
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block', hasTouch: phone, isMobile: phone, colorScheme: theme === 'dem' ? 'dark' : 'light' })
  const page = await ctx.newPage()
  const errors = []
  watch(page, errors)
  await seed(page, url, ID, SOURCE)
  await page.reload()

  const shot = async (s) => process.env.SHOTS && (await page.screenshot({ path: `${process.env.SHOTS}/${name}-${theme}-${s}.png` }))
  const fits = async (label) => {
    const o = await overflow(page)
    check(`${tag}: no sideways scroll, ${label}`, o.sw <= o.cw, JSON.stringify(o))
  }
  const sheet = async (mode) => {
    await page.goto(`${url}#/`)
    await page.reload()
    await page.locator('.main').first().click()
    await page.getByRole('radiogroup', { name: 'Chọn cách học' }).waitFor()
    if (mode) await page.getByRole('radio', { name: mode }).click()
  }
  const begin = () => page.getByRole('button', { name: 'Bắt đầu' }).last().click()

  /** Plays whatever is on screen until the result page; answers what it can, skips the rest. */
  async function playThrough(label, testMode) {
    await page.locator('.deck .slot').last().waitFor()
    let seen = 0
    for (let i = 0; i < 80 && !/result/.test(page.url()); i++) {
      await page.waitForTimeout(400)
      const card = page.locator('.deck .slot').last()
      if (i < 40) await fits(`${label} card ${seen++}`)
      const opt = card.locator('.opts [role=radio], .opts [role=checkbox], .spot [role=radio], .spot [role=checkbox]')
      const field = card.locator('input[type=text], textarea, .field input')
      const flip = card.locator('.flip')
      if (await flip.count()) {
        if (phone) await flip.click()
        else await page.keyboard.press('1')
        await page.getByRole('radio', { name: 'Nhớ', exact: true }).last().click()
        await page.waitForTimeout(500)
      } else if (await opt.count()) {
        if (phone) await opt.first().click()
        else await page.keyboard.press('1')
      } else if (await field.count()) { if (await field.first().isEditable()) await field.first().fill('340') }
      else if (await card.locator('.bank .chip:not(.used)').count()) await card.locator('.bank .chip:not(.used)').first().click()
      const check_ = page.getByRole('button', { name: 'Kiểm tra' })
      if ((await check_.count()) && (await check_.isEnabled())) {
        if (phone) await check_.click()
        else await page.keyboard.press('Enter')
        await page.waitForTimeout(250)
        await fits(`${label} feedback ${i}`)
      }
      const nav = page.getByRole('button', { name: /^(Câu tiếp|Xong|Nộp bài)$/ })
      const confirm = page.locator('dialog[open]').getByRole('button', { name: /^(Xong|Nộp bài)$/ })
      if (await confirm.count()) await confirm.last().click()
      else if (await nav.count()) {
        // the arrow key moves on unless a text field has the focus; then the button does
        const at = await card.locator('.count').innerText().catch(() => '')
        if (!phone) await page.keyboard.press('ArrowRight')
        if (phone || (await page.locator('.deck .count').last().innerText().catch(() => at)) === at) await nav.last().click()
      }
    }
    if (!/result/.test(page.url())) console.log('stuck on:', (await page.locator('.play').innerText()).replace(/\n+/g, ' | ').slice(0, 400))
    await page.waitForURL(/result/, { timeout: 5000 }).catch(() => {})
    check(`${tag}: ${label} reaches the result`, /result/.test(page.url()), page.url())
    if (/result/.test(page.url())) {
      await page.locator('.result .big').waitFor()
      await page.waitForTimeout(1300)
      await fits(`${label} result`)
      await shot(`${testMode ? 'test' : label}-result`)
    }
  }

  await page.goto(`${url}#/`)
  await page.locator('.main').first().waitFor()
  check(`${tag}: theme applied`, (await page.evaluate(() => document.documentElement.dataset.theme)) === theme)
  await fits('library')
  await shot('library')

  await sheet()
  await page.waitForTimeout(900)
  await fits('mode picker')
  await shot('picker')
  const tiles = await page.locator('.tile').count()
  check(`${tag}: five modes on the sheet`, tiles === 5, String(tiles))

  await sheet('Luyện tập')
  await begin()
  await playThrough('practice')

  await sheet('Làm bài')
  await begin()
  await playThrough('exam', true)

  // Xem lại, then Lướt đề
  await page.getByRole('button', { name: 'Xem lại' }).click()
  await page.locator('.deck .slot').last().waitFor()
  await page.waitForTimeout(500)
  await fits('review')

  await sheet('Ôn thẻ')
  await begin()
  await page.locator('.deck .count').last().waitFor()
  const cardTotal = (await page.locator('.deck .count').last().innerText()).split('/')[1].trim()
  await playThrough('cards')
  // "Làm lại" after a card session plays the cards again, not the whole set
  await page.locator('.actions').getByRole('button', { name: 'Làm lại' }).first().click()
  await page.locator('.deck .count').last().waitFor()
  await page.waitForTimeout(500)
  const again = (await page.locator('.deck .count').last().innerText()).split('/')[1].trim()
  check(`${tag}: Làm lại after Ôn thẻ plays the cards again`, again === cardTotal, `${again} items, the card session had ${cardTotal}`)

  await sheet('Lướt đề')
  await begin()
  await page.locator('.q').first().waitFor()
  await fits('Lướt đề')
  await page.getByRole('button', { name: 'Lật hết' }).click()
  await fits('Lướt đề, all open')
  await shot('read')
  await page.goto(`${url}#/key/${ID}`)
  await page.locator('.rows').first().waitFor()
  await fits('answer key')

  await sheet('Xếp khối')
  await begin()
  await page.waitForFunction(() => window.__dig, null, { timeout: 30000 })
  await page.waitForTimeout(1500)
  await fits('Xếp khối')
  await shot('dig')

  check(`${tag}: no console errors`, errors.length === 0, errors.slice(0, 4).join(' | '))
  await ctx.close()
}

// each in its own context (own storage), side by side to stay under three minutes
await Promise.all(['sang', 'dem'].flatMap((theme) => [
  device('phone', { width: 360, height: 780 }, theme),
  device('desktop', { width: 1440, height: 900 }, theme),
]))
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
