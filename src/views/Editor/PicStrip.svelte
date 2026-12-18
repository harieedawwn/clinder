<script lang="ts">
  // Strip of picture tiles: referenced-but-missing numbers first (tap = pick a file), then stored thumbnails (tap = replace / delete).
  import Button from '../../ui/Button.svelte'
  import Icon from '../../ui/Icon.svelte'
  import { pickImage } from '../../lib/clipboard'

  let {
    missing,
    images,
    onpick,
    onremove,
    oncrop,
  }: {
    missing: number[]
    images: Map<number, string>
    onpick: (n: number, file: File) => void
    onremove: (n: number) => void
    oncrop: (n: number) => void
  } = $props()

  let menu = $state<number | null>(null)

  async function pick(n: number) {
    menu = null
    const f = await pickImage()
    if (f) onpick(n, f)
  }
</script>

{#if missing.length || images.size}
  <div class="strip" role="group" aria-label="Ảnh của bộ câu hỏi">
    {#each missing as n (n)}
      <button class="tile miss" type="button" onclick={() => pick(n)}>
        <Icon name="image" size={20} />
        <span>Ảnh {n}</span>
        <small>Chạm để thêm</small>
      </button>
    {/each}
    {#each [...images] as [n, url] (n)}
      <button class="tile" type="button" class:open={menu === n} onclick={() => (menu = menu === n ? null : n)} aria-label={`Ảnh ${n}`}>
        <img src={url} alt="" />
        <span>Ảnh {n}</span>
      </button>
    {/each}
  </div>
  {#if menu !== null}
    <div class="menu">
      <span class="num">Ảnh {menu}</span>
      <Button icon="image" onclick={() => pick(menu!)}>Thay ảnh</Button>
      <Button icon="edit" onclick={() => { oncrop(menu!); menu = null }}>Cắt</Button>
      <Button icon="trash" onclick={() => { onremove(menu!); menu = null }}>Xóa ảnh</Button>
    </div>
  {/if}
{/if}

<style>
  .strip { display: flex; gap: 8px; overflow-x: auto; padding: 2px 0 4px; min-width: 0; }
  .tile { flex: none; display: grid; justify-items: center; align-content: center; gap: 2px; width: 84px; height: 84px; padding: 4px; border: 1px solid var(--line); border-radius: var(--r-ctl); background: var(--surface); color: var(--ink); font-size: var(--fs-xs); position: relative; overflow: hidden; }
  .tile.miss { border-style: dashed; color: var(--muted); }
  .tile small { color: var(--muted); font-size: var(--fs-xs); }
  .tile img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .tile img + span { position: absolute; left: 0; right: 0; bottom: 0; padding: 2px; background: var(--surface); }
  .tile.open { outline: 2px solid var(--accent); }
  .menu { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
</style>
