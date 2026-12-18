Status: DONE
Needs: -
Touches: src/core/parse.ts, src/core/types.ts, src/core/issues.ts, src/core/share.ts, src/render/**, src/lib/images.ts (new), src/lib/cloud.ts, src/views/Editor/**, src/views/Home/** (paste flow only), src/views/Share/**, src/state/library.svelte.ts, public/clinder-guide.md, src/core/*.test.ts, docs/FORMAT.md
Model: Sonnet 5.5 · medium — precise spec, all core logic unit-testable; the only UI is small panels using existing components
Chain: no
Deploy: no · Screenshots: ≤3 (paste panel, editor strip, cropped picture in a question at 360px), viewed as 1 contact sheet
Read: docs/spec/images.md, docs/FORMAT.md (markdown subset + share codec sections)

## Do
Implement docs/spec/images.md end to end. Keep the compression code in a lazily imported module (initial JS budget is ~87/90 KB gzip).
Update docs/FORMAT.md with the `anh:` reference and `@anh` line format.

## Done when
- [x] Pasting the guide's image example shows the "Ảnh 1" panel; picking a 4000×3000 JPEG stores a WebP ≤ 150 KB and the question shows it, cropped as written.
- [x] Editor text never contains base64; saving keeps the pictures; thumbnails replace/delete work; crop frame rewrites the numbers.
- [x] A set with pictures shares via short link (or HTML file when too big / offline); never as `#s=`.
- [x] HTML export and backup round-trip a set with 2 pictures.
- [x] No horizontal scroll at 360px with a wide picture; `npm run verify` passes; initial JS still ≤ 90 KB gzip.

## Log
- Decisions: parse() publishes the parsed set's pictures to a tiny registry (core/images.ts) that the renderer reads, so no view needed plumbing; one set is on screen at a time. `@anh` lines are blanked (not removed) in the parser so line numbers stay.
- Rendering: `anh:N@crop` → fragment URL before marked, resolved to the data URL + clipped wrapper after DOMPurify (size read from the data-URL header, no canvas). Sanitizer hook drops any non-(webp|jpeg|png) data: img src.
- Editor: text and pictures are separate state (`pics.svelte.ts`); PicStrip (missing tiles + thumbnails: replace/crop/delete), CropSheet (4 corners + move), preview tap → crop of that exact reference, paste/drop image adds a new `anh:N`.
- Share: `linkMode` (never `#s=` with pictures), 900 KB cap, shared copy re-compressed to 1024 px/q0.6 via lazy `lib/images.ts`; cloud off → "Ảnh chỉ đi kèm khi gửi tệp". Verified 4000×3000 JPEG → 125 KB WebP; 360px no overflow; initial JS 79.9 KB gzip.
- Not tested on a real device: crop-frame touch drag, WebP→JPEG fallback on old Safari, short-link upload with real Firestore.
