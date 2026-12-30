<script lang="ts">
  // Answer key in one of three row styles (v3-look §3).
  import Rich from '../../render/Rich.svelte'
  import { LETTERS, QUESTIONS } from './demo'
  import KeyRow from './KeyRow.svelte'
  let { look }: { look: string } = $props()
</script>

<div class="key">
  {#each QUESTIONS.slice(0, 2) as q, n (n)}
    <article>
      <div class="q"><Rich src={`**Câu ${n + 1}.** ${q.q}`} /></div>
      <div class="rows">{#each q.options as o, i (i)}<KeyRow {look} letter={LETTERS[i]} correct={i === q.correct}><Rich inline src={o} /></KeyRow>{/each}</div>
      <div class="why"><Rich src={q.why} /></div>
    </article>
  {/each}
</div>

<style>
  .key { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-items: start; }
  article { min-width: 0; padding: 20px 16px; border-radius: 24px; background: var(--surface); box-shadow: var(--lift), inset 0 0 0 1px var(--hair); }
  .q { line-height: 1.55; overflow-wrap: anywhere; }
  .rows { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2px; margin: 12px 0; }
  .why { padding: 14px 16px; border-radius: 16px; background: var(--well); font-size: var(--fs-sm); line-height: 1.6; overflow-wrap: anywhere; }
  @media (min-width: 1200px) { .key { grid-template-columns: repeat(2, minmax(0, 1fr)); } article { padding: 24px 20px; } }
</style>
