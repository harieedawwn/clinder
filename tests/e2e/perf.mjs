// P37: the game chunk's load time, the nuke's frame cost at 4× CPU, and the glass tiers falling back to solid.
// Frame numbers are script time with GL draws stubbed (the sandbox has a software GPU): a phone decides the rest.
// Run: npm run build && node tests/e2e/perf.mjs
import { chromium, serve, seed, watch, check, failures, mcqSource } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const errors = []
const open = async (options = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', ...options })
  const page = await ctx.newPage()
  watch(page, errors)
  return { page, cdp: await ctx.newCDPSession(page) }
}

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
    d.tweak((r) => {
      d.widen(r)
      r.armed = [{ type: 'hatnhan', at: 20 * 40 + 20, dir: 0 }]
    })
    const still = () => new Promise((ok) => { const look = () => (!d.game.busy && !s.running ? ok() : setTimeout(look, 100)); setTimeout(look, 300) })
    await still()
    // the real animation loop, not the stepped clock: every frame's script time is counted
    d.frames.cost.length = 0
    d.game.explode()
    await still()
    const cost = [...d.frames.cost].sort((a, b) => a - b)
    const at = (q) => Math.round(cost[Math.min(cost.length - 1, Math.floor(cost.length * q))] * 10) / 10
    return { frames: cost.length, median: at(0.5), p95: at(0.95), worst: at(1), over: cost.filter((c) => c > 16.7).length }
  })
  console.log(`      nuke, CPU 4×: ${run.frames} frames, script median ${run.median} ms, p95 ${run.p95} ms, worst ${run.worst} ms, ${run.over} over 16.7 ms`)
  check('the nuke leaves room for 60 fps (p95 script time ≤ 8 ms)', run.frames > 60 && run.p95 <= 8, JSON.stringify(run))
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
