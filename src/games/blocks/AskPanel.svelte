<script lang="ts">
  // A question over the board. The board never waits: "Bỏ qua" is always one tap away.
  import type { BlockItem } from '../../core/blocks/pool'
  import QuestionCard, { type Revealed } from '../shared/QuestionCard.svelte'
  import Button from '../../ui/Button.svelte'

  let { item, seed, title, onreveal, onresolve, onskip }: {
    item: BlockItem
    seed: number
    title: string
    onreveal: (r: Revealed) => void
    onresolve: (r: Revealed) => void
    onskip: () => void
  } = $props()
</script>

<div class="ask" role="dialog" aria-label={title}>
  <div class="in">
    <header><strong>{title}</strong><Button variant="quiet" icon="close" onclick={onskip}>Bỏ qua</Button></header><!-- slop-ok: game skip verb -->
    {#key item.id + seed}
      <QuestionCard {item} {seed} {onreveal} {onresolve} />
    {/key}
  </div>
</div>

<style>
  .ask { position: absolute; inset: 0; overflow: auto; padding: 8px; background: color-mix(in srgb, var(--bg) 92%, transparent); min-width: 0; }
  .in { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; width: min(100%, 620px); margin: 0 auto; min-width: 0; }
  header { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
  strong { font-weight: 600; overflow-wrap: anywhere; min-width: 0; }
</style>
