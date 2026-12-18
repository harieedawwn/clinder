// Shared helpers for the P27 end-to-end scripts: static server for dist/, a seeded set, console/overflow watchers.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
export const { chromium } = require('playwright')
export const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..')
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.txt': 'text/plain' }

export function serve(dir = join(ROOT, 'dist')) {
  const srv = createServer(async (req, res) => {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/clinder\//, '/')).replace(/^(\.\.[/\\])+/, '')
    try {
      const file = join(dir, p.endsWith('/') ? p + 'index.html' : p)
      const body = await readFile(file)
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' })
      res.end(body)
    } catch {
      if (!res.headersSent) res.writeHead(404)
      res.end('nf')
    }
  })
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ srv, url: `http://127.0.0.1:${srv.address().port}/clinder/` })))
}

/** n multiple-choice items; the right option always starts with "Đúng". Long Vietnamese text and a formula on purpose. */
export function mcqSource(n, extra = '') {
  let s = '# Bộ thử trò chơi — tiêu đề rất dài để kiểm tra tràn ngang trên màn hình hẹp: Sóng cơ, giao thoa và sóng dừng\n@subject: Vật lí\n\n## Phần I\n\n'
  for (let i = 1; i <= n; i++) {
    const at = i % 4
    const opts = ['Sai một', 'Sai hai', 'Sai ba', 'Sai bốn'].map((t, k) => `${k === at ? '+' : '-'} ${k === at ? 'Đúng' : t} ${i} với $\\lambda = \\dfrac{v}{f}$ và một đoạn chữ đủ dài để xuống dòng trong thẻ hẹp`)
    s += `--- mcq\nCâu ${i}: Một sóng cơ lan truyền trong môi trường đàn hồi với bước sóng $\\lambda = vT$, hỏi đại lượng nào sau đây không đổi khi sóng đổi môi trường?\n${opts.join('\n')}\n?? Giải thích ${i}.\n\n`
  }
  return s + extra
}

export async function seed(page, base, id, source) {
  await page.goto(base)
  await page.evaluate(async ({ id, source }) => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('keyval-store')
      r.onupgradeneeded = () => r.result.createObjectStore('keyval')
      r.onsuccess = () => ok(r.result)
      r.onerror = () => no(r.error)
    })
    const put = (k, v) => new Promise((ok) => { const t = db.transaction('keyval', 'readwrite'); t.objectStore('keyval').put(v, k); t.oncomplete = ok })
    const now = Date.now()
    await put(`set:${id}`, { id, title: source.split('\n')[0].slice(2), source, createdAt: now, updatedAt: now })
    await put('sets:index', [{ id, title: source.split('\n')[0].slice(2), count: 12, updatedAt: now }])
    db.close()
  }, { id, source })
}

export function watch(page, errors) {
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message} ${(e.stack || "").split("\n").slice(0, 4).join(" <- ")}`))
}

export const overflow = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))

let failed = 0
export function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + detail}`)
  if (!ok) failed++
}
export const failures = () => failed
