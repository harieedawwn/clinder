// P27: images (P23): attach in the editor → saved with the set → plays with the picture → standalone HTML shows it offline.
import { chromium, serve, watch, overflow, check, failures, ROOT } from './lib.mjs'
import { injectSource } from '../../src/core/export.ts'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'

const { srv, url } = await serve()
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, serviceWorkers: 'block', hasTouch: true, isMobile: true })
const page = await ctx.newPage()
const errors = []
watch(page, errors)
const dir = await mkdtemp(join(tmpdir(), 'clinder-img-'))

// a real, large-ish picture
const dataUrl = await page.evaluate(() => {
  const c = document.createElement('canvas')
  c.width = 1600; c.height = 1200
  const g = c.getContext('2d')
  const grd = g.createLinearGradient(0, 0, 1600, 1200)
  grd.addColorStop(0, '#e0b030'); grd.addColorStop(1, '#3060c0')
  g.fillStyle = grd; g.fillRect(0, 0, 1600, 1200)
  g.fillStyle = '#fff'; g.font = '200px sans-serif'; g.fillText('HÌNH 1', 300, 650)
  return c.toDataURL('image/png')
})
const png = join(dir, 'hinh.png')
await writeFile(png, Buffer.from(dataUrl.split(',')[1], 'base64'))

const source = '# Bộ có ảnh\n@subject: Vật lí\n\n--- mcq\nQuan sát hình dưới đây ![Hình 1](anh:1) và chọn đáp án đúng.\n- Sai\n+ Đúng\n?? Giải thích.\n'
await page.goto(`${url}#/new`)
await page.getByRole('textbox', { name: 'Nội dung bộ câu hỏi' }).fill(source)
const chooser = page.waitForEvent('filechooser')
await page.locator('.tile.miss').first().click()
await (await chooser).setFiles(png)
await page.waitForTimeout(1500)
const use = page.getByRole('button', { name: 'Dùng cả ảnh' })
if (await use.isVisible().catch(() => false)) await use.click()
await page.waitForTimeout(800)
check('attached picture shows as a tile (no base64 in the textbox)', !(await page.getByRole('textbox', { name: 'Nội dung bộ câu hỏi' }).inputValue()).includes('base64'))
await page.getByRole('button', { name: 'Lưu' }).first().click()
await page.waitForTimeout(1200)

const saved = await page.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const idx = await new Promise((ok) => { const q = db.transaction('keyval').objectStore('keyval').get('sets:index'); q.onsuccess = () => ok(q.result) })
  const id = idx?.[0]?.id
  const rec = id && await new Promise((ok) => { const q = db.transaction('keyval').objectStore('keyval').get(`set:${id}`); q.onsuccess = () => ok(q.result) })
  return { id, source: rec?.source ?? '' }
})
const m = saved.source.match(/^@anh 1: (data:image\/(?:webp|jpeg|png);base64,\S+)$/m)
check('saved source carries one @anh line (webp/jpeg/png)', !!m && saved.source.includes('](anh:1)'), saved.source.slice(0, 120))
check('picture was shrunk (< 400 KB of text)', !!m && m[1].length < 400_000, String(m?.[1].length))

// play: the picture renders and is decoded
await page.goto(`${url}#/play/${saved.id}`)
await page.waitForTimeout(900)
await page.locator('main img, article img, .prompt img').first().waitFor({ timeout: 5000 })
await page.waitForTimeout(500)
const shown = await page.evaluate(() => [...document.querySelectorAll('main img, article img, .prompt img')].some((i) => i.naturalWidth > 0))
check('play screen shows the picture', shown)
const o = await overflow(page)
check('no horizontal scroll with picture (360px)', o.sw <= o.cw, JSON.stringify(o))

// fresh context (someone who received the set as a file): standalone HTML, offline, file://
const tpl = await readFile(join(ROOT, 'dist-player', 'player.html'), 'utf8')
const html = injectSource(tpl, saved.source, 'Bộ có ảnh')
const file = join(dir, 'bo.html')
await writeFile(file, html)
const ctx2 = await browser.newContext({ viewport: { width: 360, height: 780 }, offline: true, serviceWorkers: 'block' })
const p2 = await ctx2.newPage()
const e2 = []
watch(p2, e2)
await p2.goto('file://' + file)
await p2.waitForTimeout(1500)
await p2.getByRole('button', { name: 'Bắt đầu' }).click()
await p2.waitForTimeout(900)
await p2.locator('main img, article img, .prompt img').first().waitFor({ timeout: 8000 }).catch(() => {})
await p2.waitForTimeout(500)
const shown2 = await p2.evaluate(() => [...document.querySelectorAll('main img, article img, .prompt img')].filter((i) => i.naturalWidth > 0).length)
check('HTML export shows the picture offline in a fresh context', shown2 > 0, (await p2.locator('body').innerText()).slice(0, 160))
check('HTML export: no console errors', e2.length === 0, e2.join(' | '))

// zip path (P29): set text + two pictures (one by file name, one by number) → both show in the editor and survive save
function makeZip(files) {
  const parts = [], cd = []
  let off = 0
  for (const f of files) {
    const name = Buffer.from(f.name), body = deflateRawSync(f.data)
    const h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(f.data.length, 22); h.writeUInt16LE(name.length, 26)
    parts.push(h, name, body)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42)
    cd.push(c, name)
    off += 30 + name.length + body.length
  }
  const cdb = Buffer.concat(cd), e = Buffer.alloc(22)
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16)
  return Buffer.concat([...parts, cdb, e])
}
const pngBuf = Buffer.from(dataUrl.split(',')[1], 'base64')
const zsrc = '# Bộ zip\n@subject: Vật lí\n\n--- mcq\nHình A ![Hình 3.2](anh:Hinh-3-2.PNG) và hình B ![B](anh:2)\n- Sai\n+ Đúng\n?? Vì sao.\n'
const zip = join(dir, 'bo.zip')
await writeFile(zip, makeZip([
  { name: 'bo.txt', data: Buffer.from(zsrc) },
  { name: 'anh/hinh-3-2.png', data: pngBuf },
  { name: 'anh/hinh_02.png', data: pngBuf },
  { name: '__MACOSX/._bo.txt', data: Buffer.from('x') },
]))
await page.goto(`${url}#/new`)
const zc = page.waitForEvent('filechooser')
await page.getByRole('button', { name: 'Mở tệp .zip' }).click()
await (await zc).setFiles(zip)
await page.waitForTimeout(2500)
const ta = await page.getByRole('textbox', { name: 'Nội dung bộ câu hỏi' }).inputValue()
check('zip: references rewritten to anh:N, no base64 in the textbox', /\(anh:1\)/.test(ta) && /\(anh:2\)/.test(ta) && !ta.includes('base64'), ta.slice(0, 200))
check('zip: no missing-picture tiles', (await page.locator('.tile.miss').count()) === 0)
await page.getByRole('button', { name: 'Lưu' }).first().click()
await page.waitForTimeout(1200)
const zs = await page.evaluate(async () => {
  const db = await new Promise((ok) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => ok(r.result) })
  const idx = await new Promise((ok) => { const q = db.transaction('keyval').objectStore('keyval').get('sets:index'); q.onsuccess = () => ok(q.result) })
  const rec = await new Promise((ok) => { const q = db.transaction('keyval').objectStore('keyval').get(`set:${idx.find((x) => x.title === 'Bộ zip')?.id}`); q.onsuccess = () => ok(q.result) })
  return rec?.source ?? ''
})
check('zip: saved source carries @anh 1 and @anh 2', /^@anh 1: data:image/m.test(zs) && /^@anh 2: data:image/m.test(zs))

check('no console errors', errors.length === 0, errors.join(' | '))
await browser.close()
srv.close()
console.log(failures() ? `\n${failures()} FAILED` : '\nimages passed')
process.exit(failures() ? 1 : 0)
