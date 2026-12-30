<script lang="ts">
  // Current vs refined colours, each tile painted with its own tokens; themes switch the whole page.
  import Ic from './Ic.svelte'
  import { CHOICES, picks, setTheme, theme, THEMES } from './picks.svelte'
  import PickTile from './PickTile.svelte'
  const now = $derived(theme())
</script>

<div class="picks" role="radiogroup" aria-label="Màu">
  {#each Object.entries(CHOICES.palette.of) as [id, name] (id)}
    <PickTile {name} on={picks.palette === id} onclick={() => (picks.palette = id)}>
      <span class="demo" data-look={id} data-theme={now}>
        <span class="card"><b>Sóng cơ</b><span class="muted">20 câu</span>
          <span class="line good"><Ic name="check-circle" size={16} />Đúng</span><span class="line bad"><Ic name="x-circle" size={16} />Sai</span>
          <span class="act">Bắt đầu</span>
        </span>
        <span class="mark"></span>
      </span>
    </PickTile>
  {/each}
</div>
<div class="themes" role="radiogroup" aria-label="Giao diện">
  {#each THEMES as t (t.id)}
    <button class="theme tap" class:on={now === t.id} role="radio" aria-checked={now === t.id} onclick={() => setTheme(t.id)}>
      <span class="dots" data-look={picks.palette} data-theme={t.id}><i class="a"></i><i class="m"></i></span>{t.name}
    </button>
  {/each}
</div>

<style>
  .picks { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; max-width: 640px; }
  .demo { display: block; height: 100%; padding: 14px 14px 0; background: var(--bg); color: var(--ink); font-size: var(--fs-sm); }
  .card { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 12px; border-radius: 14px; background: var(--surface); box-shadow: inset 0 0 0 1px var(--line); }
  .muted { color: var(--muted); }
  .line { display: flex; align-items: center; gap: 6px; padding: 5px 8px; border-radius: 9px; font-weight: 600; }
  .good { background: var(--good-soft); color: var(--good); }
  .bad { background: var(--bad-soft); color: var(--bad); }
  .act { padding: 8px; border-radius: 10px; background: var(--accent); color: var(--on-accent); font-weight: 600; text-align: center; }
  .mark { display: block; width: 60%; height: 8px; margin: 12px 0 14px; border-radius: 4px; background: var(--mark-strong); }
  .themes { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; max-width: 640px; }
  .theme { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; justify-items: center; padding: 6px 2px 8px; border-radius: 16px; font-size: var(--fs-xs); font-weight: 500; line-height: 1.4; }
  .theme.on { background: var(--accent-soft); box-shadow: 0 0 0 2.5px var(--accent); font-weight: 600; }
  .dots { display: flex; align-items: center; justify-content: center; gap: 4px; width: calc(100% - 8px); height: 40px; border-radius: 11px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--line); }
  i { width: 16px; height: 16px; border-radius: 50%; }
  .a { background: var(--accent); }
  .m { background: var(--mark-strong); }
</style>
