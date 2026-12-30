<script lang="ts">
  // Large segmented control: one thumb slides between the choices.
  let { value = $bindable(), options, label }: { value: string; options: readonly { id: string; name: string }[]; label: string } = $props()
  const at = $derived(options.findIndex((o) => o.id === value))
  function key(e: KeyboardEvent) {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const i = (at + d + options.length) % options.length
    value = options[i].id
    ;(e.currentTarget as HTMLElement).querySelectorAll('button')[i].focus()
  }
</script>

<div class="seg" role="radiogroup" aria-label={label} tabindex="-1" onkeydown={key} style:--n={options.length} style:--at={at}>
  <span class="thumb" aria-hidden="true"></span>
  {#each options as o (o.id)}
    <button role="radio" aria-checked={o.id === value} tabindex={o.id === value ? 0 : -1} onclick={() => (value = o.id)}>{o.name}</button>
  {/each}
</div>

<style>
  .seg { position: relative; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); padding: 4px; border-radius: 16px; background: var(--well); }
  .thumb {
    position: absolute; inset: 4px auto 4px 4px; width: calc((100% - 8px) / var(--n)); border-radius: 12px; background: var(--accent);
    transform: translateX(calc(100% * var(--at))); transition: transform 280ms var(--spring);
  }
  button { position: relative; min-height: 44px; min-width: 0; font-size: var(--fs-sm); font-weight: 500; font-variant-numeric: tabular-nums; transition: color 160ms; }
  button[aria-checked='true'] { color: var(--on-accent); font-weight: 600; }
</style>
