<script lang="ts">
  // Xếp khối v3 on screen: the 3D pit, and around it the few controls that are plain HTML. For now it runs as the
  // #/lab/dig playground; docs/phases/P35 connects sets, saving, Xưởng and the end screens.
  import { onMount } from 'svelte'
  import type { BombId } from '../../core/dig/bombs'
  import { levelOf } from '../../core/dig/blast'
  import { chargeCap, MAX_CHARGES } from '../../core/dig/config'
  import { answer, canBurst, startBurst } from '../../core/dig/quiz'
  import { choose, skipOffer } from '../../core/dig/shop'
  import { area } from '../../core/dig/terrain'
  import type { DigEvent, RunState } from '../../core/dig/types'
  import type { Item } from '../../core/types'
  import { decodeBlasts, loadBlasts } from '../../lib/sfx/blasts'
  import { cue } from '../../lib/sfx/dig'
  import { motionReduced } from '../../state/settings.svelte'
  import Button from '../../ui/Button.svelte'
  import Menu from '../../ui/Menu.svelte'
  import QuestionCard, { type Revealed } from '../shared/QuestionCard.svelte'
  import BombSlots from './BombSlots.svelte'
  import EnergyBar from './EnergyBar.svelte'
  import { Game } from './game'
  import { frames } from './gl/stage'
  import { charge, labRun, maxLevels, refill, sampleItems, widen } from './lab'
  import OfferPick from './OfferPick.svelte'

  let canvas: HTMLCanvasElement
  let field: HTMLDivElement
  let head: HTMLDivElement
  let foot: HTMLDivElement
  let purse: HTMLSpanElement
  let game: Game | null = null
  let run = $state.raw() as RunState
  let items = new Map<string, Item>()

  let ready = $state(false)
  let failed = $state('')
  let busy = $state(false)
  let carrying = $state(-1)
  let orbit = $state(false)
  let coins = $state(0)
  let bump = $state(0)
  let snap = $state.raw(empty())
  let ask = $state.raw<{ item: Item; seed: number; left: number; rescue: boolean } | null>(null)
  let pictures = new Map<string, string>()

  function empty() {
    return { charges: 0, part: 0, inv: [] as BombId[], slots: 4, armed: 0, offer: null as RunState['offer'], canAsk: false, over: false, wide: 0 }
  }

  /** Everything the controls show, read from the engine once the picture has caught up. */
  function sync() {
    snap = {
      charges: run.charges, part: run.charges >= MAX_CHARGES ? 0 : Math.min(1, run.energy / chargeCap(area(run.world))),
      inv: [...run.inv], slots: run.slots, armed: run.armed.length, offer: run.offer, canAsk: canBurst(run), over: run.status === 'over', wide: area(run.world),
    }
  }

  function onEvent(e: DigEvent) {
    if (e.e === 'charged') snap = { ...snap, charges: e.charges, part: 0 }
    else if (e.e === 'asked') ask = { item: items.get(e.item)!, seed: (Math.random() * 2 ** 32) >>> 0, left: e.left, rescue: e.mode === 'rescue' }
    else if (e.e === 'armed') snap = { ...snap, inv: [...run.inv], armed: run.armed.length }
  }

  function act(events: DigEvent[] | null) {
    if (events) game?.play(events)
  }

  function openQuestions() {
    if (!busy) act(startBurst(run))
  }

  function resolved(r: Revealed) {
    ask = null
    act(answer(run, r.score, r.hinted))
  }

  function pick(i: number, replace?: number) {
    act(choose(run, i, replace))
  }

  function art(id: BombId): string {
    const lv = levelOf(run, id)
    const key = id + lv
    let src = pictures.get(key)
    if (!src && game) pictures.set(key, (src = game.stage.portrait(id, lv)))
    return src ?? ''
  }

  function fresh() {
    run = labRun([...items.keys()])
    coins = 0
    ask = null
    orbit = false
    game?.orbit(false)
    game?.setRun(run)
    sync()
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

  const menu = [
    { label: 'Lấy lại 4 quả bom', run: () => tweak(refill) },
    { label: 'Nạp đầy năng lượng', run: () => tweak(charge) },
    { label: 'Mở rộng hố', run: () => tweak(widen) },
    { label: 'Đổi bom cấp 1 / cấp 3', run: () => tweak(maxLevels) },
    { label: 'Ngắm hố', run: () => look(true) },
    { label: 'Ván mới', run: fresh },
  ]

  function layout() {
    if (!game || !field) return
    const f = field.getBoundingClientRect()
    const side = f.height < 460 && f.width > f.height
    const h = head.getBoundingClientRect()
    const b = foot.getBoundingClientRect()
    const trayH = Math.max(92, Math.min(124, f.height * 0.16))
    const w = Math.min(f.width, 460)
    game.layout(
      orbit ? { x: 0, y: 0, w: 0, h: 0 } : side ? { x: f.width - 104, y: -1, w: 105, h: f.height + 2 } : { x: 0, y: b.top - f.top, w: f.width, h: f.bottom - b.top + 1 },
      side
        ? { w: f.width, h: f.height, top: 4, bottom: 4, left: h.right - f.left, right: 108 }
        : { w: f.width, h: f.height, top: h.bottom - f.top, bottom: orbit ? 70 : f.bottom - b.top, left: 0, right: 0 },
      side ? { x: f.width - 104, y: 0, w: 104, h: f.height, column: true } : { x: (f.width - w) / 2, y: f.height - trayH, w, h: trayH, column: false },
    )
    const p = purse.getBoundingClientRect()
    game.stage.purse = { x: p.left - f.left + 10, y: p.top - f.top + p.height / 2 }
  }

  function retheme() {
    if (!game) return
    const st = getComputedStyle(document.documentElement)
    game.stage.retheme(st.colorScheme.includes('dark'), st.getPropertyValue('--bg').trim())
    game.stage.reduced = game.stage.rig.reduced = motionReduced()
  }

  onMount(() => {
    let gone = false
    void loadBlasts()
    const ro = new ResizeObserver(() => layout())
    const mo = new MutationObserver(retheme)
    void sampleItems().then((map) => {
      if (gone) return
      items = map
      run = labRun([...items.keys()])
      try {
        game = new Game(canvas, run, {
          event: onEvent,
          coin: (v) => { coins += v; bump++ },
          settled: () => sync(),
          busy: (on) => (busy = on),
          carrying: (k) => (carrying = k),
        })
      } catch {
        failed = 'Trình duyệt này không vẽ được 3D (WebGL).'
        return
      }
      retheme()
      sync()
      ready = true
      ro.observe(field)
      ro.observe(head)
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] })
      ;(window as unknown as { __dig: unknown }).__dig = { game, frames, run: () => run, sync, act, look, tweak, widen }
    }, () => (failed = 'Không tải được bộ câu hỏi mẫu. Hãy kiểm tra mạng rồi mở lại.'))
    return () => {
      gone = true
      ro.disconnect()
      mo.disconnect()
      game?.destroy()
    }
  })
</script>

<svelte:window onpointerup={() => void decodeBlasts()} />

<div class="dig" bind:this={field} class:ready>
  <canvas bind:this={canvas} aria-label="Hố đào"></canvas>

  <div class="head" bind:this={head} class:gone={orbit}>
    <div class="row">
      <span class="coins" bind:this={purse}>
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#f6c044" stroke="#8a5a1c" stroke-width="1.75" /><path d="M12 7.5v9" stroke="#8a5a1c" stroke-width="2.5" stroke-linecap="round" /></svg>
        {#key bump}<b class:hop={bump > 0}>{coins}</b>{/key}
        <span class="sr">xu</span>
      </span>
      <Menu items={menu} label="Thử nhanh" />
    </div>
    <EnergyBar charges={snap.charges} part={snap.part} disabled={!snap.canAsk || busy} onopen={openQuestions} />
  </div>

  <div class="foot" bind:this={foot} class:gone={orbit}>
    {#if ready}
      <BombSlots inv={snap.inv} slots={snap.slots} {carrying} disabled={busy} {art} ondrag={(k, e) => game?.carry(k, e)} />
      {#if snap.armed && !busy}
        <button class="boom" onclick={() => game?.explode()} onpointerdown={() => cue('pick')}>Kích nổ</button>
      {/if}
    {/if}
  </div>

  {#if orbit}<div class="done"><Button variant="primary" onclick={() => look(false)}>Chơi tiếp</Button></div>{/if}
  {#if failed}<p class="note" role="alert">{failed}</p>{/if}

  {#if ask}
    <div class="veil">
      <div class="ask">
        <h2>{ask.rescue ? 'Hết chỗ xếp. Trả lời đúng một câu để có bom' : ask.left > 1 ? `Còn ${ask.left} câu` : 'Câu cuối'}</h2>
        {#key ask.seed}<QuestionCard item={ask.item} seed={ask.seed} onresolve={resolved} />{/key}
      </div>
    </div>
  {:else if snap.offer && !busy}
    <div class="veil">
      <OfferPick choices={snap.offer.choices} inv={snap.inv} slots={snap.slots} last={run!.lastBomb} level={(id) => levelOf(run, id)} {art} onpick={pick} onskip={() => act(skipOffer(run))} />
    </div>
  {:else if snap.over}
    <div class="veil"><div class="end"><h2>Hết nước đi</h2><p>Hố rộng {snap.wide} ô</p><Button variant="primary" onclick={fresh}>Ván mới</Button></div></div>
  {/if}
</div>

<style>
  .dig {
    position: relative; height: calc(100dvh - 56px - var(--safe-t)); min-width: 0; overflow: hidden; overscroll-behavior: none;
    user-select: none; -webkit-user-select: none;
  }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; opacity: 0; transition: opacity 260ms; -webkit-touch-callout: none; }
  .ready canvas { opacity: 1; }
  .head, .foot { position: absolute; left: 50%; translate: -50% 0; width: min(100%, 460px); padding: 0 12px; min-width: 0; pointer-events: none; transition: opacity 200ms; }
  .head > :global(*), .row > :global(*), .foot > :global(*) { pointer-events: auto; }
  .head { top: 0; padding-bottom: 10px; background: var(--bg); box-shadow: 0 0 0 100vmax var(--bg); clip-path: inset(0 -100vmax); display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .row { display: flex; align-items: center; justify-content: space-between; min-width: 0; pointer-events: none; }
  .foot { bottom: calc(clamp(92px, 16%, 124px) + 4px); display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 62px; }
  .gone { opacity: 0; visibility: hidden; }
  .coins { display: inline-flex; align-items: center; gap: 8px; font-size: var(--fs-lg); font-variant-numeric: tabular-nums; }
  .coins b { font-weight: 600; }
  .hop { display: inline-block; animation: hop 160ms var(--ease-out); }
  @keyframes hop { 40% { transform: scale(1.22); } }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .boom {
    min-height: 50px; padding: 0 14px; border-radius: var(--r-ctl); background: var(--bad); color: var(--on-accent); font-size: var(--fs-md); font-weight: 600; line-height: 1.4; white-space: nowrap;
    animation: hop 200ms var(--ease-out); transition: transform 120ms var(--ease-out);
  }
  .boom:active { transform: scale(0.96); }
  .veil { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); overflow: auto; background: color-mix(in srgb, var(--bg) 95%, transparent); animation: show 180ms; overscroll-behavior: contain; }
  @keyframes show { from { opacity: 0; } }
  .ask { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; align-content: start; width: min(100%, 620px); margin: 0 auto; padding: 12px; min-width: 0; user-select: text; -webkit-user-select: text; }
  h2 { font-size: var(--fs-lg); font-weight: 600; line-height: 1.4; min-width: 0; overflow-wrap: anywhere; }
  .end { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; justify-items: center; place-self: center; padding: 24px; }
  .done { position: absolute; left: 0; right: 0; bottom: calc(16px + var(--safe-b)); display: grid; place-items: center; }
  .note { position: absolute; inset: 40% 16px auto; text-align: center; }
  @media (max-height: 516px) and (orientation: landscape) {
    .dig { height: calc(100dvh - 48px - var(--safe-t)); }
    .head { left: var(--safe-l); translate: none; width: 208px; padding: 0 0 0 12px; background: none; box-shadow: none; }
    .row { padding: 0 0 0 12px; border-radius: var(--r-ctl); background: var(--raised); border: 1px solid var(--line); }
    .head { padding-top: 8px; }
    .foot { left: var(--safe-l); translate: none; width: 208px; padding: 0 0 0 12px; bottom: 8px; flex-direction: column; align-items: stretch; }
  }
  :global([data-motion='reduce']) .hop, :global([data-motion='reduce']) .boom { animation: none; }
  @media (prefers-reduced-motion: reduce) { .hop, .boom { animation: none; } }
</style>
