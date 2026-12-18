<script lang="ts">
  // Leo thang: 10–12 steps, no timer, safe points, two one-time helps. docs/spec/games.md §2.
  import { halve, Picker, withoutTwoWrong, type DrawItem } from '../../core/challenge'
  import { ladderFor, ladderScore, stepPoints } from '../../core/challengeLadder'
  import QuestionCard, { type Revealed } from '../../games/shared/QuestionCard.svelte'
  import { recordAnswer } from '../../games/shared/record'
  import { play } from '../../lib/sound'
  import Button from '../../ui/Button.svelte'
  import type { Answered, GameProps } from './types'

  let { items, results, seed, known, onend }: GameProps = $props()

  const ladder = ladderFor(items.length)!
  const total = ladder.points.length
  const picker = new Picker(items, results, seed)
  const answers: Answered[] = []
  const hintedAt = new Set<number>()

  let step = $state(1)
  let item = $state<DrawItem>(picker.next()!)
  let shown = $state<DrawItem>(item)
  let run = $state(0)
  let usedSkip = $state(false)
  let usedSwap = $state(false)
  let revealed = $state(false)
  const fmt = (n: number) => n.toLocaleString('vi-VN')
  const canSkip = $derived(!usedSkip && !revealed && item.kind === 'mcq' && !!withoutTwoWrong(item, seed))

  /** Prize for stopping after clearing `n` steps; a step answered with Gợi ý banks half. */
  function prize(cleared: number): number {
    const base = ladderScore(ladder, cleared)
    const at = cleared >= total ? total : [...ladder.safe].reverse().find((s) => s <= cleared)
    return at && hintedAt.has(at) ? halve(base, true) : base
  }

  function reveal(r: Revealed) {
    revealed = true
    answers.push({ itemId: item.id, ok: r.ok })
    recordAnswer(item.id, r.score, known)
    if (!r.ok) picker.miss(item.id)
    if (r.hinted) hintedAt.add(step)
  }

  function resolve(r: Revealed) {
    if (!r.ok) return onend(prize(step - 1), answers, `Dừng ở bậc ${step}/${total}`)
    if (step >= total) return onend(prize(total), answers, 'Qua đủ mọi bậc')
    play('streak')
    step++
    item = shown = picker.next({ prefer: step > total / 2 ? 'wrong' : undefined })!
    revealed = false
    run++
  }

  function skipTwo() {
    const r = withoutTwoWrong(item as Extract<DrawItem, { kind: 'mcq' }>, seed)
    if (!r) return
    usedSkip = true
    shown = r
    run++
    play('collapse')
  }

  function swap() {
    const bucket = picker.difficulty(item)
    const next = picker.next({ pred: (t) => t.id !== item.id && picker.difficulty(t) === bucket })
    if (!next) return
    usedSwap = true
    item = shown = next
    run++
    play('forward')
  }
</script>

<section class="game">
  <header class="top">
    <p class="prize num">Bậc {step}/{total} · <strong>{fmt(stepPoints(ladder, step))}</strong></p>
    <ol class="steps" aria-label="Các bậc">
      {#each ladder.points as p, i (i)}
        <li class:done={i + 1 < step} class:now={i + 1 === step} class:safe={ladder.safe.includes(i + 1)} title={fmt(p)}><span class="num">{i + 1}</span></li>
      {/each}
    </ol>
  </header>
  {#key run}<QuestionCard item={shown} {seed} onreveal={reveal} onresolve={resolve} />{/key}
  <div class="helps">
    <Button icon="check" disabled={!canSkip} onclick={skipTwo}>Bỏ hai{usedSkip ? ' (đã dùng)' : ''}</Button>
    <Button icon="retry" disabled={usedSwap || revealed} onclick={swap}>Đổi câu{usedSwap ? ' (đã dùng)' : ''}</Button>
  </div>
</section>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .top { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .prize { color: var(--muted); font-size: var(--fs-sm); }
  .prize strong { color: var(--ink); font-size: var(--fs-lg); }
  .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(22px, 1fr)); gap: 4px; list-style: none; padding: 0; margin: 0; }
  .steps li { display: grid; place-items: center; height: 24px; border: 1px solid var(--line); border-radius: 6px; font-size: var(--fs-xs); color: var(--muted); min-width: 0;
    transition: background-color 160ms var(--ease-out, ease-out); }
  .steps li.done { background: var(--accent-soft); color: var(--ink); }
  .steps li.now { background: var(--mark); color: var(--ink); border-color: var(--mark-strong); font-weight: 700; }
  .steps li.safe { border-bottom: 3px solid var(--ink); }
  .helps { display: flex; flex-wrap: wrap; gap: 10px; }
  @media (prefers-reduced-motion: reduce) { .steps li { transition: none; } }
</style>
