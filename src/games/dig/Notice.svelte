<script lang="ts">
  // What just turned up: a cổ vật, a fossil, a finished việc phụ. One line or two, gone on its own.
  export interface Note {
    title: string
    text?: string
    picture?: string
  }

  let { notes, ondone }: { notes: Note[]; ondone: () => void } = $props()
  const note = $derived(notes[0])

  $effect(() => {
    if (!note) return
    const t = setTimeout(ondone, note.text ? 3400 : 2200)
    return () => clearTimeout(t)
  })
</script>

<div class="notice" role="status">
  {#if note}
    {#key note}
      <button onclick={ondone}>
        {#if note.picture}<img src={note.picture} alt="" width="56" height="56" />{/if}
        <span><strong>{note.title}</strong>{#if note.text}<span>{note.text}</span>{/if}</span>
      </button>
    {/key}
  {/if}
</div>

<style>
  .notice { position: absolute; left: 12px; right: 12px; bottom: calc(clamp(92px, 16%, 124px) + 76px); display: grid; grid-template-columns: minmax(0, 1fr); justify-items: center; pointer-events: none; }
  button { pointer-events: auto; display: flex; align-items: center; gap: 12px; max-width: min(100%, 420px); min-width: 0; min-height: 48px; padding: 8px 16px 8px 12px; text-align: left; border-radius: var(--r-card); background: #342a52; color: #f4ecff; border: 1px solid #ffc247; box-shadow: var(--float); animation: rise 260ms var(--ease-out); }
  button > span { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; line-height: 1.45; }
  strong { font-weight: 600; overflow-wrap: anywhere; }
  span > span { font-size: var(--fs-sm); color: #cfc4e8; overflow-wrap: anywhere; }
  img { flex: none; width: 56px; height: 56px; }
  @keyframes rise { from { opacity: 0; transform: translateY(14px); } }
  @media (min-width: 900px) { .notice { right: calc(var(--dock) + 12px); bottom: 24px; } }
  @media (prefers-reduced-motion: reduce) { button { animation: none; } }
  :global([data-motion='reduce']) button { animation: none; }
</style>
