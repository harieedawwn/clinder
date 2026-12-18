<script lang="ts">
  // Xếp khối: one run on a canvas board, with upgrades, question-gated tools and Cứu bàn (docs/spec/games.md §3).
  // Route #/blocks/<setId>; #/lab/blocks is the same screen with no set (no questions).
  import { onMount } from 'svelte'
  import { dayKey, seedFrom } from '../../core/blocks/rng'
  import { blockItems, type BlockItem } from '../../core/blocks/pool'
  import { newRun, type MoveResult, type RunState } from '../../core/blocks/run'
  import { multiplier, STAGES } from '../../core/blocks/score'
  import { answerRevive, answerTool, canAsk, canRevive, declineRevive, dropCharge, holdSlot, takeHold, toolsLeft, TOOL_NAME, useCell, useFreeRedeal, useRotate, type Tool } from '../../core/blocks/tools'
  import { effects, MAX_ACTIVE, offer, pickUpgrade, type Upgrade } from '../../core/blocks/upgrades'
  import { Picker } from '../../core/challenge'
  import { parse } from '../../core/parse'
  import { buzz } from '../../lib/haptics'
  import { play } from '../../lib/sound'
  import { hasMath, loadRender } from '../../render/rich.svelte'
  import { getSet } from '../../state/library.svelte'
  import { flush, loadProgress, progress } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import { motionReduced } from '../../state/settings.svelte'
  import Button from '../../ui/Button.svelte'
  import Chip from '../../ui/Chip.svelte'
  import { recordAnswer } from '../shared/record'
  import type { Revealed } from '../shared/QuestionCard.svelte'
  import AskPanel from './AskPanel.svelte'
  import EndCard from './EndCard.svelte'
  import { frameCounter, Game } from './game'
  import Odometer from './Odometer.svelte'
  import { bump, clearRun, emptyRecords, loadRecords, loadRun, saveRecords, saveRun } from './store'
  import ToolBar from './ToolBar.svelte'
  import UpgradePick from './UpgradePick.svelte'

  let { id = '' }: { id?: string } = $props()

  let canvas: HTMLCanvasElement
  let wrap: HTMLDivElement
  let game: Game | null = null
  let picker: Picker<BlockItem> | null = null
  let known = new Set<string>()

  const first = fresh(false)
  let run = $state.raw<RunState>(first)
  let snap = $state(view(first))
  let records = $state(emptyRecords())
  let beat = $state({ best: false, chain: false, daily: false })
  let banner = $state<{ stage: number; key: number } | null>(null)
  let punch = $state(0)
  let hasQuestions = $state(false)
  let pick = $state<{ cards: Upgrade[]; nonce: number; raise: boolean; answered: boolean; used: boolean } | null>(null)
  type Ask = { item: BlockItem; seed: number; title: string; done: (ok: boolean) => void; skip: () => void }
  let q = $state<Ask | null>(null)
  /** The last question asked: the panel's props read this, so they never see null while the panel is torn down. */
  let shown = $state.raw<Ask | null>(null)

  function view(r: RunState) {
    return {
      score: r.score, level: r.chain.level, stage: r.stage, over: r.over, daily: !!r.day,
      left: toolsLeft(r), free: r.redeals, charge: r.charge ? { ...r.charge } : null, revives: r.revives,
      up: [...r.up], hold: effects(r).hold,
    }
  }

  const mult = $derived(multiplier(snap.level))
  const lo = $derived(snap.stage === 0 ? 0 : STAGES[Math.min(snap.stage, STAGES.length) - 1])
  const hi = $derived(STAGES[Math.min(snap.stage, STAGES.length - 1)])
  const progressBar = $derived(snap.stage >= STAGES.length ? 1 : Math.max(0, Math.min(1, (snap.score - lo) / (hi - lo))))
  const rescuable = $derived(snap.over && snap.revives > 0 && hasQuestions && canRevive(run))
  const today = $derived(records.daily[dayKey()])

  function fresh(day: boolean): RunState {
    if (day) {
      const d = dayKey()
      return newRun(seedFrom(d), d)
    }
    return newRun((Math.random() * 2 ** 31) | 0)
  }

  function sync() {
    if (run.chain.level !== snap.level && run.chain.level > 0) punch++
    snap = view(run)
    if (game) game.pickMode = run.charge?.tool ?? null
  }

  function persist() {
    const b = bump(records, run)
    beat = { best: beat.best || b.best, chain: beat.chain || b.chain, daily: beat.daily || b.daily }
    void saveRecords(id, $state.snapshot(records))
    if (run.over && !(run.revives > 0 && hasQuestions)) void clearRun(id)
    else void saveRun(id, run)
  }

  function onMove(r: MoveResult) {
    play('blk-place')
    buzz('place')
    const n = r.cleared?.length ? r.lines!.rows.length + r.lines!.cols.length : 0
    if (n) {
      // the sweep starts after the drop snap; the swish lands with it
      setTimeout(() => {
        play(n >= 2 ? 'blk-multi' : 'blk-clear', run.chain.level - 1)
        buzz('clear')
      }, 150)
    }
    if (r.stageUp) setTimeout(() => stageClear(r.stageUp!), 420)
    if (r.over) setTimeout(() => play('blk-over'), 500)
    persist()
    sync()
  }

  function stageClear(s: number) {
    play('blk-stage')
    const key = Date.now()
    banner = { stage: s, key }
    setTimeout(() => banner?.key === key && (banner = null), 1600)
    if (run.up.length < MAX_ACTIVE) pick = { cards: offer(run, 0), nonce: 0, raise: false, answered: false, used: false }
  }

  function choose(upId: string) {
    if (pickUpgrade(run, upId)) {
      play('pen')
      persist()
      sync()
      game?.kick()
    }
    pick = null
  }

  // ---- questions ----

  function ask(title: string, done: (ok: boolean) => void, skip: () => void = () => {}) {
    const item = picker?.next()
    if (!item) return
    q = shown = { item, seed: (Math.random() * 2 ** 32) >>> 0, title, done, skip }
  }

  function revealed(r: Revealed) {
    if (!q) return
    if (id) recordAnswer(q.item.id, r.score, known)
    if (!r.ok) picker?.miss(q.item.id)
  }

  function resolved(r: Revealed) {
    const cur = q
    q = null
    cur?.done(r.ok)
  }

  function skipQ() {
    const cur = q
    q = null
    cur?.skip()
  }

  function askUpgrade() {
    ask('Trả lời để nâng cấp', (ok) => ok && pick && (pick.answered = true))
  }

  function raise() {
    if (!pick) return
    pick = { ...pick, raise: true, answered: false, used: true, cards: offer(run, pick.nonce, true) }
  }

  function reroll() {
    if (!pick) return
    const nonce = pick.nonce + 1
    pick = { ...pick, nonce, answered: false, used: true, cards: offer(run, nonce, pick.raise) }
  }

  function tool(t: Tool) {
    if (t === 'redeal' && useFreeRedeal(run)) {
      play('pen')
      game?.setRun(run, true)
      persist()
      return sync()
    }
    if (!canAsk(run, t)) return
    ask(TOOL_NAME[t], (ok) => {
      if (!answerTool(run, t, ok)) return
      play('pen')
      if (t === 'redeal') game?.setRun(run, true)
      persist()
      sync()
    })
  }

  function onTarget(t: { slot: number } | { x: number; y: number }) {
    if ('slot' in t) {
      if (useRotate(run, t.slot)) play('pen')
    } else {
      const i = t.y * 8 + t.x
      const cell = { i, ink: run.board[i] }
      if (useCell(run, t.x, t.y)) {
        play('pen')
        game?.burst([cell])
      }
    }
    persist()
    sync()
    game?.kick()
  }

  function cancelCharge() {
    dropCharge(run)
    persist()
    sync()
    game?.kick()
  }

  function onHold(slot: number) {
    const before = run.trays
    if (slot < 0 ? takeHold(run) : holdSlot(run, slot)) {
      play('blk-pick')
      game?.setRun(run, run.trays !== before)
      persist()
      sync()
    }
  }

  function rescue() {
    ask('Cứu bàn', (ok) => {
      const cleared = answerRevive(run, ok)
      if (cleared) {
        play('blk-stage')
        game?.setRun(run, false)
        game?.burst(cleared)
      }
      persist()
      sync()
    }, () => {
      declineRevive(run)
      persist()
      sync()
    })
  }

  function endNow() {
    declineRevive(run)
    persist()
    sync()
  }

  function restart(day = snap.daily) {
    run = fresh(day)
    beat = { best: false, chain: false, daily: false }
    pick = null
    q = null
    banner = null
    game?.setRun(run)
    void clearRun(id)
    void saveRun(id, run)
    snap = view(run)
    if (game) game.pickMode = null
  }

  async function init() {
    if (id) {
      const rec = await getSet(id).catch(() => undefined)
      if (rec) {
        const set = parse(rec.source).set
        const render = loadRender(hasMath(rec.source))
        await loadProgress(id)
        await render
        const items = blockItems(set)
        known = new Set(items.map((it) => it.id))
        picker = new Picker(items, progress.data.results, (Math.random() * 2 ** 32) >>> 0)
        hasQuestions = items.length > 0
      }
    }
    records = await loadRecords(id)
    const saved = await loadRun(id)
    if (saved && !(saved.over && !(saved.revives > 0 && hasQuestions))) {
      run = saved
      game?.setRun(run)
      snap = view(run)
      if (game) game.pickMode = run.charge?.tool ?? null
    }
  }

  onMount(() => {
    game = new Game(canvas, run, {
      pick: () => play('blk-pick'),
      invalid: () => play('blk-invalid'),
      move: onMove,
      target: onTarget,
      hold: onHold,
    })
    game.reduced = motionReduced()
    ;(window as unknown as { __blocksFrames: typeof frameCounter }).__blocksFrames = frameCounter
    if (import.meta.env.DEV) (window as unknown as { __blocks: Game; __run: () => RunState; __sync: () => void }).__blocks = Object.assign(game, { __run: () => run, __sync: sync })
    const ro = new ResizeObserver(([e]) => game?.resize(e.contentRect.width, e.contentRect.height))
    ro.observe(wrap)
    const mo = new MutationObserver(() => {
      game?.retheme()
      if (game) game.reduced = motionReduced()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] })
    game.setRun(run)
    void init()
    return () => {
      ro.disconnect()
      mo.disconnect()
      game?.destroy()
      if (id) flush()
    }
  })

  $effect(() => {
    const r = motionReduced()
    if (game) game.reduced = r
  })
</script>

<div class="blocks">
  <header class="hud">
    <div class="score">
      <Odometer value={snap.score} />
      {#if mult > 1}
        {#key punch}<span class="mult" class:hot={snap.level >= 3}>×{String(mult).replace('.', ',')}</span>{/key}
      {/if}
    </div>
    <div class="side">
      <span class="best">Cao nhất {records.best.toLocaleString('vi-VN')}</span>
      <div class="tools">
        <Chip on={snap.daily} onclick={() => restart(!snap.daily)}>Lượt ngày</Chip>
        <Button variant="quiet" onclick={() => restart()}>Bỏ lượt</Button><!-- slop-ok: game restart verb -->
      </div>
    </div>
    <div class="stage">
      <span>{snap.stage >= STAGES.length ? 'Hoàn thành' : `Chặng ${snap.stage + 1}`}</span>
      <span class="bar"><span class="fill" style:transform="scaleX({progressBar})"></span></span>
    </div>
  </header>

  <div class="field" bind:this={wrap}>
    <canvas bind:this={canvas} aria-label="Bàn xếp khối"></canvas>
    {#if banner && !pick}
      {#key banner.key}
        <button class="card" onclick={() => (banner = null)}>
          <strong>{banner.stage >= STAGES.length ? 'Hoàn thành' : `Qua chặng ${banner.stage}`}</strong>
          {#if banner.stage >= STAGES.length}<span>Chơi tiếp</span>{/if}
        </button>
      {/key}
    {/if}
    {#if snap.over && !q}
      <EndCard
        score={snap.score}
        best={records.best}
        chain={records.chain}
        daily={snap.daily ? today : undefined}
        {beat}
        rescues={rescuable ? snap.revives : 0}
        onrescue={rescue}
        onend={endNow}
        onagain={() => restart()}
        onback={id ? () => go('/') : undefined}
      />
    {/if}
    {#if pick && !q}
      <UpgradePick
        cards={pick.cards}
        stage={snap.stage}
        canAsk={hasQuestions}
        answered={pick.answered}
        used={pick.used}
        onpick={choose}
        onask={askUpgrade}
        onraise={raise}
        onreroll={reroll}
      />
    {/if}
    {#if q}
      <AskPanel item={shown!.item} seed={shown!.seed} title={shown!.title} onreveal={revealed} onresolve={resolved} onskip={skipQ} />
    {/if}
  </div>

  {#if hasQuestions}
    <ToolBar left={snap.left} free={snap.free} charge={snap.charge} locked={snap.over || !!pick || !!q} ontool={tool} oncancel={cancelCharge} />
  {/if}
</div>

<style>
  .blocks {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 56px - var(--safe-t));
    max-width: 1100px;
    margin: 0 auto;
    padding: 0 12px var(--safe-b);
    min-width: 0;
  }
  @media (max-height: 500px) {
    .blocks { height: calc(100dvh - 48px - var(--safe-t)); }
  }
  .hud {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    align-items: center;
    padding: 4px 0 8px;
    min-width: 0;
  }
  .score {
    display: flex;
    align-items: baseline;
    gap: 10px;
    font-size: var(--fs-2xl);
    font-weight: 600;
    min-width: 0;
  }
  .mult {
    font-size: var(--fs-md);
    font-variant-numeric: tabular-nums;
    padding: 2px 8px;
    border-radius: var(--r-chip);
    background: var(--accent-soft);
    color: var(--ink);
    animation: punch 220ms var(--ease-out);
  }
  .mult.hot {
    background: var(--mark);
  }
  @keyframes punch {
    0% { transform: scale(1); }
    45% { transform: scale(1.18); }
    100% { transform: scale(1); }
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    min-width: 0;
  }
  .best {
    font-size: var(--fs-xs);
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .tools {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .stage {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: var(--fs-sm);
    color: var(--muted);
    min-width: 0;
  }
  .bar {
    flex: 1;
    height: 6px;
    border-radius: 3px;
    background: var(--line);
    overflow: hidden;
    min-width: 0;
  }
  .fill {
    display: block;
    height: 100%;
    background: var(--mark-strong);
    transform-origin: left;
    transition: transform 360ms var(--ease-out);
  }
  .field {
    position: relative;
    flex: 1;
    min-height: 0;
    min-width: 0;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .card {
    position: absolute;
    left: 50%;
    top: 38%;
    translate: -50% -50%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    justify-items: center;
    gap: 8px;
    min-width: 200px;
    padding: 20px 28px;
    border: 1px solid var(--line);
    border-radius: var(--r-card);
    background: var(--raised);
    color: var(--ink);
    box-shadow: var(--shadow-drag);
    font: inherit;
    animation: deal 180ms var(--ease-out), leave 180ms var(--ease-in-out) 1400ms forwards;
  }
  .card strong {
    font-size: var(--fs-xl);
    font-weight: 600;
  }
  .card span {
    color: var(--muted);
  }
  @keyframes deal {
    from { transform: rotate(-3deg) scaleX(0); opacity: 0; }
    to { transform: rotate(0) scaleX(1); opacity: 1; }
  }
  @keyframes leave {
    to { opacity: 0; transform: translateY(-8px); }
  }
  :global([data-motion='reduce']) .card {
    animation: none;
  }
</style>
