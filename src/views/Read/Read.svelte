<script lang="ts">
  // Lướt đề (docs/spec/v3-look.md §3): every question with its answer covered; tap to check yourself, nothing is scored.
  import { tick } from 'svelte'
  import { stripDiacritics } from '../../core/normalize'
  import { parse } from '../../core/parse'
  import type { Item, QuizSet } from '../../core/types'
  import Rich from '../../render/Rich.svelte'
  import { drip } from '../../lib/drip.svelte'
  import { getSet } from '../../state/library.svelte'
  import { loadProgress } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import KeyRows from '../../ui/KeyRows.svelte'
  import Switch from '../../ui/Switch.svelte'
  import { keyPrompt, keyRows } from '../Key/key'

  let { id, section }: { id: string; section?: number } = $props()

  let quiz = $state<QuizSet | null>(null)
  let missing = $state(false)
  /** Lật hết; `flipped` holds the cards turned the other way. */
  let all = $state(false)
  let flipped = $state<Record<string, boolean>>({})
  let onlyWrong = $state(false)
  let query = $state('')
  /** Items answered wrong (or a card marked chưa nhớ) the last time. */
  let wrong = $state(new Set<string>())

  $effect(() => {
    void getSet(id).then(async (rec) => {
      if (!rec) return void (missing = true)
      const set = parse(rec.source).set
      const p = await loadProgress(id)
      wrong = new Set(set.items.filter((it) => (p.results[it.id] ?? 1) < 1 || p.mastery[it.id] === 'again').map((it) => it.id))
      // a jump needs everything above its target in place
      if (section !== undefined) rows.all()
      quiz = set
      await tick()
      if (section !== undefined) document.getElementById(`sec-${section}`)?.scrollIntoView({ block: 'start' })
    })
  })

  const fold = (t: string) => stripDiacritics(t).toLowerCase()
  const text = (it: Item) => fold([keyPrompt(it, false), ...keyRows(it, false).map((r) => r.text)].join(' '))

  /** Visible items grouped by section; items before the first section get no heading. A note shows with the items it serves. */
  const groups = $derived.by(() => {
    if (!quiz) return []
    const q = fold(query.trim())
    const match = (it: Item) => it.kind !== 'note' && (!onlyWrong || wrong.has(it.id)) && (!q || text(it).includes(q))
    const notes = new Set(quiz.items.filter(match).map((it) => it.noteId))
    const filtering = onlyWrong || !!q
    const out: { index: number; title: string; items: { it: Item; n: number }[] }[] = [{ index: -1, title: '', items: [] }]
    quiz.sections.forEach((s, i) => out.push({ index: i, title: s.title, items: [] }))
    let n = 0
    for (const it of quiz.items) {
      const at = quiz.sections.findIndex((s) => s.id === it.sectionId)
      const num = it.kind === 'note' ? 0 : ++n
      if (it.kind === 'note' ? filtering && !notes.has(it.id) : !match(it)) continue
      out[at + 1].items.push({ it, n: num })
    }
    return out.filter((g) => g.items.length || (g.title && !filtering))
  })

  const rows = drip(() => groups.reduce((n, g) => n + g.items.length, 0), 6, 4)
  /** The part of `groups` drawn so far. */
  const shown = $derived.by(() => {
    let left = rows.count
    return groups.map((g) => {
      const items = g.items.slice(0, Math.max(0, left))
      left -= g.items.length
      return { ...g, items }
    })
  })

  const hasAnswer = (it: Item) => keyRows(it, true).some((r) => r.good) || it.kind === 'cloze' || !!it.explain
  const isOpen = (iid: string) => all !== !!flipped[iid]

  function flipAll() {
    all = !all
    flipped = {}
  }
</script>

{#if quiz}
  <article class="read">
    <div class="bar">
      <Button variant="quiet" icon="back" onclick={() => go('/')}>Thư viện</Button>
      <Button icon="eye" aria-pressed={all} onclick={flipAll}>{all ? 'Che hết' : 'Lật hết'}</Button>
    </div>
    <h1>{quiz.title}</h1>
    <div class="tools">
      <input type="search" bind:value={query} placeholder="Tìm trong đề" aria-label="Tìm trong đề" autocomplete="off" />
      <Switch bind:checked={onlyWrong} label="Câu hay sai" />
      <div class="print">
        <Button icon="file" onclick={() => go(`/key/${id}/de`)}>In đề</Button>
        <Button icon="file" onclick={() => go(`/key/${id}`)}>In đáp án</Button>
      </div>
    </div>
    {#if !groups.some((g) => g.items.length)}
      <p class="none">{onlyWrong && !wrong.size ? 'Chưa có câu nào làm sai.' : 'Không có câu nào khớp.'}</p>
    {/if}
    {#each shown as g (g.index)}
      <section id="sec-{g.index}">
        {#if g.title}<h2 class="sec"><span>{g.title}</span></h2>{/if}
        {#each g.items as { it, n } (it.id)}
          {#if it.kind === 'note'}
            <div class="note"><Rich src={it.prompt} /></div>
          {:else}
            {@const open = isOpen(it.id)}
            {@const lines = keyRows(it, open)}
            <div class="q">
              <p class="prompt"><span class="n num">{n}.</span> <Rich src={keyPrompt(it, open)} /></p>
              {#if lines.length}
                <KeyRows kind={it.kind} rows={lines} />
              {/if}
              {#if open && it.explain}<div class="explain"><Rich src={it.explain} /></div>{/if}
              {#if hasAnswer(it)}
                <button class="reveal press" aria-expanded={open} onclick={() => (flipped[it.id] = !flipped[it.id])}>{open ? 'Che lại' : 'Chạm để xem đáp án'}</button>
              {/if}
            </div>
          {/if}
        {/each}
      </section>
    {/each}
  </article>
{:else if missing}
  <section class="read"><p>Không tìm thấy bộ câu hỏi.</p><Button icon="back" onclick={() => go('/')}>Thư viện</Button></section>
{/if}

<style>
  .read {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; max-width: 720px; margin: 0 auto;
    padding: 8px max(16px, var(--safe-r)) calc(48px + var(--safe-b)) max(16px, var(--safe-l));
  }
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  h1 { font-size: var(--fs-xl); overflow-wrap: anywhere; }
  .tools { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .print { display: flex; flex-wrap: wrap; gap: 8px; }
  input { width: 100%; min-width: 0; min-height: 44px; padding: 0 14px; border-radius: var(--r-ctl); border: 1px solid var(--line); background: var(--raised); font-size: var(--fs-md); }
  .none { color: var(--muted); }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; min-width: 0; scroll-margin-top: 72px; }
  .sec { position: relative; height: 30px; margin-top: 12px; border-bottom: 1px solid var(--line); font-size: var(--fs-xs); font-weight: 600; }
  .sec span {
    position: absolute; left: 0; bottom: -1px; max-width: 100%; height: 30px; padding: 0 14px; display: inline-flex; align-items: center;
    background: var(--surface); border: 1px solid var(--line); border-bottom-color: var(--surface); border-radius: var(--r-chip) var(--r-chip) 0 0;
    overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  }
  .note, .q { min-width: 0; overflow-wrap: anywhere; content-visibility: auto; contain-intrinsic-size: auto 260px; }
  @media print { .note, .q { content-visibility: visible; } }
  .q { padding: 14px 16px; background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair); border-radius: var(--r-card); display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .prompt { display: flex; gap: 8px; font-weight: 600; }
  .prompt > :global(*:last-child) { min-width: 0; }
  .n { flex: none; }
  .explain { padding: 12px 16px; border-radius: var(--r-ctl); background: var(--well); color: var(--muted); font-size: var(--fs-sm); }
  .reveal { justify-self: start; min-height: 44px; padding: 0 4px; color: var(--accent); font-size: var(--fs-sm); font-weight: 600; }
</style>
