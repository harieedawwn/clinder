<script lang="ts">
  // Lab only: every bomb, one tap puts it in hand.
  import { BOMB_LIST, type BombId } from '../../core/dig/bombs'

  let { art, onpick }: { art: (id: BombId) => string; onpick: (id: BombId) => void } = $props()
</script>

<ul>
  {#each BOMB_LIST as b (b.id)}
    <li><button data-bomb={b.id} onclick={() => onpick(b.id)}><img src={art(b.id)} alt="" width="56" height="56" /><span>{b.name}</span></button></li>
  {/each}
</ul>

<style>
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  button { display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 4px; min-width: 0; padding: 8px 4px; border-radius: var(--r-ctl); border: 1px solid var(--line); background: var(--raised); color: var(--ink); font-size: var(--fs-sm); line-height: 1.35; overflow-wrap: anywhere; }
</style>
