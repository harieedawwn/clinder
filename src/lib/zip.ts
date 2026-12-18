// Minimal ZIP reader on platform APIs (central directory + DecompressionStream). Lazy-loaded; no dependency.
export const ZIP_LIMITS = { entry: 20_000_000, total: 60_000_000, count: 200 }

export interface ZipEntry { name: string; data: Uint8Array }
export class ZipError extends Error {}

const SKIP = (name: string): boolean => {
  if (name.endsWith('/')) return true
  const parts = name.split('/')
  return parts[0] === '__MACOSX' || parts.some((p) => p.startsWith('.'))
}

async function inflate(raw: Uint8Array, max: number): Promise<Uint8Array> {
  const stream = new Blob([raw as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > max) {
      void reader.cancel()
      throw new ZipError('Tệp trong .zip quá lớn.')
    }
    chunks.push(value)
  }
  const out = new Uint8Array(size)
  let at = 0
  for (const c of chunks) { out.set(c, at); at += c.length }
  return out
}

/** Reads every file entry. Folders, `__MACOSX/` and dotfiles are skipped; `..`/absolute paths, zip64 and encryption are rejected. */
export async function readZip(buf: ArrayBuffer, limits = ZIP_LIMITS): Promise<ZipEntry[]> {
  const u8 = new Uint8Array(buf)
  const dv = new DataView(buf)
  let eocd = -1
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 22 - 65535); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new ZipError('Không đọc được tệp .zip.')
  const count = dv.getUint16(eocd + 10, true)
  let p = dv.getUint32(eocd + 16, true)
  if (count === 0xffff || p === 0xffffffff) throw new ZipError('Tệp .zip quá lớn hoặc dùng định dạng zip64.')
  if (count > limits.count) throw new ZipError(`Tệp .zip có quá nhiều tệp con (tối đa ${limits.count}).`)

  const dec = new TextDecoder()
  const out: ZipEntry[] = []
  let total = 0
  for (let k = 0; k < count; k++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) throw new ZipError('Không đọc được tệp .zip.')
    const flags = dv.getUint16(p + 8, true)
    const method = dv.getUint16(p + 10, true)
    const csize = dv.getUint32(p + 20, true)
    const usize = dv.getUint32(p + 24, true)
    const nlen = dv.getUint16(p + 28, true)
    const elen = dv.getUint16(p + 30, true)
    const clen = dv.getUint16(p + 32, true)
    const local = dv.getUint32(p + 42, true)
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen)).replace(/\\/g, '/')
    p += 46 + nlen + elen + clen

    if (name.startsWith('/') || /^[A-Za-z]:/.test(name) || name.split('/').includes('..')) throw new ZipError('Tệp .zip có đường dẫn không an toàn.')
    if (SKIP(name)) continue
    if (flags & 1) throw new ZipError('Tệp .zip có mật khẩu, chưa mở được.')
    if (usize > limits.entry) throw new ZipError('Tệp trong .zip quá lớn.')
    total += usize
    if (total > limits.total) throw new ZipError('Tệp .zip quá lớn.')
    if (local + 30 > u8.length || dv.getUint32(local, true) !== 0x04034b50) throw new ZipError('Không đọc được tệp .zip.')
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true)
    const raw = u8.subarray(start, start + csize)
    if (raw.length !== csize) throw new ZipError('Không đọc được tệp .zip.')
    if (method === 0) out.push({ name, data: raw.slice() })
    else if (method === 8) out.push({ name, data: await inflate(raw, limits.entry) })
    else throw new ZipError('Tệp .zip dùng kiểu nén chưa hỗ trợ.')
  }
  return out
}
