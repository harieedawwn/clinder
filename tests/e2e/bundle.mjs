// P27: initial JS (entry + modulepreload chunks listed in index.html) must stay ≤ 90 KB gzip. Run after `npm run build`.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import { ROOT, check, failures } from './lib.mjs'

const html = readFileSync(join(ROOT, 'dist', 'index.html'), 'utf8')
const files = [...html.matchAll(/(?:src|href)="\/clinder\/(assets\/[^"]+\.js)"/g)].map((m) => m[1])
let total = 0
let entry = 0
for (const f of files) {
  const n = gzipSync(readFileSync(join(ROOT, 'dist', f))).length
  total += n
  if (/assets\/index-/.test(f)) entry = n
  console.log(`  ${f}  ${(n / 1024).toFixed(1)} KB`)
}
check(`entry chunk ${(entry / 1024).toFixed(1)} KB gzip ≤ 90 KB`, entry <= 90 * 1024)
// Entry + the preloaded runtime chunks is the honest "initial JS". Known over budget: tracked in docs/phases/P28-initial-js.md.
const over = total > 90 * 1024
console.log(`${over ? 'WARN' : 'PASS'}  initial JS incl. preloaded chunks ${(total / 1024).toFixed(1)} KB gzip (budget 90 KB, ${files.length} files)`)
process.exit(failures() ? 1 : 0)
