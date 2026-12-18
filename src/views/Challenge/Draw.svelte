<script lang="ts">
  // Rút thẻ: 10 turns, a right answer lets you flip one of three cards. Wrong = explanation only, never loses the run.
  import { Picker, type DrawItem } from '../../core/challenge'
  import { applyCard, CARD_LABEL, drawThree, startState, TURNS, type CardKind, type CardState } from '../../core/challengeCards'
  import { mulberry32 } from '../../core/shuffle'
  import QuestionCard, { type Revealed } from '../../games/shared/QuestionCard.svelte'
  import { recordAnswer } from '../../games/shared/record'
  import { buzz } from '../../lib/haptics'
  import { play } from '../../lib/sound'
  import Button from '../../ui/Button.svelte'
  import type { Answered, GameProps } from './types'

  let { items, results, seed, known, onend }: GameProps = $props()

  const picker = new Picker(items, results, seed)
  const rnd = mulberry32(seed ^ 0x9e3779b9)
  const answers: Answered[] = []

  let turn = $state(1)
  let item = $state<DrawItem>(picker.next()!)
  let run = $state(0)
  let st = $state<CardState>(startState())
  let hinted = false
  let hand = $state<CardKind[] | null>(null)
  let picked = $state<number | null>(null)
  let note = $state('')

  const GOOD: CardKind[] = ['p50', 'p100', 'p200', 'x15', 'shield', 'double']
  const fmt = (n: number) => n.toLocaleString('vi-VN')

  function reveal(r: Revealed) {
    answers.push({ itemId: item.id, ok: r.ok })
    recordAnswer(item.id, r.score, known)
    if (!r.ok) picker.miss(item.id)
    hinted = r.hinted
  }

  function resolve(r: Revealed) {
    if (r.ok) {
      hand = drawThree(rnd)
      picked = null
      note = ''
    } else advance()
  }

  function flip(i: number) {
    if (picked !== null || !hand) return
    picked = i
    const card = hand[i]
    const out = applyCard(st, card, hinted)
    st = out.state
    const good = GOOD.includes(card)
    play(good ? 'success' : out.blocked ? 'snap' : 'error')
    buzz(good || out.blocked ? 'good' : 'bad')
    note = out.blocked ? 'Khiên đỡ được Thẻ xui' : out.delta > 0 ? `+${fmt(out.delta)}` : out.delta < 0 ? `${fmt(out.delta)}` : card === 'shield' ? 'Khiên chặn thẻ xấu kế tiếp' : card === 'double' ? 'Thẻ tiếp theo nhân đôi' : ''
  }

  function advance() {
    hand = null
    if (turn >= TURNS) return onend(st.score, answers, `${answers.filter((a) => a.ok).length}/${TURNS} câu đúng`)
    turn++
    item = picker.next()!
    run++
  }
</script>

<section class="game">
  <header class="bar">
    <p class="num">Lượt {turn}/{TURNS}</p>
    <p class="num score">Điểm <strong>{fmt(st.score)}</strong></p>
    <p class="tags">
      {#if st.shield}<span class="tag">Khiên</span>{/if}
      {#if st.double}<span class="tag hot">Nhân đôi</span>{/if}
    </p>
  </header>
  {#if hand}
    <div class="deal">
      <p class="lead">{picked === null ? 'Đúng rồi. Chọn một thẻ úp.' : note}</p>
      <div class="hand" role="group" aria-label="Thẻ">
        {#each hand as card, i (i)}
          <button class="face press" class:up={picked !== null} class:mine={picked === i} class:good={GOOD.includes(card)} style="--i:{i}" disabled={picked !== null} onclick={() => flip(i)}>
            <span class="back" aria-hidden={picked !== null}>?</span>
            <span class="front">{CARD_LABEL[card]}</span>
          </button>
        {/each}
      </div>
      {#if picked !== null}<Button variant="primary" icon="next" onclick={advance}>{turn >= TURNS ? 'Xem kết quả' : 'Lượt tiếp'}</Button>{/if}
    </div>
  {:else}
    {#key run}<QuestionCard {item} {seed} onreveal={reveal} onresolve={resolve} />{/key}
  {/if}
</section>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .bar { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; color: var(--muted); font-size: var(--fs-sm); }
  .score strong { color: var(--ink); font-size: var(--fs-lg); }
  .tags { display: flex; gap: 6px; }
  .tag { padding: 2px 8px; border: 1px solid var(--line); border-radius: 999px; font-size: var(--fs-xs); color: var(--ink); } /* slop-ok: small status chip */
  .tag.hot { background: var(--mark); border-color: var(--mark-strong); }
  .deal { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; justify-items: stretch; }
  .lead { min-height: 1.5em; font-weight: 600; text-align: center; overflow-wrap: anywhere; }
  .hand { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .face { position: relative; display: grid; place-items: center; aspect-ratio: 3 / 4; min-width: 0; padding: 0; color: var(--ink);
    border: 1px solid var(--line); border-radius: var(--r-ctl); background: var(--surface);
    animation: deal 220ms var(--ease-out, ease-out) both; animation-delay: calc(var(--i) * 60ms); }
  .face > span { grid-area: 1 / 1; transition: opacity 90ms linear, transform 180ms var(--ease-out, ease-out); font-weight: 700; font-size: var(--fs-lg); text-align: center; overflow-wrap: anywhere; }
  .back { background: var(--accent-soft); inset: 0; position: absolute; display: grid; place-items: center; border-radius: inherit; color: var(--muted); }
  .front { opacity: 0; transform: scaleX(0.1); }
  .face.up .back { opacity: 0; transform: scaleX(0.1); }
  .face.up .front { opacity: 1; transform: none; transition-delay: 90ms; }
  .face.up:not(.mine) { opacity: 0.55; }
  .face.mine.good { background: var(--good-soft); border-color: var(--good); }
  .face.mine:not(.good) { background: var(--bad-soft); border-color: var(--bad); }
  @keyframes deal { from { opacity: 0; transform: translateY(14px) rotate(2deg); } }
  :global([data-motion='reduce']) .face { animation: none; }
  :global([data-motion='reduce']) .face > span { transition: none; }
  @media (prefers-reduced-motion: reduce) { .face { animation: none; } .face > span { transition: none; } }
</style>
