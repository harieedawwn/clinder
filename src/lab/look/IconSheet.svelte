<script lang="ts">
  // The chosen app icon ("Bậc") at real sizes on light and dark ground.
  const base = `${import.meta.env.BASE_URL}look/`
</script>

<div class="sheet">
  {#each ['light', 'dark'] as ground (ground)}
    <div class="ground {ground}">
      <img src="{base}icon.svg" alt="Biểu tượng clinder" width="180" height="180" />
      <div class="small">
        <img src="{base}icon.svg" alt="" width="60" height="60" />
        <img src="{base}icon-small.svg" alt="" width="32" height="32" />
        <img src="{base}icon-small.svg" alt="" width="16" height="16" />
      </div>
    </div>
  {/each}
</div>

<style>
  .sheet { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); max-width: 640px; border-radius: 22px; overflow: hidden; box-shadow: var(--lift); }
  .ground { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 20px; padding: 24px 12px; }
  .light { background: #f6f3ec; }
  .dark { background: #0e0f13; }
  .ground > img { width: min(180px, 100%); height: auto; }
  .small { display: flex; align-items: center; gap: 14px; }
</style>
