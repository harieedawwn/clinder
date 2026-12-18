<script lang="ts">
  import { go } from '../../state/router.svelte'
  import type { SetEntry } from '../../state/library.svelte'
  import Button from '../../ui/Button.svelte'
  import Sheet from '../../ui/Sheet.svelte'
  import type { Component } from 'svelte'
  import StartPanel from './StartPanel.svelte'

  let { entry, open = $bindable(false) }: { entry: SetEntry | null; open?: boolean } = $props()

  let shareOpen = $state(false)
  // Share sheet pulls in the zlib codec, so it loads on first use.
  let ShareSheet = $state<Component<{ entry: SetEntry | null; open?: boolean }> | null>(null)
  $effect(() => {
    if (shareOpen && !ShareSheet) void import('../Share/ShareSheet.svelte').then((m) => (ShareSheet = m.default))
  })

  function edit() {
    if (!entry) return
    open = false
    go(`/edit/${entry.id}`)
  }
</script>

<Sheet bind:open wide title={entry?.title ?? ''} vtName={open ? 'set-card' : undefined}>
  {#if entry}
    <StartPanel {entry} withKey active={open} onstart={() => (open = false)}>
      {#snippet extra()}
        <div class="row">
          <Button icon="edit" onclick={edit}>Sửa</Button>
          <Button icon="copy" onclick={() => (shareOpen = true)}>Chia sẻ</Button>
        </div>
      {/snippet}
    </StartPanel>
  {/if}
</Sheet>
{#if ShareSheet}<ShareSheet {entry} bind:open={shareOpen} />{/if}

<style>
  .row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
</style>
