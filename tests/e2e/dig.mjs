// P34: Xếp khối v3 playground (#/lab/dig) with real pointer input. Run after `npm run build`. About a minute on software GL.
import { check, chromium, failures, serve, watch } from './lib.mjs'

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
  const p = window.__dig.game.stage.rig.screen((i % 24) - 11.5, 0, Math.floor(i / 24) - 11.5)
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
  await drag(page, { x: box.x + 25, y: box.y + 25 }, await spot(page, plan.floor + 25))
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
        r.armed = [{ type: ids[k], at: 12 * 24 + 12, dir: k % 4 }, { type: ids[(k + 7) % 24], at: 11 * 24 + 11, dir: 1 }]
      })
      d.game.explode()
      for (let t = 0; t < 40 && d.game.busy; t++) s.advance(250)
      s.advance(2500)
      const w = d.run().world
      const ok = !d.game.busy && w.kind.every((v, i) => v === s.terrain.kind[i] && w.ink[i] === s.board.ink[i])
      if (!ok) bad.push(ids[k])
      if (k % 3 === 2) d.tweak((r) => { r.ask = null; r.offer = null; r.status = 'playing'; r.world.kind.forEach((v, i) => { if (v === 0 && Math.max(Math.abs((i % 24) - 12), Math.abs(Math.floor(i / 24) - 12)) > 3) { r.world.kind[i] = 1 + (i % 7); r.world.hp[i] = [0, 1, 2, 3, 3, 2, 5, 8][r.world.kind[i]] } }) })
      await new Promise((r) => setTimeout(r))
    }
    return bad
  })
  check(`all 24 bombs play and end in step with the engine ${bad.join(' ')}`, bad.length === 0)
  await page.close()
}

await Promise.all([phone(), every()])
check(`no console errors ${errors.slice(0, 3).join(' | ')}`, errors.length === 0)
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
