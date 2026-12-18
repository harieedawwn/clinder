import { describe, expect, it } from 'vitest'
import { readZip, ZIP_LIMITS } from './zip'

interface F { name: string; data: Uint8Array; stored?: boolean }
const enc = new TextEncoder()
const B = (s: string) => enc.encode(s)
async function deflate(d: Uint8Array): Promise<Uint8Array> {
  const out = new Blob([d as BlobPart]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(out).arrayBuffer())
}
const cat = (xs: Uint8Array[]): Uint8Array => {
  const o = new Uint8Array(xs.reduce((n, x) => n + x.length, 0))
  let at = 0
  for (const x of xs) { o.set(x, at); at += x.length }
  return o
}
async function makeZip(files: F[]): Promise<ArrayBuffer> {
  const parts: Uint8Array[] = []
  const cd: Uint8Array[] = []
  let off = 0
  for (const f of files) {
    const name = B(f.name)
    const body = f.stored ? f.data : await deflate(f.data)
    const h = new Uint8Array(30), hv = new DataView(h.buffer)
    hv.setUint32(0, 0x04034b50, true); hv.setUint16(8, f.stored ? 0 : 8, true)
    hv.setUint32(18, body.length, true); hv.setUint32(22, f.data.length, true); hv.setUint16(26, name.length, true)
    parts.push(h, name, body)
    const c = new Uint8Array(46), cv = new DataView(c.buffer)
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(10, f.stored ? 0 : 8, true)
    cv.setUint32(20, body.length, true); cv.setUint32(24, f.data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, off, true)
    cd.push(c, name)
    off += 30 + name.length + body.length
  }
  const cdBuf = cat(cd)
  const e = new Uint8Array(22), ev = new DataView(e.buffer)
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true)
  ev.setUint32(12, cdBuf.length, true); ev.setUint32(16, off, true)
  return cat([...parts, cdBuf, e]).buffer as ArrayBuffer
}

describe('readZip', () => {
  it('reads stored and deflated entries, incl. nested folders', async () => {
    const out = await readZip(await makeZip([
      { name: 'bo.txt', data: B('xin chào '.repeat(50)) },
      { name: 'anh/hinh-1.png', data: B('PNGDATA'), stored: true },
    ]))
    expect(out.map((e) => e.name)).toEqual(['bo.txt', 'anh/hinh-1.png'])
    expect(new TextDecoder().decode(out[0].data)).toBe('xin chào '.repeat(50))
    expect(new TextDecoder().decode(out[1].data)).toBe('PNGDATA')
  })
  it('skips __MACOSX, dotfiles and folders', async () => {
    const out = await readZip(await makeZip([
      { name: '__MACOSX/._a.png', data: B('x') }, { name: '.DS_Store', data: B('x') },
      { name: 'dir/', data: B('') }, { name: 'a.png', data: B('ok') },
    ]))
    expect(out.map((e) => e.name)).toEqual(['a.png'])
  })
  it('rejects unsafe paths, garbage and caps', async () => {
    await expect(readZip(await makeZip([{ name: '../x.png', data: B('x') }]))).rejects.toThrow()
    await expect(readZip(new Uint8Array(40).buffer)).rejects.toThrow()
    await expect(readZip(await makeZip([{ name: 'a.png', data: B('x'.repeat(100)) }]), { ...ZIP_LIMITS, entry: 50 })).rejects.toThrow()
    await expect(readZip(await makeZip([{ name: 'a', data: B('x') }, { name: 'b', data: B('x') }]), { ...ZIP_LIMITS, count: 1 })).rejects.toThrow()
    await expect(readZip(await makeZip([{ name: 'a', data: B('xxxx') }, { name: 'b', data: B('xxxx') }]), { ...ZIP_LIMITS, total: 6 })).rejects.toThrow()
  })
})
