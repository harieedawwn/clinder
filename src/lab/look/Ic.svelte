<script lang="ts">
  import { ICONS, type LookIcon } from './icons'
  let { name, size = 24 }: { name: LookIcon; size?: number } = $props()
</script>

<svg viewBox="0 0 256 256" width={size} height={size} fill="currentColor" aria-hidden="true"><path d={ICONS[name]} /></svg>

<style>
  svg { flex: none; }
</style>
