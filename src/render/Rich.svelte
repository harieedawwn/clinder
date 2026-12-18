<script lang="ts">
  // Renders untrusted content (markdown + math). The only place content goes through {@html}.
  import { mount, unmount, untrack } from 'svelte'
  import Embed from '../embeds/Embed.svelte'
  import { embedsOf, toHtml } from './rich.svelte'
  import { openPicture } from './lightbox'

  let {
    src,
    inline = false,
    kw = false,
    class: cls = '',
    el = $bindable(),
    onrender,
  }: {
    src: string
    inline?: boolean
    kw?: boolean
    class?: string
    el?: HTMLElement
    /** Called after the HTML is (re)placed in the DOM, e.g. once math has loaded. */
    onrender?: (el: HTMLElement) => void
  } = $props()

  const spans = $derived(embedsOf(src))
  const html = $derived(toHtml(src, { inline, kw }, spans))

  // Mount an embed renderer into each placeholder of this Rich (not of nested ones); unmount when the HTML changes.
  $effect(() => {
    void html
    const node = el
    if (!node || !spans.length) return
    const list = untrack(() => spans)
    const mounted = [...node.querySelectorAll<HTMLElement>('.embed[data-embed]')]
      .filter((t) => t.closest('.rich') === node && list[+t.dataset.embed!])
      .map((t) => mount(Embed, { target: t, props: { span: list[+t.dataset.embed!] } }))
    return () => mounted.forEach((m) => unmount(m))
  })

  $effect(() => {
    void html
    const node = el
    if (node && onrender) untrack(() => onrender(node))
  })
</script>

{#if inline}
  <span class="rich {cls}" bind:this={el} onclick={openPicture} onkeydown={openPicture} role="presentation">{@html html}</span>
{:else}
  <div class="rich md {cls}" bind:this={el} onclick={openPicture} onkeydown={openPicture} role="presentation">{@html html}</div>
{/if}
