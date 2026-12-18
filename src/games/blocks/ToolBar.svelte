<script lang="ts">
  // Tools under the grid (docs/spec/games.md §3.3): Xoay, Đổi, Xóa ô. Each one asks a question first.
  import { TOOL_NAME, type Tool } from '../../core/blocks/tools'
  import Button from '../../ui/Button.svelte'

  let { left, free, charge, locked, ontool, oncancel }: {
    left: number
    /** Banked free redeals (Đổi needs no question while > 0). */
    free: number
    charge: { tool: 'rotate' | 'cell'; n: number } | null
    /** No questions in this set, or the run is over. */
    locked: boolean
    ontool: (t: Tool) => void
    oncancel: () => void
  } = $props()

  const TOOLS: Tool[] = ['rotate', 'redeal', 'cell']
  const HINT = { rotate: 'Chạm khối cần xoay', cell: 'Chạm ô cần xóa' } as const
</script>

<div class="bar">
  {#if charge}
    <p class="hint" role="status">{HINT[charge.tool]}{charge.n > 1 ? ` (còn ${charge.n} lần)` : ''}</p>
    <Button variant="quiet" icon="close" onclick={oncancel}>Thôi</Button><!-- slop-ok: cancel tool -->
  {:else}
    {#each TOOLS as t (t)}
      <Button disabled={locked || (left <= 0 && !(t === 'redeal' && free > 0))} onclick={() => ontool(t)}>{TOOL_NAME[t]}{t === 'redeal' && free > 0 ? ' · miễn phí' : ''}</Button>
    {/each}
    <span class="left num">{left}/3 lượt</span>
  {/if}
</div>

<style>
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; padding: 6px 0; min-width: 0; }
  .hint { margin: 0; font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
  .left { font-size: var(--fs-xs); color: var(--muted); font-variant-numeric: tabular-nums; }
</style>
