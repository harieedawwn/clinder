// Picture intake (lazy chunk, docs/spec/images.md): decode, shrink, re-encode to WebP/JPEG (strips EXIF), return a data URL.
export const TARGET_BYTES = 150_000

const approxBytes = (dataUrl: string): number => Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4)

async function encode(bmp: ImageBitmap, side: number, quality: number): Promise<string> {
  const k = Math.min(1, side / Math.max(bmp.width, bmp.height))
  const w = Math.max(1, Math.round(bmp.width * k))
  const h = Math.max(1, Math.round(bmp.height * k))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.drawImage(bmp, 0, 0, w, h)
  const blob = async (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality))
  let out = await blob('image/webp')
  if (!out || out.type !== 'image/webp') out = await blob('image/jpeg') // old Safari cannot encode WebP
  if (!out) throw new Error('encode')
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => rej(r.error)
    r.readAsDataURL(out)
  })
}

/** Longest side ≤ 1280, WebP q0.8; if over the target, q0.6, then 1024 px. Throws if the file is not a readable picture. */
export async function compressImage(file: Blob, opts: { side?: number; quality?: number } = {}): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    const steps: [number, number][] = opts.side
      ? [[opts.side, opts.quality ?? 0.6]]
      : [[1280, 0.8], [1280, 0.6], [1024, 0.6], [900, 0.5]]
    let url = ''
    for (const [side, q] of steps) {
      url = await encode(bmp, side, q)
      if (approxBytes(url) <= TARGET_BYTES) break
    }
    return url
  } finally {
    bmp.close()
  }
}

/** Re-compress an existing data URL smaller (shared copy when the link payload is too big). */
export async function shrinkDataUrl(dataUrl: string, side = 1024, quality = 0.6): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob()
  return compressImage(blob, { side, quality })
}
