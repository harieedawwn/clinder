// P37: seeded Xếp khối runs on a real set through the on-screen controls, in three mines with different lối chơi and
// cổ vật: place, clear, burst, offers, bombs, chain, Xưởng, resume, rescue, lose, phá đảo.
// Run: npm run build && node tests/e2e/runs.mjs   (SHOTS=<dir> also writes screenshots)
import { chromium, serve, seed, watch, overflow, check, failures, mcqSource } from './lib.mjs'

const { srv, url } = await serve()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const ID = 'e2e-runs'
const errors = []

async function open(viewport = { width: 360, height: 780 }, scheme = 'light') {
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block', colorScheme: scheme })
  const page = await ctx.newPage()
  watch(page, errors)
  await seed(page, url, ID, mcqSource(12))
  await enter(page)
  return page
}

/** (Re)loads the run of the set; GL draws are stubbed so the stepped clock keeps up on software GL. */
async function enter(page) {
  await page.goto(`${url}#/blocks/${ID}`)
  await page.reload()
  await page.waitForFunction(() => window.__dig, null, { timeout: 30000 })
  await page.evaluate(() => {
    const s = window.__dig.game.stage
    const gl = s.renderer.getContext()
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) gl[k] = () => {}
    s.quality = 0
  })
}

const shot = async (page, name) => {
  if (!process.env.SHOTS) return
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
}
/** Lets the show finish on the stepped clock. */
const settle = async (page) => {
  await page.evaluate(() => {
    const { game } = window.__dig
    for (let t = 0; t < 80 && game.busy; t++) game.stage.advance(250)
    game.stage.advance(1500)
  })
  await page.waitForTimeout(60)
}
const state = (page) => page.evaluate(() => {
  const r = window.__dig.run()
  return { placed: r.stats.placed, lines: r.stats.lines, bombs: r.stats.bombs, chain: r.stats.bestChain, inv: [...r.inv], slots: r.slots, armed: r.armed.length, coins: r.coins, status: r.status, ask: r.ask && { ...r.ask }, offer: r.offer && { ...r.offer }, rescues: r.rescues, won: r.won, rerolls: r.rerolls, boost: r.boost, levels: { ...r.levels }, biome: r.biome, style: r.style, relics: [...r.relics], contracts: r.contracts.length }
})
const spot = (page, i) => page.evaluate((i) => {
  const r = document.querySelector('.dig canvas').getBoundingClientRect()
  const p = window.__dig.game.stage.rig.screen((i % 40) - 19.5, 0, Math.floor(i / 40) - 19.5)
  return { x: r.left + p.x, y: r.top + p.y }
}, i)
const trayAt = (page, k) => page.evaluate((k) => {
  const r = document.querySelector('.dig canvas').getBoundingClientRect()
  const c = window.__dig.game.tray.centre(k)
  return { x: r.left + c.x, y: r.top + c.y }
}, k)
/** A mouse drag; the lifted offset does not apply to a mouse. */
const drag = async (page, from, to) => {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 3 })
  await page.mouse.move(to.x, to.y, { steps: 3 })
  await page.waitForTimeout(80)
  await page.mouse.up()
  await settle(page)
}
/** Answers the question on screen through the card. */
async function reply(page, right) {
  const opts = page.locator('.ask [role=radio]')
  await opts.first().waitFor()
  const good = await opts.evaluateAll((o) => o.findIndex((b) => b.textContent.includes('Đúng')))
  const before = await page.evaluate(() => window.__dig.run().stats.questions)
  await opts.nth(right ? good : (good + 1) % 4).click()
  await page.waitForTimeout(350)
  const next = page.locator('.ask').getByRole('button', { name: 'Tiếp tục' })
  if (await next.count()) await next.click()
  await page.waitForFunction((n) => window.__dig.run().stats.questions > n, before, { timeout: 8000 })
  await settle(page)
}
const fits = async (page, label) => {
  const o = await overflow(page)
  const inner = await page.evaluate(() => [...document.querySelectorAll('.start, .veil, dialog[open], .crater')].filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.className))
  check(`no sideways scroll: ${label}`, o.sw <= o.cw && inner.length === 0, `${JSON.stringify(o)} ${inner}`)
}

/** A pit cell with pit on both sides, two rows into the pit. */
const middle = (page) => page.evaluate(() => {
  const { kind } = window.__dig.run().world
  return kind.findIndex((k, i) => k === 0 && kind[i - 40] === 0 && kind[i + 40] === 0 && kind[i + 1] === 0 && kind[i - 1] === 0)
})

/** A wide open pit, the middle of the world, so that pieces and bombs have room. */
const widen = (page) => page.evaluate(() => window.__dig.tweak(window.__dig.widen))

async function mine(biome, style, relics, seedNo, scheme) {
  const tag = `${biome}/${style}`
  const page = await open(undefined, scheme)
  await page.evaluate(({ biome, style, seedNo }) => window.__dig.start({ biome, style, contract: true }, seedNo), { biome, style, seedNo })
  await page.locator('.pick').waitFor()
  await fits(page, `${tag} việc phụ`)
  // killed on the việc phụ screen: it comes back
  await enter(page)
  await page.locator('.pick').waitFor()
  check(`${tag}: việc phụ survives a reload`, (await state(page)).contracts === 3)
  await page.locator('.pick li button').first().click()
  await page.evaluate((relics) => window.__dig.tweak((r) => r.relics.push(...relics)), relics)
  await widen(page)
  await settle(page)
  check(`${tag}: run starts with its mine, lối chơi and cổ vật`, await state(page).then((s) => s.biome === biome && s.style === style && s.relics.length === relics.length))
  await shot(page, `${biome}-start`)

  // place one tile, then finish a whole row with another
  const plan = await page.evaluate(() => {
    const d = window.__dig
    d.tweak((r) => {
      r.world.ink.fill(0)
      r.tray = [{ id: 'I1-0', ink: 2 }, { id: 'I1-0', ink: 3 }, { id: 'O4-0', ink: 4 }]
    })
    const w = d.run().world
    const first = w.kind.findIndex((k, i) => k === 0 && w.kind[i + 1] === 0)
    let end = first
    while (w.kind[end + 1] === 0) end++
    d.tweak((r) => { for (let i = first + 1; i <= end; i++) r.world.ink[i] = 1 })
    return { first, free: w.kind.lastIndexOf(0) }
  })
  await settle(page)
  await drag(page, await trayAt(page, 1), await spot(page, plan.free))
  check(`${tag}: a piece lands`, (await state(page)).placed === 1)
  await drag(page, await trayAt(page, 0), await spot(page, plan.first))
  check(`${tag}: a full line clears`, await state(page).then((s) => s.placed === 2 && s.lines >= 1))

  // burst: answered through the cards, with a reload in the middle of a question
  await page.evaluate(() => window.__dig.tweak((r) => { r.charges = 3; r.inv = []; r.armed = [] }))
  await page.locator('.bar.ready').click()
  await page.locator('.ask').waitFor()
  await fits(page, `${tag} question`)
  await shot(page, `${biome}-ask`)
  await reply(page, true)
  const mid = await state(page)
  await enter(page)
  await page.locator('.ask').waitFor()
  check(`${tag}: a reload resumes mid-burst`, await state(page).then((s) => s.ask && s.ask.item === mid.ask.item && s.ask.left === mid.ask.left && s.ask.right === 1))
  for (let k = 0; k < 6 && (await state(page)).ask; k++) await reply(page, true)
  await page.locator('.offer').waitFor()
  await fits(page, `${tag} offer`)
  await shot(page, `${biome}-offer`)

  // offers: reroll, resume, take them all
  await page.evaluate(() => window.__dig.tweak((r) => { r.rerolls = 1 }))
  const first = (await state(page)).offer.choices.join()
  await page.getByRole('button', { name: /Đổi 3 quả khác/ }).click()
  check(`${tag}: reroll changes the offer`, await state(page).then((s) => s.rerolls === 0 && s.offer.choices.join() !== first))
  const shown = (await state(page)).offer.choices.join()
  await enter(page)
  await page.locator('.offer').waitFor()
  check(`${tag}: a reload resumes the offer`, (await state(page)).offer.choices.join() === shown)
  for (let k = 0; k < 10 && (await state(page)).offer; k++) {
    await page.locator('.offer .cards .card').first().click()
    if (await page.locator('.offer .hand').count()) await page.locator('.offer .hand .card').first().click()
    await settle(page)
  }
  check(`${tag}: picks are in hand`, await state(page).then((s) => !s.offer && s.inv.length >= 1))

  // two bombs side by side, one blast sets off the other
  await page.evaluate(() => window.__dig.tweak((r) => { r.inv = ['tron', 'tron']; r.world.ink.fill(0) }))
  const at = await middle(page)
  for (const k of [0, 1]) await drag(page, await page.locator('.slot:not(.empty)').first().boundingBox().then((b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })), await spot(page, at + k))
  check(`${tag}: two bombs armed`, (await state(page)).armed === 2)
  await enter(page)
  await widen(page)
  check(`${tag}: armed bombs survive a reload`, (await state(page)).armed === 2)
  await page.locator('.boom').click()
  await settle(page)
  check(`${tag}: chain goes off`, await state(page).then((s) => s.armed === 0 && s.bombs >= 2 && s.chain >= 2), JSON.stringify(await state(page).then((s) => [s.armed, s.bombs, s.chain])))
  check(`${tag}: picture matches the engine`, await page.evaluate(() => {
    const { game, run } = window.__dig
    const w = run().world
    return w.kind.every((k, i) => k === game.stage.terrain.kind[i] && w.ink[i] === game.stage.board.ink[i])
  }))
  // clear whatever the blast dug up
  for (let k = 0; k < 10 && (await state(page)).offer; k++) await page.locator('.offer').getByRole('button', { name: /xu thay bom/ }).click()

  // Xưởng through its buttons
  await page.evaluate(() => window.__dig.tweak((r) => { r.coins = 900; r.inv = ['tron']; r.shelf = 'kinhlup'; r.relics = r.relics.filter((x) => x !== 'kinhlup') }))
  await page.getByRole('button', { name: 'Xưởng' }).click()
  const shop = page.getByRole('dialog', { name: 'Xưởng' })
  await shop.locator('li').filter({ hasText: 'Thêm một ô bom' }).getByRole('button').click()
  await shop.locator('li').filter({ hasText: 'Lượt đổi bom' }).getByRole('button').click()
  await shop.locator('li').filter({ hasText: 'Sạc khỏe' }).getByRole('button').click()
  await shop.locator('li').filter({ hasText: 'Kính lúp' }).getByRole('button').click()
  await shop.locator('li').filter({ hasText: 'Bom tròn' }).getByRole('button').click()
  await fits(page, `${tag} Xưởng`)
  await shot(page, `${biome}-shop`)
  const bought = await state(page)
  check(`${tag}: Xưởng sells slot, reroll, charge, cổ vật, level`, bought.slots >= 4 && bought.rerolls === 1 && bought.boost === 1 && bought.relics.includes('kinhlup') && bought.levels.tron === 2 && bought.coins < 900, JSON.stringify(bought))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  await enter(page)
  check(`${tag}: purchases survive a reload`, await state(page).then((s) => s.boost === 1 && s.levels.tron === 2 && s.coins === bought.coins))
  return page
}

/** No room, no bomb, no charge: the rescue. */
async function stick(page) {
  await widen(page)
  const free = await page.evaluate(() => {
    const d = window.__dig
    d.tweak((r) => {
      r.inv = []
      r.armed = []
      r.charges = 0
      r.energy = 0
      r.contracts = []
      r.contract = null
      r.relics = r.relics.filter((x) => x !== 'xenggay')
      r.world.lava = []
      r.world.ink.forEach((_, i) => { if (r.world.kind[i] === 0) r.world.ink[i] = ((i % 40) + Math.floor(i / 40)) % 2 ? 1 : 0 })
      r.tray = [{ id: 'I1-0', ink: 2 }, { id: 'O4-0', ink: 3 }, { id: 'O4-0', ink: 4 }]
    })
    const w = d.run().world
    // a free cell in the middle of the pit
    return w.ink.findIndex((v, i) => v === 0 && w.kind[i] === 0 && w.kind[i - 40] === 0 && w.kind[i + 40] === 0 && w.kind[i - 1] === 0 && w.kind[i + 1] === 0)
  })
  await settle(page)
  await drag(page, await trayAt(page, 0), await spot(page, free))
}

// ---- runs ----

{
  // Sa mạc, Thợ mỏ: rescued, then plays on
  const page = await mine('samac', 'thomo', ['ngoikep', 'namcham'], 41, 'light')
  await stick(page)
  await page.locator('.ask').waitFor({ timeout: 8000 }).catch(() => {})
  check('rescue: offered when stuck', (await state(page)).ask?.mode === 'rescue', JSON.stringify(await state(page)))
  await fits(page, 'rescue')
  await shot(page, 'rescue')
  await reply(page, false)
  await enter(page)
  check('rescue: survives a reload', await state(page).then((s) => s.ask?.mode === 'rescue' && s.ask.left === 2))
  await reply(page, true)
  check('rescue: a right answer gives a bomb', (await state(page)).inv.length === 1)
  await widen(page)
  const at = await middle(page)
  await drag(page, await page.locator('.slot:not(.empty)').first().boundingBox().then((b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })), await spot(page, at))
  await page.locator('.boom').click()
  await settle(page)
  check('rescue: the run goes on', await state(page).then((s) => s.status === 'playing' && !s.ask))
  await page.context().close()
}

{
  // Núi lửa, Kẻ liều: one rescue, lost
  const page = await mine('lua', 'keliu', ['loilanh', 'dongho'], 77, 'dark')
  await stick(page)
  await page.locator('.ask').waitFor({ timeout: 8000 }).catch(() => {})
  check('lose: the only rescue', await state(page).then((s) => s.ask?.mode === 'rescue' && s.rescues === 0), JSON.stringify(await state(page)))
  for (let k = 0; k < 3; k++) await reply(page, false)
  await page.getByRole('dialog', { name: 'Hết nước đi' }).waitFor({ timeout: 8000 }).catch(() => {})
  check('lose: three wrong answers end the run', (await state(page)).status === 'over')
  await fits(page, 'run over')
  await shot(page, 'over')
  await enter(page)
  check('lose: a finished run is not resumed', await state(page).then((s) => s.status === 'playing'))
  await page.locator('.start').waitFor()
  await fits(page, 'start screen')
  await shot(page, 'start')
  await page.locator('.start .card').first().click()
  await page.locator('.start .card').first().click()
  await page.locator('.pick').waitFor()
  check('lose: the next run starts', await state(page).then((s) => s.status === 'playing' && s.style !== null))
  await page.context().close()
}

{
  // Rừng nấm, Học giả: phá đảo through the cards, then Làm bài
  const page = await mine('nam', 'hocgia', ['huvang', 'sotay', 'mubaoho'], 5, 'light')
  await page.evaluate(() => window.__dig.tweak((r) => {
    r.charges = 1
    r.streak = 2
    for (const id of r.learn.ids) r.learn.mem[id] = { box: 3, due: 0, wrong: 0, seen: 3, since: 0, mastered: true }
  }))
  await page.locator('.bar.ready').click()
  await page.locator('.ask').waitFor()
  await reply(page, true)
  for (let k = 0; k < 10 && (await state(page)).ask; k++) await reply(page, true)
  for (let k = 0; k < 10 && (await state(page)).offer; k++) await page.locator('.offer').getByRole('button', { name: /xu thay bom/ }).click()
  await settle(page)
  await page.locator('.crater').waitFor({ timeout: 10000 }).catch(() => {})
  check('phá đảo: the panel comes up', (await state(page)).won && (await page.locator('.crater').count()) === 1)
  await fits(page, 'phá đảo')
  await shot(page, 'phadao')
  await page.locator('.crater').getByRole('button', { name: 'Làm bài' }).click()
  await page.locator('.deck .slot').last().waitFor({ timeout: 10000 }).catch(() => {})
  check('phá đảo: Làm bài opens the test of this set', page.url().includes(`#/play/${ID}`) && (await page.getByRole('button', { name: /Câu tiếp|Nộp bài|Kiểm tra/ }).count()) > 0 && (await page.getByRole('button', { name: 'Kiểm tra' }).count()) === 0, page.url())
  await page.context().close()
}

check(`no console errors`, errors.length === 0, errors.slice(0, 5).join(' | '))
await browser.close()
srv.close()
process.exit(failures() ? 1 : 0)
