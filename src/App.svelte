<script lang="ts">
  import type { Component } from 'svelte'
  import { fade } from 'svelte/transition'
  import { fullscreenKeys } from './lib/fullscreen.svelte'
  import { startPwa } from './lib/pwa'
  import { preloadSounds, unlockAudio } from './lib/sound'
  import { loadLibrary } from './state/library.svelte'
  import { router, viewTransitions } from './state/router.svelte'
  import { applySettings, motionReduced } from './state/settings.svelte'
  import Toast from './ui/Toast.svelte'
  import Home from './views/Home/Home.svelte'
  import FallbackSheet from './views/Share/FallbackSheet.svelte'
  import BackupSection from './views/Settings/BackupSection.svelte'
  import SettingsSheet from './views/Settings/SettingsSheet.svelte'
  import TopBar from './views/TopBar.svelte'

  applySettings()
  void loadLibrary()
  if (import.meta.env.PROD) startPwa()

  let settingsOpen = $state(false)
  let warmed = false

  function gesture() {
    unlockAudio()
    if (!warmed) {
      warmed = true
      preloadSounds()
    }
  }

  let Editor = $state<Component<{ id?: string }> | null>(null)
  $effect(() => {
    if ((router.route.name === 'new' || router.route.name === 'edit') && !Editor) void import('./views/Editor/Editor.svelte').then((m) => (Editor = m.default))
  })

  // Rarely-first views load on demand to keep the initial JS small.
  type Lazy = Component<any> | null // eslint-disable-line @typescript-eslint/no-explicit-any
  let Play = $state<Lazy>(null)
  let Result = $state<Lazy>(null)
  let Key = $state<Lazy>(null)
  let Read = $state<Lazy>(null)
  let Shared = $state<Lazy>(null)
  $effect(() => {
    const n = router.route.name
    if ((n === 'play' || n === 'review') && !Play) void import('./views/Play/Play.svelte').then((m) => (Play = m.default))
    else if (n === 'result' && !Result) void import('./views/Result/Result.svelte').then((m) => (Result = m.default))
    else if (n === 'key' && !Key) void import('./views/Key/Key.svelte').then((m) => (Key = m.default))
    else if (n === 'read' && !Read) void import('./views/Read/Read.svelte').then((m) => (Read = m.default))
    else if (n === 'shared' && !Shared) void import('./views/Shared/Shared.svelte').then((m) => (Shared = m.default))
  })

  let BlocksRun = $state<Component<{ id?: string }> | null>(null)
  $effect(() => {
    if ((router.route.name === 'lab-blocks' || router.route.name === 'blocks') && !BlocksRun) void import('./games/blocks/BlocksRun.svelte').then((m) => (BlocksRun = m.default))
  })

  let DigRun = $state<Component | null>(null)
  $effect(() => {
    if (router.route.name === 'lab-dig' && !DigRun) void import('./games/dig/DigRun.svelte').then((m) => (DigRun = m.default))
  })

</script>

<svelte:window onpointerdown={gesture} onkeydown={fullscreenKeys} />

<TopBar onsettings={() => (settingsOpen = true)} railed={router.route.name === 'home' || router.route.name === 'guide'} />

{#key router.route}
  <main in:fade={{ duration: viewTransitions || motionReduced() ? 0 : 220 }}>
    {#if router.route.name === 'home' || router.route.name === 'guide'}
      <Home onsettings={() => (settingsOpen = true)} />
    {:else if router.route.name === 'new' || router.route.name === 'edit'}
      {#if Editor}<Editor id={router.route.name === 'edit' ? router.route.id : undefined} />{/if}
    {:else if router.route.name === 'play' || router.route.name === 'review'}
      {#if Play}<Play id={router.route.id} review={router.route.name === 'review'} />{/if}
    {:else if router.route.name === 'key'}
      {#if Key}<Key id={router.route.id} paper={router.route.paper} />{/if}
    {:else if router.route.name === 'read'}
      {#if Read}<Read id={router.route.id} section={router.route.section} />{/if}
    {:else if router.route.name === 'lab-blocks'}
      {#if BlocksRun}<BlocksRun />{/if}
    {:else if router.route.name === 'lab-dig'}
      {#if DigRun}<DigRun />{/if}
    {:else if router.route.name === 'blocks'}
      {#if BlocksRun}{#key router.route.id}<BlocksRun id={router.route.id} />{/key}{/if}
    {:else if router.route.name === 'result'}
      {#if Result}<Result id={router.route.id} />{/if}
    {:else}
      {#if Shared}<Shared />{/if}
    {/if}
  </main>
{/key}

<SettingsSheet bind:open={settingsOpen}>
  {#snippet extra()}<BackupSection onclose={() => (settingsOpen = false)} />{/snippet}
</SettingsSheet>
<FallbackSheet />
<Toast />
