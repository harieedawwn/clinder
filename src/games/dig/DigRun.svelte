<script lang="ts">
  // Xếp khối on screen: the 3D pit and everything around it. Route #/blocks/<setId>; #/lab/dig is the same game on the
  // sample questions, with shortcuts in its menu and nothing saved.
  import { onMount } from 'svelte'
  import type { BombId } from '../../core/dig/bombs'
  import { levelOf } from '../../core/dig/blast'
  import { MIN_ITEMS } from '../../core/dig/config'
  import type { Order } from '../../core/dig/learn'
  import { answer, startBurst } from '../../core/dig/quiz'
  import { emptyRecords, isNew, startRecord, updateRecords } from '../../core/dig/records'
  import { newRun, type Setup } from '../../core/dig/run'
  import { daily, rollChoices, type Choices, type Daily } from '../../core/dig/setup'
  import { buy, type Ware } from '../../core/dig/shop'
  import type { DigEvent, RunState } from '../../core/dig/types'
  import type { Item } from '../../core/types'
  import { decodeBlasts, loadBlasts } from '../../lib/sfx/blasts'
  import { loadProgress } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import { startOptions } from '../../state/session.svelte'
  import { motionReduced } from '../../state/settings.svelte'
  import Button from '../../ui/Button.svelte'
  import type { Revealed } from '../shared/QuestionCard.svelte'
  import { recordAnswer } from '../shared/record'
  import BombInfo from './BombInfo.svelte'
  import Chips from './Chips.svelte'
  import { Game } from './game'
  import { LOOKS } from './gl/palette'
  import { frames } from './gl/stage'
  import Hud from './Hud.svelte'
  import Overlays from './Overlays.svelte'
  import { loadItems } from './items'
  import { DOCK, place } from './layout'
  import { charge, give, labRun, maxLevels, refill, widen } from './lab'
  import Notice, { type Note } from './Notice.svelte'
  import { digKey } from './keys'
  import Perf from './Perf.svelte'
  import { pictures } from './pictures'
  import Sheets from './Sheets.svelte'
  import Start from './Start.svelte'
  import { clearRun, loadOrder, loadRecords, loadRun, saveOrder, saveRecords, saveRun } from './store'
  import { emptySnap, endStats, noteOf, snapshot, today } from './view'

  let { id = '' }: { id?: string } = $props()

  let canvas: HTMLCanvasElement
  let field: HTMLDivElement
  let head = $state<HTMLDivElement>()
  let foot = $state<HTMLDivElement>()
  let purse = $state<HTMLSpanElement>()
  let endBox = $state<HTMLDivElement>()
  let game: Game | null = null
  let run = $state.raw() as RunState
  let items = new Map<string, Item>()
  let records = $state.raw(emptyRecords())
  let clock = 0

  let ready = $state(false)
  let failed = $state('')
  let busy = $state(false)
  let carrying = $state(-1)
  let coins = $state(0)
  let bump = $state(0)
  let version = $state(0)
  let snap = $state.raw(emptySnap())
  /** The start screen, when it is up. */
  let opening = $state.raw<{ choices: Choices; today: Daily } | null>(null)
  let notes = $state.raw<Note[]>([])
  let peek = $state(-1)
  /** Độ sâu opened by the win just made. */
  let opened = $state(0)
  let ask = $state.raw<{ item: Item; seed: number; left: number; rescue: boolean } | null>(null)
  let orbit = $state(false)
  let winning = $state(false)
  let order = $state<Order>('smart')
  let shop = $state(false)
  let book = $state(false)
  let prefs = $state(false)
  let picker = $state(false)
  let quit = $state(false)
  let fps = $state(false)
  let measuring = $state(false)
  let perf: Perf
  let inspect = $state(-1)
  const art = pictures(() => game!.stage)

  const won = $derived(winning && !busy && !ask && !snap.offer && !snap.over)
  const paused = $derived(shop || book || prefs || picker || quit || measuring || opening !== null)

  /** Everything the controls show, read from the engine once the picture has caught up. */
  function sync() {
    snap = snapshot(run)
    coins = run.coins
    version++
  }

  const askOf = (itemId: string, left: number, rescue: boolean) => ({ item: items.get(itemId)!, seed: (Math.random() * 2 ** 32) >>> 0, left, rescue })

  function onEvent(e: DigEvent) {
    if (e.e === 'charged') snap = { ...snap, charges: e.charges, part: 0 }
    else if (e.e === 'answered') ask = null
    else if (e.e === 'asked') ask = askOf(e.item, e.left, e.mode === 'rescue')
    else if (e.e === 'armed') snap = { ...snap, inv: [...run.inv], armed: run.armed.length }
    const note = noteOf(e, art)
    if (note) notes = [...notes, note]
  }

  /** Right after every move: keep the book, the set's progress and the save up to date. */
  function acted(events: DigEvent[]) {
    const now = performance.now()
    run.playMs += Math.min(60_000, Math.round(now - clock))
    clock = now
    inspect = -1
    for (const e of events) {
      if (e.e === 'answered' && id) recordAnswer(e.item, e.score)
      else if (e.e === 'phaDao') winning = true
    }
    const depth = records.unlocked
    records = updateRecords(records, run, events)
    if (records.unlocked > depth) opened = records.unlocked
    if (!id) return
    saveRecords(records)
    saveRun(id, run)
  }

  function act(events: DigEvent[] | null) {
    if (events) game?.play(events)
  }

  function openQuestions() {
    if (!busy && !paused) act(startBurst(run))
  }

  function resolved(r: Revealed) {
    ask = null
    act(answer(run, r.score, r.hinted))
  }

  function purchase(what: Ware, type?: BombId) {
    const events = buy(run, what, type)
    act(events)
    if (events && what === 'level') game?.refreshArmed()
  }

  const level = (type: BombId) => levelOf(run, type)
  const bombArt = (type: BombId) => (ready ? art.bomb(type, level(type)) : '')

  /** In hand first, then every type met before. */
  const upgradable = $derived(ready ? [...new Set([...snap.inv, ...(Object.keys(records.bombs) as BombId[])])] : [])

  function show(state: RunState) {
    run = state
    run.learn.order = order
    clock = performance.now()
    ask = run.ask ? askOf(run.ask.item, run.ask.left, run.ask.mode === 'rescue') : null
    winning = false
    inspect = -1
    notes = []
    opened = 0
    look(false)
    game?.setRun(run)
    sync()
  }

  const seed = () => (Math.random() * 2 ** 31) | 0

  function openStart() {
    look(false)
    opening = { choices: rollChoices(seed()), today: daily(today()) }
  }

  const newOne = (setup: Setup = {}, from = seed()) => (id ? newRun([...items.keys()], from, order, setup)! : labRun([...items.keys()], from, setup))

  /** A run really starts: it goes in the book and is saved. */
  function record(next: RunState) {
    records = startRecord(records, next)
    if (!id) return
    saveRecords(records)
    saveRun(id, next)
  }

  function begin(setup: Setup = {}, from?: number) {
    opening = null
    const next = newOne(setup, from)
    show(next)
    record(next)
  }

  /** Ván mới: a first-time player goes straight in, others choose. */
  function fresh() {
    if (id) clearRun(id)
    if (id && !isNew(records)) openStart()
    else begin()
  }

  function chosen() {
    game?.refreshFinds()
    sync()
    if (id) saveRun(id, run)
  }

  /** Lab shortcut: change the engine state, then show it. */
  function tweak(f: (r: RunState) => void) {
    if (busy) return
    f(run)
    game?.setRun(run)
    sync()
  }

  function look(on: boolean) {
    orbit = on
    game?.orbit(on)
    layout()
  }

  $effect(() => {
    if (won && !orbit) look(true)
  })
  $effect(() => {
    // the crater view makes room for the panel once it has been measured
    if (endBox) layout()
  })
  $effect(() => {
    const stop = paused
    if (game) game.locked = stop || orbit
  })
  $effect(() => {
    const next = order
    if (ready) {
      run.learn.order = next
      if (id) saveOrder(next)
    }
  })

  const menu = $derived([
    { label: 'Thứ tự câu hỏi', run: () => (prefs = true) },
    { label: 'Ngắm hố', run: () => look(true) },
    { label: 'Bỏ lượt', danger: true, run: () => (quit = true) },
    { label: fps ? 'Ẩn FPS' : 'Hiện FPS', run: () => (fps = !fps) },
    { label: 'Đo máy', run: () => { look(false); void perf.measure() } },
    ...(id ? [{ label: 'Thư viện', run: () => go('/') }] : [
      { label: 'Đổi mỏ và lối chơi', run: openStart },
      { label: 'Thử mọi quả bom', run: () => (picker = true) },
      { label: 'Lấy lại 4 quả bom', run: () => tweak(refill) },
      { label: 'Nạp đầy năng lượng', run: () => tweak(charge) },
      { label: 'Mở rộng hố', run: () => tweak(widen) },
      { label: 'Đổi bom cấp 1 / cấp 3', run: () => tweak(maxLevels) },
    ]),
  ])

  function layout() {
    if (game && field && head && foot && purse) place(game, { field, head, foot, purse }, orbit ? (endBox?.offsetHeight ?? 70) : null)
  }

  function retheme() {
    if (!game) return
    game.stage.retheme(getComputedStyle(document.documentElement).colorScheme.includes('dark'))
    game.stage.reduced = game.stage.rig.reduced = motionReduced()
  }

  function keys(e: KeyboardEvent) {
    if (ready && !ask && !paused && !snap.offer) digKey(e, game, carrying, { ask: openQuestions, shop: () => (shop = true), book: () => (book = true) })
  }

  function test() {
    Object.assign(startOptions, { fresh: true, only: null, study: false, mode: 'test', pick: null, shuffle: true, mixOptions: true })
    go(`/play/${id}`)
  }

  const stats = $derived.by(() => {
    void version
    return ready ? endStats(run) : []
  })

  onMount(() => {
    let gone = false
    let stopArt = () => {}
    void loadBlasts()
    const ro = new ResizeObserver(() => layout())
    const mo = new MutationObserver(retheme)
    const start = async () => {
      const map = await loadItems(id)
      if (gone) return
      if (!map || map.size < MIN_ITEMS) {
        failed = map ? `Xếp khối cần ít nhất ${MIN_ITEMS} câu trắc nghiệm, đúng sai, trả lời ngắn, điền chỗ trống hoặc sắp xếp.` : 'Không tìm thấy bộ câu hỏi này trong thư viện.'
        return
      }
      items = map
      let saved: RunState | null = null
      if (id) {
        await loadProgress(id)
        ;[records, order] = await Promise.all([loadRecords(), loadOrder()])
        saved = await loadRun(id, [...items.keys()])
        if (gone) return
      }
      const first = saved ?? newOne()
      try {
        game = new Game(canvas, first, {
          acted,
          event: onEvent,
          coin: (v) => { coins += v; bump++ },
          settled: () => sync(),
          busy: (on) => (busy = on),
          carrying: (k) => (carrying = k),
          tapped: (k) => (inspect = inspect === k ? -1 : k),
          preview: (n) => (peek = n),
        })
      } catch {
        failed = 'Trình duyệt này không vẽ được 3D (WebGL).'
        return
      }
      retheme()
      ready = true
      show(first)
      game.stage.rehearse()
      stopArt = art.prepare()
      if (id && !saved) {
        if (isNew(records)) record(first)
        else openStart()
      }
      if (head && foot) for (const el of [field, head, foot]) ro.observe(el)
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] })
      ;(window as unknown as { __dig: unknown }).__dig = {
        game, frames, run: () => run, sync, act, look, tweak, widen, records: () => records, start: begin, menu: openStart,
        // for the end-to-end script: the soak bot plays the real engine
        bot: () => import('../../core/dig/bot'),
      }
    }
    void start().catch(() => (failed = 'Không tải được bộ câu hỏi. Hãy kiểm tra mạng rồi mở lại.'))
    const hide = () => { if (id && ready && !opening && document.visibilityState === 'hidden') saveRun(id, run) }
    document.addEventListener('visibilitychange', hide)
    return () => {
      gone = true
      stopArt()
      document.removeEventListener('visibilitychange', hide)
      ro.disconnect()
      mo.disconnect()
      game?.destroy()
    }
  })
</script>

<svelte:window onpointerup={() => void decodeBlasts()} onkeydown={keys} />

<div class="dig" bind:this={field} class:ready style:--night={LOOKS[snap.biome].night} style:--dock="{DOCK}px">
  <canvas bind:this={canvas} aria-label="Hố đào"></canvas>

  <Hud
    bind:head bind:foot bind:purse gone={orbit} {ready} {busy} {coins} {bump} charges={snap.charges} part={snap.part} canAsk={snap.canAsk}
    inv={snap.inv} slots={snap.slots} {carrying} armed={snap.armed} {menu} art={bombArt} {level}
    onask={openQuestions} ondrag={(k, e) => game?.carry(k, e)} onboom={() => game?.explode()} onshop={() => (shop = true)} onbook={() => (book = true)}
  >
    {#snippet chips()}
      {#if ready}<Chips biome={snap.biome} style={snap.style} depth={snap.depth} relics={snap.relics} contract={snap.contract} {art} />{/if}
      {#if peek >= 0 && carrying >= 0}<span class="peek">+{peek} xu</span>{/if}
    {/snippet}
  </Hud>

  {#if !orbit}<Notice {notes} ondone={() => (notes = notes.slice(1))} />{/if}

  {#if inspect >= 0 && snap.inv[inspect] && !orbit}
    <div class="tip"><BombInfo id={snap.inv[inspect]} lv={level(snap.inv[inspect])} last={run!.lastBomb} /><Button variant="quiet" onclick={() => (inspect = -1)}>Đóng</Button></div><!-- slop-ok: button variant -->
  {/if}

  {#if orbit && !won}<div class="done"><Button variant="primary" onclick={() => look(false)}>Chơi tiếp</Button><!-- slop-ok: game verb --></div>{/if}
  <p class="turn">Xoay dọc máy để chơi</p>
  {#if failed}<div class="note" role="alert"><p>{failed}</p><Button onclick={() => go('/')}>Thư viện</Button></div>{/if}

  <Overlays
    bind:endBox {ask} {busy} {won} bind:quit {snap} {run} {stats} {level} art={bombArt} lab={!id} {opened}
    onresolve={resolved} {act} oncontract={chosen} onfresh={fresh} onstay={() => { winning = false; look(false) }} ontest={test}
  />

  <Perf bind:this={perf} game={() => game} ids={() => [...items.keys()]} {fps} bind:measuring />
  {#if opening}<Start choices={opening.choices} today={opening.today} {records} {art} onstart={begin} />{/if}
</div>

<Sheets
  {ready} bind:shop bind:book bind:prefs bind:picker bind:order lab={!id} {run} {version} {upgradable} {records} art={bombArt} pics={art}
  onbuy={purchase} ongive={(type) => { picker = false; tweak((r) => give(r, type)) }}
/>

<style>
  .dig {
    position: relative; height: calc(100dvh - 56px - var(--safe-t)); width: min(100%, 560px); margin: 0 auto; border-radius: 22px 22px 0 0; background: var(--night); min-width: 0; overflow: hidden; overscroll-behavior: none;
    user-select: none; -webkit-user-select: none;
  }
  @media (min-width: 900px) { .dig { width: 100%; border-radius: 0; } }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; opacity: 0; transition: opacity 260ms; -webkit-touch-callout: none; }
  .ready canvas { opacity: 1; }
  @keyframes show { from { opacity: 0; } }
  .tip {
    position: absolute; left: 10px; right: 10px; bottom: calc(clamp(92px, 16%, 124px) + 72px); display: grid; grid-template-columns: minmax(0, 1fr); justify-items: end; gap: 4px; max-width: 420px; margin: 0 auto;
    padding: 12px; border-radius: var(--r-card); background: var(--raised); color: var(--ink); border: 1px solid var(--line); box-shadow: var(--float);
  }
  .tip > :global(.info) { justify-self: stretch; }
  @media (min-width: 900px) { .tip { left: auto; right: calc(var(--dock) + 16px); bottom: 16px; width: 360px; } }
  .peek { justify-self: center; padding: 4px 12px; border-radius: 99px; background: var(--raised); color: var(--accent); font-weight: 600; font-variant-numeric: tabular-nums; }
  .done { position: absolute; left: 0; right: 0; bottom: calc(16px + var(--safe-b)); display: grid; place-items: center; }
  .note { position: absolute; inset: 30% 16px auto; display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 14px; text-align: center; color: #f4ecff; }
  /* Portrait only (docs/DESIGN.md "Screen"): a phone on its side is asked to turn back. */
  .turn { display: none; position: absolute; inset: 0; place-items: center; background: var(--night); color: #f4ecff; font-size: var(--fs-lg); font-weight: 600; }
  @media (max-height: 460px) and (orientation: landscape) { .turn { display: grid; } }
</style>
