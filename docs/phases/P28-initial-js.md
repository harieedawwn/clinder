Status: DONE
Needs: P27
Touches: src/core/share.ts and its callers, src/core/parse.ts / src/core/embeds/index.ts (lazy parsers), vite.config.ts
Model: Sonnet 5.5 · medium — mechanical lazy-loading, measured by tests/e2e/bundle.mjs
Chain: no
Deploy: no · Screenshots: 0
Read: docs/ARCH.md "Bundle", P27 Log

## Why
P27 measured the real initial JS (entry + modulepreloaded chunks in dist/index.html): 103.4 KB gzip against a 90 KB budget
(entry alone 73.1 KB, svelte runtime chunk 25.8 KB). Earlier phases reported the entry only.

## Do
- Get `node tests/e2e/bundle.mjs` to print PASS for "initial JS incl. preloaded chunks" (≤ 90 KB).
- Candidates (from a source-map breakdown of the entry): `fflate` (only used by core/share.ts: make encode/decode lazy `import()`; callers become async),
  embed parsers geo/plot/bbt/expr/geoSolids (~35 KB source: register lazily, parse a `:::` block only when a set uses it),
  svelte/transition + easing, Challenge/Result/Read views if they are eagerly imported by the router.
- Keep `parse()` synchronous for the library list; embed errors stay warnings with line numbers.

## Done when
- [x] bundle.mjs: entry and total both ≤ 90 KB gzip; `npm run verify` and `npm run e2e` green.

## Log
- App.svelte: Play/Result/Challenge/Key/Read/Shared loaded via `import()` on route; SetSheet lazy-loads ShareSheet; sample.ts lazy-loads core/share (fflate leaves the initial graph).
- Result: entry 73.1 -> 40.2 KB, initial incl. preloaded 103.4 -> 87.7 KB gzip. parse() stays sync; embed parsers untouched (not needed).
- Gotcha: route views render nothing until their chunk resolves (brief blank on first visit).
