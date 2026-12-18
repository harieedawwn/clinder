Status: TODO
Needs: -
Touches: src/lib/zip.ts (new), src/lib/ingest.ts, src/views/Home/** (file picker/drop only), src/views/Editor/** (file picker/drop only), public/clinder-guide.md (Ảnh section), src/core/*.test.ts, tests/e2e/images.mjs
Model: Sonnet 5.5 · medium — small, fully specified, testable
Chain: no
Deploy: yes · Screenshots: ≤2 as 1 contact sheet
Read: docs/spec/images.md, P23 Log

## Why
AIs that can run code (ChatGPT, Claude, Gemini with code) can crop the figures from a PDF/photo themselves and hand back ONE .zip: the set text + the cropped pictures. Opening that zip should give a finished set with pictures, no manual attaching.

## Do
- `src/lib/zip.ts`: minimal ZIP reader on platform APIs (central directory parse + `DecompressionStream('deflate-raw')`, stored entries too). No dependency. Lazy-loaded. Reject entries > 20 MB, total > 60 MB, > 200 entries, paths with `..`; ignore `__MACOSX/` and dotfiles.
- Zip contents: exactly one `.txt`/`.md` = the set (if several, the largest; warn). Pictures (jpg/jpeg/png/webp/gif first frame) map to `anh:N` by file name: a number in the name (`1.png`, `anh-2.jpg`, `hinh_03.webp`) = N; unnumbered pictures fill the missing N in name order. Each goes through the existing compression and becomes an `@anh N` line. Unreferenced pictures: warning, dropped. Referenced but missing: the normal "Ảnh N" tiles.
- Accept .zip everywhere a .txt is accepted (Mở tệp button label "Mở tệp", picker accept, drag & drop on Home and Editor). Also accept dropping several image files + one .txt together (same mapping rules).
- Guide, Ảnh section, one short paragraph: if you can create files, crop the needed figures yourself, name them 1.png, 2.png… in reference order, and return one .zip with the set text file + pictures; then references need no `@crop`. Keep the existing no-code path.

## Done when
- [ ] Unit tests: zip reader (stored + deflate, macOS zip with __MACOSX, bad path rejected, size caps), name→number mapping incl. unnumbered fill and conflicts.
- [ ] e2e: open a zip made by a script (text + 2 pictures) → set shows both pictures; HTML export still shows them.
- [ ] Initial JS unchanged (zip code lazy); `npm run verify` passes.

## Log
