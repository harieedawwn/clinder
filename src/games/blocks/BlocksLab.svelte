<script lang="ts">
  // Hidden lab route #/lab/blocks: Xếp khối with no set (questions arrive in P26). Not linked from the UI.
  import { onMount } from 'svelte'
  import { dayKey, seedFrom } from '../../core/blocks/rng'
  import { newRun, type MoveResult, type RunState } from '../../core/blocks/run'
  import { multiplier, STAGES } from '../../core/blocks/score'
  import { buzz } from '../../lib/haptics'
  import { play } from '../../lib/sound'
  import { motionReduced } from '../../state/settings.svelte'
  import Button from '../../ui/Button.svelte'
  import Chip from '../../ui/Chip.svelte'
  import { frameCounter, Game } from './game'
  import Odometer from './Odometer.svelte'
  import { loadRecords, loadRun, saveRecords, saveRun } from './store'

  let canvas: HTMLCanvasElement
  let wrap: HTMLDivElement
  let game: Game | null = null

  const first = loadRun() ?? fresh(false)
  let run = $state.raw<RunState>(first)
  let score = $state(first.score)
  let level = $state(first.chain.level)
  let stage = $state(first.stage)
  let over = $state(first.over)
  let records = $state(loadRecords())
  let banner = $state<{ stage: number; key: number } | null>(null)
  let punch = $state(0)

  const mult = $derived(multiplier(level))
  const daily = $derived(!!run.day)
  const lo = $derived(stage === 0 ? 0 : STAGES[Math.min(stage, STAGES.length) - 1])
  const hi = $derived(STAGES[Math.min(stage, STAGES.length - 1)])
  const progress = $derived(stage >= STAGES.length ? 1 : Math.max(0, Math.min(1, (score - lo) / (hi - lo))))

  function fresh(day: boolean): RunState {
    if (day) {
      const d = dayKey()
      return newRun(seedFrom(d), {}, d)
    }
    return newRun((Math.random() * 2 ** 31) | 0)
  }

  function sync() {
    score = run.score
    if (run.chain.level !== level && run.chain.level > 0) punch++
    level = run.chain.level
    stage = run.stage
    over = run.over
  }

  function onMove(r: MoveResult) {
    play('blk-place')
    buzz('place')
    const n = r.cleared?.length ? (r.lines!.rows.length + r.lines!.cols.length) : 0
    if (n) {
      // the sweep starts after the drop snap; the swish lands with it
      setTimeout(() => {
        play(n >= 2 ? 'blk-multi' : 'blk-clear', run.chain.level - 1)
        buzz('clear')
      }, 150)
    }
    if (r.stageUp) setTimeout(() => showStage(r.stageUp!), 420)
    if (r.over) setTimeout(() => play('blk-over'), 500)
    records.best = Math.max(records.best, run.score)
    records.chain = Math.max(records.chain, run.chain.best)
    if (run.day && (records.daily?.day !== run.day || records.daily.score < run.score)) records.daily = { day: run.day, score: run.score }
    saveRecords($state.snapshot(records))
    saveRun(run)
    sync()
  }

  function showStage(s: number) {
    play('blk-stage')
    const key = Date.now()
    banner = { stage: s, key }
    setTimeout(() => banner?.key === key && (banner = null), 1600)
  }

  function restart(day = daily) {
    run = fresh(day)
    saveRun(run)
    game?.setRun(run)
    banner = null
    level = 0
    sync()
  }

  onMount(() => {
    game = new Game(canvas, run, {
      pick: () => play('blk-pick'),
      invalid: () => play('blk-invalid'),
      move: onMove,
    })
    game.reduced = motionReduced()
    ;(window as unknown as { __blocksFrames: typeof frameCounter }).__blocksFrames = frameCounter
    if (import.meta.env.DEV) (window as unknown as { __blocks: Game }).__blocks = game
    const ro = new ResizeObserver(([e]) => game?.resize(e.contentRect.width, e.contentRect.height))
    ro.observe(wrap)
    const mo = new MutationObserver(() => {
      game?.retheme()
      if (game) game.reduced = motionReduced()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-motion'] })
    game.setRun(run)
    return () => {
      ro.disconnect()
      mo.disconnect()
      game?.destroy()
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
      <Odometer value={score} />
      {#if mult > 1}
        {#key punch}<span class="mult" class:hot={level >= 3}>×{String(mult).replace('.', ',')}</span>{/key}
      {/if}
    </div>
    <div class="side">
      <span class="best">Cao nhất {records.best.toLocaleString('vi-VN')}</span>
      <div class="tools">
        <Chip on={daily} onclick={() => restart(!daily)}>Lượt ngày</Chip>
        <Button variant="quiet" onclick={() => restart()}>Chơi lại</Button><!-- slop-ok: game restart verb, the only label that fits -->
      </div>
    </div>
    <div class="stage">
      <span>{stage >= STAGES.length ? 'Hoàn thành' : `Chặng ${stage + 1}`}</span>
      <span class="bar"><span class="fill" style:transform="scaleX({progress})"></span></span>
    </div>
  </header>

  <div class="field" bind:this={wrap}>
    <canvas bind:this={canvas} aria-label="Bàn xếp khối"></canvas>
    {#if banner}
      {#key banner.key}
        <button class="card" onclick={() => (banner = null)}>
          <strong>{banner.stage >= STAGES.length ? 'Hoàn thành' : `Qua chặng ${banner.stage}`}</strong>
          {#if banner.stage >= STAGES.length}<span>Chơi tiếp</span>{/if}
        </button>
      {/key}
    {/if}
    {#if over}
      <div class="card over" role="dialog" aria-label="Hết chỗ">
        <strong>Hết chỗ</strong>
        <span class="final">{score.toLocaleString('vi-VN')}</span>
        <Button variant="primary" onclick={() => restart()}>Chơi lại</Button>
      </div>
    {/if}
  </div>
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
  .card.over {
    animation: deal 180ms var(--ease-out);
  }
  .final {
    font-size: var(--fs-2xl);
    font-variant-numeric: tabular-nums;
    color: var(--ink) !important;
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
