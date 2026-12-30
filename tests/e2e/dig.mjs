// Xếp khối (#/lab/dig and #/blocks/<id>) with real pointer input. Run after `npm run build`. A few minutes on software GL.
import { check, chromium, failures, mcqSource, overflow, seed, serve, watch } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const errors = []

async function open(viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, serviceWorkers: 'block' })
  const page = await ctx.newPage()
  watch(page, errors)
  await page.goto(url + '#/lab/dig')
  await page.waitForFunction(() => window.__dig, null, { timeout: 20000 })
  // software GL: one pixel per CSS pixel and no debris outlines keep the clock near real time
  await page.evaluate(() => { window.__dig.game.stage.quality = 0 })
  return page
}
const settle = (page) => page.waitForFunction(() => !window.__dig.game.busy && !window.__dig.game.stage.running, null, { timeout: 30000 })
const spot = (page, i) => page.evaluate((i) => {
  const r = document.querySelector('.dig canvas').getBoundingClientRect()
  const p = window.__dig.game.stage.rig.screen((i % 40) - 19.5, 0, Math.floor(i / 40) - 19.5)
  return { x: r.left + p.x, y: r.top + p.y }
}, i)
const drag = async (page, from, to) => {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 2 })
  await page.mouse.move(to.x, to.y, { steps: 2 })
  await page.waitForTimeout(80)
  await page.mouse.up()
}

async function phone() {
  const page = await open({ width: 360, height: 780 })
  await settle(page)
  const before = await page.evaluate(() => window.__dig.frames.drawn)
  await page.waitForTimeout(600)
  check('nothing renders while idle', (await page.evaluate(() => window.__dig.frames.drawn)) === before)
  check('no sideways scroll at 360', await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth))

  // place a piece: a single tile, dragged from the tray
  const plan = await page.evaluate(() => {
    const d = window.__dig
    d.tweak((r) => { r.tray[0] = { id: 'I1-0', ink: 2 } })
    const run = d.run()
    const c = d.game.tray.centre(0)
    const r = document.querySelector('.dig canvas').getBoundingClientRect()
    return { x: r.left + c.x, y: r.top + c.y, floor: run.world.kind.indexOf(0) }
  })
  await settle(page)
  await drag(page, plan, await spot(page, plan.floor))
  await settle(page)
  check('piece lands where it was dropped', await page.evaluate((i) => window.__dig.run().stats.placed === 1 && window.__dig.game.stage.board.ink[i] > 0, plan.floor))
  // drag a bomb in and set it off
  const box = await page.locator('.slot').first().boundingBox()
  await drag(page, { x: box.x + 25, y: box.y + 25 }, await spot(page, plan.floor + 41))
  await settle(page)
  check('bomb is armed', await page.evaluate(() => window.__dig.run().armed.length === 1))
  await page.locator('.boom').click()
  await settle(page)
  check('the picture matches the engine after the blast', await same(page))
  check('the blast opened the pit', await page.evaluate(() => window.__dig.run().stats.broken > 0))

  // a full burst of questions
  await page.evaluate(() => window.__dig.tweak((r) => { r.charges = 2; r.inv = [] }))
  await page.locator('.bar.ready').click()
  await page.locator('.ask').waitFor()
  check('question panel fits 360', await page.evaluate(() => { const v = document.querySelector('.veil'); return v.scrollWidth === v.clientWidth }))
  await page.close()
}

const same = (page) => page.evaluate(() => {
  const { game, run } = window.__dig
  const w = run().world
  const t = game.stage.terrain
  return w.kind.every((k, i) => k === t.kind[i] && (k === 0 || w.hp[i] === t.hp[i]) && w.ink[i] === game.stage.board.ink[i])
})

/** All 24 bombs, three levels, chained in pairs, on the hand-stepped clock: no errors, and the picture ends equal to the engine. */
async function every() {
  const page = await open({ width: 320, height: 568 })
  const bad = await page.evaluate(async () => {
    const d = window.__dig
    const s = d.game.stage
    const ids = ['phao', 'tron', 'day', 'cot', 'chuthap', 'cheo', 'khoan', 'chum', 'hengio', 'daychuyen', 'tu', 'nhiet', 'song', 'lan', 'nay', 'tenlua', 'hoden', 'phale', 'muabom', 'tia', 'diachan', 'nhanban', 'hatnhan', 'phanvatchat']
    const gl = s.renderer.getContext()
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) gl[k] = () => {}
    const bad = []
    for (let k = 0; k < ids.length; k++) {
      d.tweak((r) => {
        d.widen(r)
        r.world.kind.forEach((v, i) => { r.world.ink[i] = v === 0 && i % 3 ? (i % 6) + 1 : 0 })
        r.levels = { [ids[k]]: (k % 3) + 1 }
        r.armed = [{ type: ids[k], at: 20 * 40 + 20, dir: k % 4 }, { type: ids[(k + 7) % 24], at: 19 * 40 + 19, dir: 1 }]
      })
      d.game.explode()
      for (let t = 0; t < 40 && d.game.busy; t++) s.advance(250)
      s.advance(2500)
      const w = d.run().world
      const ok = !d.game.busy && w.kind.every((v, i) => v === s.terrain.kind[i] && w.ink[i] === s.board.ink[i])
      if (!ok) bad.push(ids[k])
      if (k % 3 === 2) d.tweak((r) => { r.ask = null; r.offer = null; r.status = 'playing'; r.world.kind.forEach((v, i) => { if (v === 0 && Math.max(Math.abs((i % 40) - 20), Math.abs(Math.floor(i / 40) - 20)) > 3) { r.world.kind[i] = 1 + (i % 7); r.world.hp[i] = [0, 1, 2, 3, 3, 2, 5, 8][r.world.kind[i]] } }) })
      await new Promise((r) => setTimeout(r))
    }
    return bad
  })
  check(`all 24 bombs play and end in step with the engine ${bad.join(' ')}`, bad.length === 0)
  await page.close()
}

/** Lab panels: the bomb list, the hand, Xưởng and Sổ mỏ with its turntable. */
async function panels() {
  const page = await open({ width: 360, height: 780 })
  await settle(page)
  await page.getByRole('button', { name: 'Tùy chọn ván' }).click()
  await page.getByRole('menuitem', { name: 'Thử mọi quả bom' }).click()
  await page.locator('[data-bomb=tia]').click()
  check('any bomb can be taken in hand', await page.evaluate(() => window.__dig.run().inv.includes('tia')))
  await page.locator('.slot:not(.empty)').last().click()
  check('tapping a bomb explains it', await page.locator('.tip').getByText('Tia rộng 3 ô').isVisible())
  await page.evaluate(() => window.__dig.tweak((r) => { r.coins = 500 }))
  await page.getByRole('button', { name: 'Xưởng' }).click()
  await page.locator('li').filter({ hasText: 'Tia' }).getByRole('button').click()
  check('Xưởng raises a level', await page.evaluate(() => window.__dig.run().levels.tia === 2))
  const o = await overflow(page)
  check('Xưởng fits 360', o.sw === o.cw)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Đóng' }).first().click().catch(() => {})
  // a blast discovers its bomb, then the book can turn it
  await page.evaluate(() => { const d = window.__dig; d.tweak((r) => { r.armed = [{ type: 'tia', at: 20 * 40 + 20, dir: 0 }] }); d.game.explode(); d.game.stage.advance(8000) })
  await page.getByRole('button', { name: 'Sổ mỏ' }).click()
  await page.getByRole('button', { name: 'Tia', exact: true }).click()
  check('Sổ mỏ shows the turntable', await page.locator('canvas[aria-label="Hình quả bom đang xoay"]').isVisible())
  await page.close()
}

/** Mỏ and lối chơi, the việc phụ, a relic from a chest and the other tabs of Sổ mỏ. */
async function variety() {
  const page = await open({ width: 360, height: 640 })
  await settle(page)
  const fits = () => page.evaluate(() => [...document.querySelectorAll('.start, .veil, .sheet, dialog[open]')].every((e) => e.scrollWidth <= e.clientWidth) && document.documentElement.scrollWidth === document.documentElement.clientWidth)
  await page.getByRole('button', { name: 'Tùy chọn ván' }).click()
  await page.getByRole('menuitem', { name: 'Đổi mỏ và lối chơi' }).click()
  await page.locator('.start .card').first().waitFor()
  check('the start screen offers three mines and Mỏ hôm nay', (await page.locator('.start .card').count()) === 4 && (await fits()))
  await page.locator('.start .card').first().click()
  check('then three lối chơi', (await page.locator('.start .card').count()) === 3 && (await fits()))
  await page.locator('.start .card').first().click()
  await page.locator('.pick').waitFor()
  check('two taps start a run with its mine and lối chơi', await page.evaluate(() => window.__dig.run().style !== null && window.__dig.run().contracts.length === 3))
  await page.locator('.pick li button').first().click()
  check('the việc phụ is taken', await page.evaluate(() => window.__dig.run().contract !== null) && (await page.locator('.goal').isVisible()))
  // a chest right beside the pit, then a blast on it
  await page.evaluate(() => {
    const d = window.__dig
    const i = d.run().world.kind.indexOf(0) - 1
    d.tweak((r) => { r.world.find[i] = 1; r.armed = [{ type: 'phao', at: i + 1, dir: 0 }] })
    d.game.explode()
    d.game.stage.advance(9000)
    d.sync()
  })
  check('the first chest gives a cổ vật', await page.evaluate(() => window.__dig.run().relics.length === 1))
  check('the cổ vật is on the HUD', (await page.locator('.chips .relic').count()) === 1)
  await page.getByRole('button', { name: 'Sổ mỏ' }).click()
  for (const [tab, sel] of [['Cổ vật', '.shelf button'], ['Mỏ', '.mines li'], ['Hóa thạch', '.shelf .unknown']]) {
    await page.getByRole('radio', { name: tab }).click()
    await page.waitForTimeout(600)
    const found = await page.locator(sel).count()
    check(`Sổ mỏ tab ${tab}`, found > 0 && (await fits()), `${found} entries`)
  }
  await page.close()
}

/** A real set: the soak bot plays a seeded run to phá đảo, with a reload half way. */
async function full() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, serviceWorkers: 'block' })
  // the same seed every time
  await ctx.addInitScript(() => { let s = 12345; Math.random = () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646 })
  const page = await ctx.newPage()
  watch(page, errors)
  await seed(page, url, 'e2e-dig', mcqSource(8))
  const start = async () => {
    await page.goto(`${url}#/blocks/e2e-dig`)
    await page.reload()
    await page.waitForFunction(() => window.__dig, null, { timeout: 20000 })
    await page.evaluate(() => {
      const gl = window.__dig.game.stage.renderer.getContext()
      for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) gl[k] = () => {}
    })
  }
  const play = (steps) => page.evaluate(async (steps) => {
    const d = window.__dig
    const { botStep, makeBot } = await d.bot()
    const bot = (window.__bot ??= makeBot('careful', 5))
    const s = d.game.stage
    for (let k = 0; k < steps; k++) {
      const run = d.run()
      if (run.status !== 'playing' || (run.won && !run.ask && !run.offer)) break
      const events = botStep(run, bot)
      if (!events) break
      d.act(events)
      s.advance(100)
      for (let t = 0; t < 60 && d.game.busy; t++) s.advance(250)
      s.advance(400)
      if (k % 20 === 0) await new Promise((r) => setTimeout(r))
    }
    s.advance(3000)
    const r = d.run()
    return { placed: r.stats.placed, won: r.won, status: r.status, kind: r.world.kind.join(''), coins: r.coins }
  }, steps)

  await start()
  const half = await play(60)
  await page.waitForTimeout(500)
  await start()
  const back = await page.evaluate(() => { const r = window.__dig.run(); return { placed: r.stats.placed, kind: r.world.kind.join(''), coins: r.coins } })
  check('a reload resumes the run', half.placed > 5 && back.placed === half.placed && back.kind === half.kind && back.coins === half.coins)
  let end = half
  for (let k = 0; k < 12 && !end.won && end.status === 'playing'; k++) end = await play(100)
  check('the seeded run reaches phá đảo', end.won)
  await page.locator('.crater').waitFor({ timeout: 10000 }).catch(() => {})
  check('the panel says Độ sâu 1 opened', await page.locator('.crater').getByText('Đã mở Độ sâu 1').isVisible())
  check('the phá đảo panel offers the test', await page.locator('.crater').getByRole('button', { name: 'Làm bài' }).isVisible())
  check('records are kept', await page.evaluate(() => window.__dig.records().fastestMs !== null && window.__dig.records().bestScore > 0))
  await page.locator('.crater').getByRole('button', { name: 'Chơi tiếp' }).click()
  check('play goes on after phá đảo', await page.evaluate(() => !document.querySelector('.crater')))
  await page.getByRole('button', { name: 'Tùy chọn ván' }).click()
  await page.getByRole('menuitem', { name: 'Bỏ lượt' }).click()
  await page.locator('.confirm').getByRole('button', { name: 'Bỏ lượt' }).click()
  check('a returning player chooses the next run, with Độ sâu 1 open', (await page.locator('.start').isVisible()) && (await page.locator('.start .depth').isVisible()))
  await ctx.close()
}

async function desktop() {
  const page = await open({ width: 1440, height: 900 })
  await settle(page)
  check('desktop: canvas fills the window', await page.evaluate(() => document.querySelector('.dig canvas').getBoundingClientRect().width === document.documentElement.clientWidth))
  check('desktop: controls dock on the right', await page.evaluate(() => document.querySelector('.head').getBoundingClientRect().left >= 1440 - 345))
  const plan = await page.evaluate(() => {
    const d = window.__dig
    d.tweak((r) => { r.tray[0] = { id: 'I1-0', ink: 2 } })
    const c = d.game.tray.centre(0)
    return { x: c.x, y: c.y + document.querySelector('.dig canvas').getBoundingClientRect().top, floor: d.run().world.kind.indexOf(0) }
  })
  await settle(page)
  await drag(page, plan, await spot(page, plan.floor))
  await settle(page)
  check('desktop: mouse places a piece', await page.evaluate(() => window.__dig.run().stats.placed === 1))
  await page.keyboard.press('KeyX')
  check('desktop: X opens Xưởng', await page.getByRole('dialog', { name: 'Xưởng' }).isVisible())
  await page.close()
}

await Promise.all([phone(), every(), panels(), desktop(), variety()])
await full()
check(`no console errors ${errors.slice(0, 3).join(' | ')}`, errors.length === 0)
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
