<script lang="ts">
  let { checked = $bindable(false), label }: { checked?: boolean; label: string } = $props()
</script>

<button role="switch" aria-checked={checked} onclick={() => (checked = !checked)}>
  <span>{label}</span>
  <span class="track" class:on={checked} aria-hidden="true"><span class="thumb"></span></span>
</button>

<style>
  button { display: flex; align-items: center; justify-content: space-between; gap: 16px; width: 100%; min-height: 60px; padding: 8px 16px; font-weight: 500; text-align: left; }
  .track { flex: none; width: 60px; height: 36px; padding: 4px; border-radius: 18px; background: color-mix(in srgb, var(--ink) 22%, transparent); transition: background-color 220ms; }
  .track.on { background: var(--accent); }
  .thumb { display: block; width: 28px; height: 28px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / 0.25); transition: transform 320ms var(--spring); }
  .on .thumb { transform: translateX(24px); }
  :global([data-theme='dem']) .on .thumb { background: var(--on-accent); }
</style>
