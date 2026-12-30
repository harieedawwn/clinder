<script lang="ts">
  import Rich from '../../render/Rich.svelte'
  import { baseId, sectionScores } from '../../core/attempt'
  import { isMindCard, withMindCards } from '../../core/mindcards'
  import { parse } from '../../core/parse'
  import { isScored, type QuizSet } from '../../core/types'
  import { getSet } from '../../state/library.svelte'
  import { loadProgress, type Attempt } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import { startOptions } from '../../state/session.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import Odometer from './Odometer.svelte'
  import { promptText } from '../Editor/summary'
  import SaveBar from '../Shared/SaveBar.svelte'

  let { id }: { id: string } = $props()

  let quiz = $state<QuizSet | null>(null)
  let attempt = $state<Attempt | null>(null)
  let missing = $state(false)

  $effect(() => {
    void (async () => {
      const rec = await getSet(id).catch(() => undefined)
      const data = rec ? await loadProgress(id) : null
      if (!rec || !data?.last) return void (missing = true)
      const base = parse(rec.source).set
      quiz = data.last.order.some(isMindCard) ? withMindCards(base) : base
      attempt = data.last
    })()
  })

  const scores = $derived(attempt?.scores ?? {})
  const played = $derived.by(() => {
    const byId = new Map(quiz?.items.map((it) => [it.id, it]))
    return (attempt?.order ?? []).flatMap((iid, n) => {
      const it = byId.get(iid)
      return it && isScored(it) ? [{ it, n }] : []
    })
  })
  /** Card sessions have no score: show how many cards ended up remembered (a repeat overrides the first showing). */
  const cards = $derived.by(() => {
    const ids = new Set(quiz?.items.filter((it) => it.kind === 'flash' || it.kind === 'essay').map((it) => it.id))
    const last = new Map<string, boolean>()
    for (const iid of attempt?.order ?? []) {
      if (!ids.has(baseId(iid))) continue
      const a = attempt?.answers[iid]
      if (a?.kind === 'flash' || a?.kind === 'essay') last.set(baseId(iid), a.rating === 'known')
      else if (!last.has(baseId(iid))) last.set(iid, false)
    }
    return { total: last.size, known: [...last.values()].filter(Boolean).length }
  })
  const wrong = $derived(played.filter(({ it }) => (scores[it.id] ?? 0) < 1))
  const right = $derived(played.length - wrong.length)
  const percent = $derived(attempt?.percent ?? 0)
  const ten = $derived((Math.round(percent) / 10).toLocaleString('vi-VN', { maximumFractionDigits: 1 }))
  const sections = $derived(quiz && attempt ? sectionScores(quiz, attempt.order, scores) : [])

  let wi = $state(0)
  const cur = $derived(wrong[Math.min(wi, wrong.length - 1)])

  function again(onlyWrong: boolean) {
    if (!attempt) return
    startOptions.fresh = true
    startOptions.mode = attempt.mode
    startOptions.mixOptions = !attempt.fixedOptions
    // a card session repeats as a card session
    startOptions.study = !!attempt.study
    startOptions.mind = attempt.order.some(isMindCard)
    startOptions.only = onlyWrong ? wrong.map(({ it }) => it.id) : null
    go(`/play/${id}`)
  }
</script>

{#if quiz && attempt}
  <section class="result">
    <SaveBar {id} />
    <h1>{quiz.title}</h1>
    <div class="score">
      {#if played.length}
        <p class="big"><Odometer text={ten} label="{ten} trên 10" /></p>
        <p class="ten num">/10 · {percent}%</p>
      {:else}
        <p class="big"><Odometer text="{cards.known}/{cards.total}" label="Nhớ {cards.known} trên {cards.total} thẻ" /></p>
      {/if}
    </div>
    <p class="meta num">
      <span>{attempt.mode === 'test' ? 'Làm bài' : 'Luyện tập'}</span>
      {#if played.length}<span>Đúng {right}/{played.length} câu</span>{/if}
      {#if cards.total}<span>Nhớ {cards.known}/{cards.total} thẻ</span>{/if}
    </p>

    {#if sections.length > 1}
      <IndexCard>
        <ul class="sections">
          {#each sections as s, i (i)}
            {@const r = s.max ? s.got / s.max : 0}
            <li>
              <span class="name">{s.title || 'Khác'}</span>
              <span class="num pct">{Math.round(r * 100)}%</span>
              <span class="bar" aria-hidden="true"><span style:transform="scaleX({r})"></span></span>
            </li>
          {/each}
        </ul>
      </IndexCard>
    {/if}

    <div class="actions">
      <Button variant="primary" icon="retry" onclick={() => again(wrong.length > 0)}>{wrong.length ? 'Làm lại câu sai' : 'Làm lại'}</Button>
      <Button icon="eye" onclick={() => go(`/review/${id}`)}>Xem lại</Button>
      {#if wrong.length}<Button icon="retry" onclick={() => again(false)}>Làm lại</Button>{/if}
      <span class="home"><Button variant="quiet" icon="back" onclick={() => go('/')}>Thư viện</Button></span>
    </div>

    {#if cur}
      {@const s = scores[cur.it.id] ?? 0}
      {@const left = wrong.length - 1 - wi}
      <h2>Câu sai</h2>
      <div class="dealt">
      <IndexCard class={left > 1 ? 'stack' : left === 1 ? 'stack stack-1' : ''}>
        <div class="wcard">
          <p class="n num">Câu {cur.n + 1} · {wi + 1}/{wrong.length}</p>
          <p class="text"><Rich inline src={promptText(cur.it)} /></p>
          <p class="tag" class:part={s > 0}>{s > 0 ? 'Đúng một phần' : 'Sai'}</p>
          {#if wrong.length > 1}
            <div class="step">
              <Button variant="quiet" icon="back" label="Câu trước" disabled={wi === 0} onclick={() => (wi = Math.max(0, wi - 1))} />
              <Button variant="quiet" icon="next" label="Câu sau" disabled={wi >= wrong.length - 1} onclick={() => (wi = Math.min(wrong.length - 1, wi + 1))} />
            </div>
          {/if}
        </div>
      </IndexCard>
      </div>
    {/if}
  </section>
{:else if missing}
  <section class="result">
    <p>Chưa có kết quả cho bộ này.</p>
    <Button icon="back" onclick={() => go('/')}>Thư viện</Button>
  </section>
{/if}

<style>
  .result {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; max-width: 680px; margin: 0 auto;
    padding: 8px max(16px, var(--safe-r)) calc(32px + var(--safe-b)) max(16px, var(--safe-l));
  }
  h1 { font-size: var(--fs-md); color: var(--muted); overflow-wrap: anywhere; }
  .score { display: flex; align-items: baseline; gap: 6px; }
  .big { font-size: 5rem; font-weight: 600; line-height: 1.1; letter-spacing: -0.02em; }
  .ten { font-size: var(--fs-xl); color: var(--muted); font-weight: 500; }
  .meta { display: flex; flex-wrap: wrap; gap: 4px 16px; color: var(--muted); font-size: var(--fs-sm); }
  .sections { list-style: none; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .sections li { display: grid; grid-template-columns: 1fr auto; gap: 6px 12px; }
  .name { min-width: 0; overflow-wrap: anywhere; }
  .pct { color: var(--muted); }
  .bar { grid-column: 1 / -1; height: 4px; border-radius: 2px; background: var(--well); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); transform-origin: left center; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .actions > :global(:first-child) { grid-column: 1 / -1; }
  .home { grid-column: 1 / -1; margin-left: -12px; }
  .dealt { display: grid; grid-template-columns: minmax(0, 1fr); animation: dealt 480ms 700ms var(--spring) backwards; }
  @keyframes dealt { from { opacity: 0; transform: translateY(-40px) rotate(-3deg); } }
  :global([data-motion='reduce']) .dealt { animation: none; }
  h2 { font-size: var(--fs-lg); margin-top: 8px; }
  .wcard { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .n { font-weight: 600; color: var(--muted); font-size: var(--fs-xs); }
  .text { overflow-wrap: anywhere; line-height: 1.5; }
  .tag { font-size: var(--fs-xs); font-weight: 600; color: var(--bad); }
  .tag.part { color: var(--muted); }
  .step { display: flex; justify-content: space-between; margin: 4px -12px -8px; }
  @media (min-width: 600px) { .actions { grid-template-columns: repeat(4, auto); justify-content: start; } .actions > :global(:first-child), .home { grid-column: auto; } }
</style>
