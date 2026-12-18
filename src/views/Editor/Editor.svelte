<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { hasErrors, isError } from '../../core/issues'
  import { cropText, refNumbers, refsIn, setCrop, type Crop } from '../../core/images'
  import { cleanPart, parse } from '../../core/parse'
  import { pickFile, readClipboard } from '../../lib/clipboard'
  import { ingestText, openFileInto, openFilesInto, pickZip } from '../../lib/ingest'
  import { getSet, saveSet } from '../../state/library.svelte'
  import { go, leaveGuard } from '../../state/router.svelte'
  import { draft, library_ui } from '../../state/session.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard, { type CardTab } from '../../ui/IndexCard.svelte'
  import Sheet from '../../ui/Sheet.svelte'
  import { toast } from '../../ui/toast.svelte'
  import IssuesPanel from './IssuesPanel.svelte'
  import Preview from './Preview.svelte'
  import SourceBox from './SourceBox.svelte'
  import CropSheet from './CropSheet.svelte'
  import PicStrip from './PicStrip.svelte'
  import { addPicture, freeNumber, joinDoc, splitDoc } from './pics.svelte'
  import { imageFromClipboard, pickImage } from '../../lib/clipboard'

  let { id }: { id?: string } = $props()

  const wideQuery = matchMedia('(min-width: 900px)')
  let wide = $state(wideQuery.matches)

  const first = splitDoc(draft.text)
  let source = $state(first.text)
  let pics = $state(first.images)
  let initial = joinDoc(first)
  const full = $derived(joinDoc({ text: source, images: pics }))
  const missing = $derived(refNumbers(source).filter((n) => !pics.has(n)))
  let cropFor = $state<{ n: number; k: number } | null>(null)
  let cropOpen = $state(false)
  let ready = $state(untrack(() => !id))
  let tab = $state<'src' | 'view'>('src')
  let box = $state<HTMLTextAreaElement>()
  let result = $state(untrack(() => parse(joinDoc(first))))
  let saving = $state(false)
  let leaveOpen = $state(false)
  let pendingTarget = ''
  let dragging = $state(false)

  draft.text = ''

  const dirty = $derived(full !== initial)
  const errors = $derived(hasErrors(result.issues))
  const flagged = $derived(new Set(result.issues.filter(isError).map((i) => i.line)))
  const canSave = $derived(source.trim() !== '' && !errors && !saving)
  const cropUrl = $derived(cropFor ? (pics.get(cropFor.n) ?? '') : '')
  const cropNow = $derived.by(() => {
    if (!cropFor) return null
    return refsIn(source).filter((r) => r.n === cropFor!.n)[cropFor.k]?.crop ?? null
  })

  onMount(() => {
    const onWide = () => (wide = wideQuery.matches)
    wideQuery.addEventListener('change', onWide)
    if (id) {
      void getSet(id).then((rec) => {
        if (!rec) {
          toast('Không tìm thấy bộ câu hỏi này.')
          go('/')
          return
        }
        const d = splitDoc(rec.source)
        source = d.text
        pics = d.images
        initial = joinDoc(d)
        result = parse(initial)
        ready = true
      })
    }
    leaveGuard.check = (target) => {
      if (!dirty) return false
      pendingTarget = target.replace(/^#/, '')
      leaveOpen = true
      return true
    }
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault()
    }
    addEventListener('beforeunload', warn)
    return () => {
      wideQuery.removeEventListener('change', onWide)
      leaveGuard.check = null
      removeEventListener('beforeunload', warn)
    }
  })

  // Debounced live check.
  $effect(() => {
    const s = full
    const t = setTimeout(() => (result = parse(s)), 250)
    return () => clearTimeout(t)
  })

  function jump(line: number) {
    tab = 'src'
    void tick().then(() => {
      if (!box) return
      const lines = source.split('\n')
      const n = Math.min(Math.max(line, 1), lines.length)
      const start = lines.slice(0, n - 1).reduce((a, l) => a + l.length + 1, 0)
      box.focus({ preventScroll: true })
      box.setSelectionRange(start, start + lines[n - 1].length)
      const lh = parseFloat(getComputedStyle(box).lineHeight) || 21
      box.scrollTop = Math.max(0, (n - 3) * lh)
    })
  }

  async function apply(text: string | null) {
    if (text !== null) {
      const d = splitDoc(text)
      source = d.text
      pics = new Map([...pics, ...d.images])
      tab = 'src'
    }
  }

  /** Store a picture under `n`; with `insert`, also puts `![](anh:n)` at the cursor. */
  async function putPicture(n: number, file: Blob, insert = false) {
    const next = await addPicture(pics, n, file)
    if (!next) return void toast('Không đọc được ảnh này. Hãy chọn ảnh JPEG, PNG hoặc WebP.')
    pics = next
    if (!insert) return
    const at = box?.selectionStart ?? source.length
    const ref = `![](anh:${n})`
    source = source.slice(0, at) + (at > 0 && source[at - 1] !== '\n' ? '\n' : '') + ref + '\n' + source.slice(at)
    tab = 'src'
  }

  async function addNew(file?: Blob | null) {
    const f = file ?? (await pickImage())
    if (f) await putPicture(freeNumber({ text: source, images: pics }), f, true)
  }

  function removePicture(n: number) {
    const next = new Map(pics)
    next.delete(n)
    pics = next
  }

  function openCrop(n: number, k = 0) {
    if (!refsIn(source).some((r) => r.n === n)) return void toast('Chưa có câu nào dùng ảnh này.')
    cropFor = { n, k }
    cropOpen = true
  }

  function saveCrop(c: Crop | null) {
    if (cropFor) source = setCrop(source, cropFor.n, cropFor.k, c)
  }

  /** Tap a picture in the preview → crop frame for that exact reference. */
  function previewTap(e: MouseEvent) {
    const pic = (e.target as HTMLElement).closest<HTMLElement>('.pic[data-n]')
    if (!pic) return
    e.stopPropagation()
    e.preventDefault()
    const n = +pic.dataset.n!
    const want = pic.dataset.crop ?? ''
    const k = Math.max(0, refsIn(source).filter((r) => r.n === n).findIndex((r) => (r.crop ? cropText(r.crop) : '') === want))
    openCrop(n, k)
  }

  function onpaste(e: ClipboardEvent) {
    const f = imageFromClipboard(e)
    if (!f) return
    e.preventDefault()
    void addNew(f)
  }

  async function paste() {
    const t = await readClipboard()
    if (t) await apply(await ingestText(t))
    else {
      tab = 'src'
      box?.focus()
      toast('Không đọc được bộ nhớ tạm. Hãy nhấn giữ trong ô rồi chọn Dán.')
    }
  }

  async function pasteMore() {
    const t = await readClipboard()
    const part = t ? await ingestText(t) : null
    if (part === null || !part.trim()) {
      if (!t) toast('Không đọc được bộ nhớ tạm. Hãy nhấn giữ trong ô rồi chọn Dán.')
      return
    }
    const d = splitDoc(cleanPart(part))
    source = `${source.replace(/\s+$/, '')}\n\n${d.text}`
    pics = new Map([...pics, ...d.images])
    tab = 'src'
    toast('Đã dán nối phần tiếp')
  }

  const openFile = async () => apply(await openFileInto(await pickFile()))
  const openZip = async () => {
    const f = await pickZip()
    if (f) await apply(await openFilesInto([f]))
  }

  async function drop(e: DragEvent) {
    e.preventDefault()
    dragging = false
    const files = [...(e.dataTransfer?.files ?? [])]
    const f = files[0] ?? null
    if (files.length === 1 && f?.type.startsWith('image/')) return void (await addNew(f))
    await apply(await openFilesInto(files))
  }

  async function save() {
    saving = true
    try {
      const sid = await saveSet(full, id)
      initial = full
      library_ui.openId = sid
      toast('Đã lưu')
      go('/')
    } catch {
      toast('Không lưu được. Hãy thử lại hoặc giải phóng bộ nhớ trình duyệt.')
    } finally {
      saving = false
    }
  }

  function leave() {
    leaveGuard.check = null
    leaveOpen = false
    go(pendingTarget || '/')
  }

  const back = () => go('/')

  function tabsFor(which: 'src' | 'view'): CardTab[] {
    const label = which === 'src' ? 'Nội dung' : 'Xem trước'
    // Desktop: both cards are visible, tabs are plain labels. Phone: tabs switch the pane.
    if (wide) return [{ label, active: true }]
    return (['src', 'view'] as const).map((k) => ({
      label: k === 'src' ? 'Nội dung' : 'Xem trước', active: tab === k, onclick: () => (tab = k),
    }))
  }
</script>

<svelte:window
  {onpaste}
  ondragover={(e) => {
    if (e.dataTransfer?.types.includes('Files')) {
      e.preventDefault()
      dragging = true
    }
  }}
  ondragleave={(e) => {
    if (!e.relatedTarget) dragging = false
  }}
  ondrop={drop}
/>

<section class="ed" class:dragging>
  <div class="bar">
    <Button variant="quiet" icon="back" onclick={back}>Thư viện</Button>
    <div class="tools">
      <Button icon="paste" onclick={paste}>Dán nội dung</Button>
      {#if source.trim()}<Button icon="paste" onclick={pasteMore}>Dán phần tiếp</Button>{/if}
      <Button icon="image" onclick={() => addNew()}>Thêm ảnh</Button>
      <Button icon="file" onclick={openFile}>Mở tệp</Button>
      <Button variant="quiet" icon="file" onclick={openZip}>Mở tệp .zip</Button>
      <Button variant="primary" icon="check" disabled={!canSave} onclick={save}>Lưu</Button>
    </div>
  </div>

  {#if ready}
    <div class="main">
      <div class="left" class:hide={!wide && tab !== 'src'}>
        <IndexCard class="pane" plain tabs={tabsFor('src')}>
          <SourceBox bind:value={source} {flagged} bind:el={box} />
        </IndexCard>
        <PicStrip {missing} images={pics} onpick={(n, f) => putPicture(n, f)} onremove={removePicture} oncrop={(n) => openCrop(n)} />
        <IssuesPanel issues={result.issues} source={full} onjump={jump} />
      </div>
      <div class="right" class:hide={!wide && tab !== 'view'}>
        <IndexCard class="pane" plain tabs={tabsFor('view')}>
          <div class="scroll" onclickcapture={previewTap} role="presentation">
            {#if result.set.items.length}
              <Preview set={result.set} />
            {:else}
              <p class="empty">Chưa có câu hỏi nào để xem.</p>
            {/if}
          </div>
        </IndexCard>
      </div>
    </div>
  {/if}
</section>

<CropSheet bind:open={cropOpen} url={cropUrl} crop={cropNow} onsave={saveCrop} />

<Sheet bind:open={leaveOpen} title="Rời khỏi trang này?">
  <div class="leave">
    <p>Nội dung chưa lưu sẽ mất.</p>
    <Button variant="primary" onclick={() => (leaveOpen = false)}>Ở lại</Button>
    <Button onclick={leave}>Rời đi</Button>
  </div>
</Sheet>

<style>
  .ed {
    display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 1400px; margin: 0 auto;
    padding: 8px max(16px, var(--safe-r)) calc(16px + var(--safe-b)) max(16px, var(--safe-l));
    height: calc(100dvh - 56px - var(--safe-t)); min-height: 420px;
  }
  .ed.dragging { outline: 2px dashed var(--accent); outline-offset: -8px; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .tools { display: flex; gap: 8px; flex-wrap: wrap; }
  .main { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .left { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto auto; gap: 12px; min-height: 0; }
  .right { display: grid; grid-template-columns: minmax(0, 1fr); min-height: 0; }
  .main :global(.pane) { margin-top: 30px; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); }
  .main :global(.pane > .body) { padding: 12px; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); }
  .scroll { overflow-y: auto; overscroll-behavior: contain; min-height: 0; padding: 4px 8px; }
  .hide { display: none; }
  .empty { color: var(--muted); }
  .leave { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  @media (min-width: 900px) {
    .main { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  }
  @media (max-width: 480px) { .tools :global(.btn) { padding: 0 12px; } }
</style>
