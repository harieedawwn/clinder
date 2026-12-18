<script lang="ts">
  // Ba chặng: Làm nóng (timed), Tăng tốc (4 × 15 s), Về đích (stakes). Timers pause while an explanation is open.
  import { FULL_STAGES, halve, Picker, type DrawItem } from '../../core/challenge'
  import { FINAL_ITEMS, finalPoints, rate, SPEED_ITEMS, SPEED_SECONDS, speedPoints, STAKES, warmupStep, WARMUP_SECONDS, WARMUP_SECONDS_SHORT } from '../../core/challengeStages'
  import { Clock } from '../../games/shared/clock.svelte'
  import QuestionCard, { type Revealed } from '../../games/shared/QuestionCard.svelte'
  import { recordAnswer } from '../../games/shared/record'
  import { play } from '../../lib/sound'
  import Button from '../../ui/Button.svelte'
  import Chip from '../../ui/Chip.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import type { Answered, GameProps } from './types'

  let { items, results, seed, known, onend }: GameProps = $props()

  type Phase = 'intro1' | 'warm' | 'intro2' | 'speed' | 'intro3' | 'stake' | 'final'
  const warmMs = (items.length >= FULL_STAGES ? WARMUP_SECONDS : WARMUP_SECONDS_SHORT) * 1000
  const picker = new Picker(items, results, seed)
  const answers: Answered[] = []
  const clock = new Clock(warmMs)

  let phase = $state<Phase>('intro1')
  let score = $state(0)
  let streak = $state(0)
  let n = $state(0)
  let item = $state<DrawItem>(picker.next()!)
  let run = $state(0)
  let stake = $state(20)
  let double = $state(false)
  let doubleUsed = $state(false)
  let card = $state<{ timeout: () => void }>()
  let gain = $state(0)

  $effect(() => () => clock.stop())

  const secs = $derived(Math.ceil(clock.left / 1000))
  const label = $derived(phase === 'warm' ? 'Làm nóng' : phase === 'speed' ? `Tăng tốc ${n + 1}/${SPEED_ITEMS}` : phase === 'final' || phase === 'stake' ? `Về đích ${n + 1}/${FINAL_ITEMS}` : '')

  function nextItem() {
    item = picker.next()!
    run++
  }

  function begin(p: 'warm' | 'speed' | 'final') {
    play('forward')
    n = 0
    gain = 0
    if (p === 'warm') {
      phase = 'warm'
      streak = 0
      nextItem()
      // Time is up while a card is open: it was never answered, so it is not counted.
      clock.start(warmMs, begin2)
    } else if (p === 'speed') {
      phase = 'speed'
      nextItem()
      clock.start(SPEED_SECONDS * 1000, () => card?.timeout())
    } else {
      phase = 'stake'
    }
  }

  function reveal(r: Revealed) {
    const left = clock.left
    clock.pause()
    answers.push({ itemId: item.id, ok: r.ok })
    recordAnswer(item.id, r.score, known)
    if (!r.ok) picker.miss(item.id)
    if (phase === 'warm') {
      const w = warmupStep(streak, r.ok)
      streak = w.streak
      gain = halve(w.points, r.hinted)
    } else if (phase === 'speed') gain = halve(speedPoints(r.ok, left), r.hinted)
    else {
      gain = finalPoints(stake, r.ok, double)
      if (r.ok) gain = halve(gain, r.hinted)
    }
    score += gain
  }

  function resolve() {
    if (phase === 'warm') {
      if (clock.left <= 0) return begin2()
      clock.resume()
      return nextItem()
    }
    n++
    if (phase === 'speed') {
      if (n >= SPEED_ITEMS) return begin2()
      nextItem()
      clock.start(SPEED_SECONDS * 1000, () => card?.timeout())
      return
    }
    if (n >= FINAL_ITEMS) return finish()
    double = false
    phase = 'stake'
  }

  function begin2() {
    clock.stop()
    phase = phase === 'warm' ? 'intro2' : 'intro3'
  }

  function lockStake() {
    if (double) doubleUsed = true
    play('press')
    nextItem()
    phase = 'final'
  }

  function finish() {
    const r = rate(score)
    onend(score, answers, `Xếp loại: ${r}`)
  }
</script>

<section class="game">
  {#if phase === 'intro1' || phase === 'intro2' || phase === 'intro3'}
    <IndexCard tabs={[{ label: `Chặng ${phase === 'intro1' ? 1 : phase === 'intro2' ? 2 : 3}` }]}>
      <div class="intro">
        {#if phase === 'intro1'}
          <h2>Làm nóng</h2>
          <p>{warmMs / 1000} giây, trả lời được bao nhiêu câu hay bấy nhiêu. Mỗi câu đúng +10, đúng liên tiếp được thêm điểm.</p>
          <Button variant="primary" icon="clock" onclick={() => begin('warm')}>Bắt đầu</Button>
        {:else if phase === 'intro2'}
          <h2>Tăng tốc</h2>
          <p>{SPEED_ITEMS} câu, mỗi câu {SPEED_SECONDS} giây. Trả lời càng sớm càng nhiều điểm.</p>
          <Button variant="primary" icon="clock" onclick={() => begin('speed')}>Bắt đầu</Button>
        {:else}
          <h2>Về đích</h2>
          <p>{FINAL_ITEMS} câu. Trước mỗi câu, chọn mức cược. Có một lần Cược đôi: đúng gấp đôi, sai mất nửa mức cược.</p>
          <Button variant="primary" icon="next" onclick={() => begin('final')}>Vào chặng cuối</Button>
        {/if}
        <p class="num total">Điểm hiện có: {score}</p>
      </div>
    </IndexCard>
  {:else if phase === 'stake'}
    <IndexCard tabs={[{ label: `Về đích ${n + 1}/${FINAL_ITEMS}` }]}>
      <div class="intro">
        <h2>Chọn mức cược</h2>
        <div class="chips" role="group" aria-label="Mức cược">
          {#each STAKES as s (s)}<Chip on={stake === s} onclick={() => (stake = s)}>{s} điểm</Chip>{/each}
        </div>
        {#if !doubleUsed}<Chip on={double} onclick={() => (double = !double)}>Cược đôi (một lần)</Chip>{/if}
        <Button variant="primary" icon="next" onclick={lockStake}>Chốt và xem câu hỏi</Button>
        <p class="num total">Điểm hiện có: {score}</p>
      </div>
    </IndexCard>
  {:else}
    <header class="bar">
      <p class="lbl">{label}</p>
      <p class="num score">Điểm <strong>{score}</strong></p>
      {#if phase !== 'final'}<p class="num time" class:low={secs <= 5} role="timer" aria-label="Còn {secs} giây">{secs} s</p>{/if}
    </header>
    {#key run}
      <QuestionCard bind:this={card} {item} {seed} fast onreveal={reveal} onresolve={resolve} />
    {/key}
  {/if}
</section>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .intro { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; justify-items: start; }
  .intro p, .intro h2 { overflow-wrap: anywhere; }
  .intro h2 { font-size: var(--fs-lg); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .total { color: var(--muted); font-size: var(--fs-sm); }
  .bar { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .lbl { font-weight: 600; color: var(--muted); }
  .score { font-size: var(--fs-sm); color: var(--muted); }
  .score strong { color: var(--ink); font-size: var(--fs-lg); }
  .time { font-weight: 600; font-size: var(--fs-lg); }
  .time.low { color: var(--bad); }
</style>
