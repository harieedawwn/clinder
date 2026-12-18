// Open a .zip (set text + pictures) or a dropped .txt + pictures: returns the set text with `@anh` lines. Lazy chunk.
import { joinImages } from '../core/images'
import { matchPictures, PIC_EXT } from '../core/zipmatch'
import { toast } from '../ui/toast.svelte'
import { compressImage } from './images'
import { readZip } from './zip'

interface Part { name: string; blob: Blob }
const TEXT = /\.(?:txt|md)$/i
const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' }

export const isZip = (f: File): boolean => /\.zip$/i.test(f.name) || f.type === 'application/zip' || f.type === 'application/x-zip-compressed'

async function partsOf(files: File[]): Promise<Part[]> {
  const out: Part[] = []
  for (const f of files) {
    if (!isZip(f)) { out.push({ name: f.name, blob: f }); continue }
    for (const e of await readZip(await f.arrayBuffer())) {
      const ext = e.name.split('.').pop()?.toLowerCase() ?? ''
      out.push({ name: e.name, blob: new Blob([e.data as BlobPart], { type: MIME[ext] ?? 'application/octet-stream' }) })
    }
  }
  return out
}

/** Text of the set with pictures attached, or null (with a toast) when nothing usable was found. */
export async function openPictureSet(files: File[]): Promise<string | null> {
  let parts: Part[]
  try {
    parts = await partsOf(files)
  } catch (e) {
    toast(e instanceof Error && e.message ? e.message : 'Không đọc được tệp .zip.')
    return null
  }
  const texts = parts.filter((p) => TEXT.test(p.name)).sort((a, b) => b.blob.size - a.blob.size)
  if (!texts.length) {
    toast('Không thấy tệp .txt hay .md chứa bộ câu hỏi.')
    return null
  }
  const pics = parts.filter((p) => PIC_EXT.test(p.name))
  const m = matchPictures(await texts[0].blob.text(), pics.map((p) => p.name))

  const images = new Map<number, string>()
  let failed = 0
  for (const [n, i] of m.assign) {
    try {
      images.set(n, await compressImage(pics[i].blob))
    } catch {
      failed++
    }
  }
  const notes: string[] = []
  if (texts.length > 1) notes.push(`có ${texts.length} tệp nội dung, đã lấy tệp lớn nhất`)
  if (m.unused.length) notes.push(`${m.unused.length} ảnh không được dùng (${m.unused.slice(0, 3).join(', ')}${m.unused.length > 3 ? '…' : ''})`)
  if (failed) notes.push(`${failed} ảnh không đọc được`)
  if (m.missing.length) notes.push(`thiếu ảnh: ${m.missing.slice(0, 3).join(', ')}`)
  if (notes.length) toast(`Đã mở. Lưu ý: ${notes.join('; ')}.`)
  return joinImages(m.text, images)
}
