// P37/P38: the game chunk's load time, what a frame costs (draw calls, triangles, script at 4× CPU), "Đo máy", and the glass tiers falling back to solid.
// Frame numbers are script time with GL draws stubbed (the sandbox has a software GPU): a phone decides the rest.
// Run: npm run build && node tests/e2e/perf.mjs
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, chromium, serve, seed, watch, check, failures, mcqSource } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const errors = []
const open = async (options = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', ...options })
  const page = await ctx.newPage()
  watch(page, errors)
  return { page, cdp: await ctx.newCDPSession(page) }
}

check('the game is not downloaded with the app', !/url:"?assets\/DigRun-/.test(readFileSync(join(ROOT, 'dist/sw.js'), 'utf8').replace(/"url"/g, 'url')))

// ---- game chunk ----
{
  const { page, cdp } = await open()
  await page.goto(url)
  await page.waitForTimeout(600)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  // a middling phone connection
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: (6 * 1024 * 1024) / 8, uploadThroughput: (2 * 1024 * 1024) / 8 })
  const started = Date.now()
  await page.evaluate(() => (location.hash = '#/lab/dig'))
  await page.waitForFunction(() => window.__dig, null, { timeout: 40000 })
  const ms = Date.now() - started
  console.log(`      game ready ${ms} ms after the tap (CPU 4×, 6 Mbit/s, 80 ms)`)
  check('the game opens within 8 s on a slow phone', ms < 8000, `${ms} ms`)

  // ---- nuke at 4× CPU ----
  const run = await page.evaluate(async () => {
    const d = window.__dig
    const s = d.game.stage
    const gl = s.renderer.getContext()
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) gl[k] = () => {}
    s.setLevel(0)
    const most = { calls: 0, triangles: 0 }
    s.onframe = () => { most.calls = Math.max(most.calls, s.load.calls); most.triangles = Math.max(most.triangles, s.load.triangles) }
    d.tweak((r) => {
      d.widen(r)
      r.armed = [{ type: 'hatnhan', at: 20 * 40 + 20, dir: 0 }]
    })
    const still = () => new Promise((ok) => { const look = () => (!d.game.busy && !s.running ? ok() : setTimeout(look, 100)); setTimeout(look, 300) })
    await still()
    // the real animation loop, not the stepped clock: every frame's script time is counted
    const idle = { ...most }
    d.frames.cost.length = 0
    d.game.explode()
    await still()
    const cost = [...d.frames.cost].sort((a, b) => a - b)
    const at = (q) => Math.round(cost[Math.min(cost.length - 1, Math.floor(cost.length * q))] * 10) / 10
    return { frames: cost.length, median: at(0.5), p95: at(0.95), worst: at(1), over: cost.filter((c) => c > 16.7).length, idle, most }
  })
  console.log(`      nuke, CPU 4×: ${run.frames} frames, script median ${run.median} ms, p95 ${run.p95} ms, worst ${run.worst} ms, ${run.over} over 16.7 ms`)
  console.log(`      draw calls ${run.idle.calls} idle, ${run.most.calls} at most; triangles ${run.idle.triangles} idle, ${run.most.triangles} at most`)
  // target 4 ms on a quiet machine; the limit leaves room for a busy one
  check('the first nuke leaves room for 60 fps (p95 script ≤ 6 ms, no frame over 33 ms)', run.frames > 60 && run.p95 <= 6 && run.worst <= 33, JSON.stringify(run))
  check('draw calls ≤ 60 idle, ≤ 120 mid-nuke', run.idle.calls <= 60 && run.most.calls <= 120, JSON.stringify(run))
  check('triangles ≤ 300k idle, ≤ 500k mid-nuke', run.idle.triangles <= 300_000 && run.most.triangles <= 500_000, JSON.stringify(run))

  // ---- Đo máy ----
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await page.evaluate(() => window.__dig.tweak((r) => { r.ask = null; r.offer = null; r.status = 'playing'; r.contracts = [] }))
  const before = await page.evaluate(() => JSON.stringify(window.__dig.run()))
  await page.getByLabel('Tùy chọn ván').click()
  await page.getByText('Đo máy').click()
  const line = await page.locator('.line').innerText({ timeout: 40000 })
  console.log(`      ${line}`)
  check('"Đo máy" gives one line and leaves the run alone', /fps/.test(line) && before === (await page.evaluate(() => JSON.stringify(window.__dig.run()))), line)
  check('its panel fits 360', await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth))
  await page.context().close()
}

// ---- glass tiers ----
const sheetStyle = async (page) => {
  await page.locator('.main').first().click()
  await page.locator('dialog[open] .glass').first().waitFor()
  await page.waitForTimeout(1500)
  return page.evaluate(() => {
    const el = document.querySelector('dialog[open] .glass')
    return { tier: document.documentElement.dataset.glass, filter: getComputedStyle(el).backdropFilter, background: getComputedStyle(el).backgroundColor }
  })
}
const library = async (page) => {
  await seed(page, url, 'e2e-perf', mcqSource(3))
  await page.reload()
  await page.locator('.main').first().waitFor()
}
{
  const { page } = await open()
  await library(page)
  const fast = await sheetStyle(page)
  check('glass: blurred on a capable device', fast.tier !== 'solid' && fast.filter !== 'none', JSON.stringify(fast))
  await page.context().close()
}
{
  const { page, cdp } = await open()
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await library(page)
  const reduced = await sheetStyle(page)
  check('glass: solid with reduced transparency', reduced.tier === 'solid' && reduced.filter === 'none', JSON.stringify(reduced))
  await page.context().close()
}
{
  // a slow phone: every frame takes 30 ms while the first sheet opens
  const { page } = await open({ hasTouch: true, isMobile: true })
  await library(page)
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => raf(() => setTimeout(() => cb(performance.now()), 30))
  })
  const slow = await sheetStyle(page)
  check('glass: a slow device drops to solid', slow.tier === 'solid' && slow.filter === 'none', JSON.stringify(slow))
  await page.context().close()
}

check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '))
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
