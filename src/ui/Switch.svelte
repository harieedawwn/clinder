<script lang="ts">
  import { play } from '../lib/sound'
  let { checked = $bindable(false), label }: { checked?: boolean; label: string } = $props()

  function toggle() {
    checked = !checked
    play(checked ? 'toggle-on' : 'toggle-off')
  }
</script>

<button class="row" role="switch" aria-checked={checked} onclick={toggle}>
  <span>{label}</span>
  <span class="track" class:on={checked} aria-hidden="true"><span class="thumb"></span></span>
</button>

<style>
  .row { display: flex; width: 100%; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; text-align: left; font-weight: 500; }
  .track { flex: none; width: 56px; height: 34px; padding: 4px; border-radius: 17px; background: color-mix(in srgb, var(--ink) 22%, transparent); transition: background-color var(--t-std) var(--ease-out); }
  .track.on { background: var(--accent); }
  .thumb { display: block; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / 0.25); transition: transform var(--t-std) var(--spring); }
  .on .thumb { transform: translateX(22px); background: var(--on-accent); }
</style>
