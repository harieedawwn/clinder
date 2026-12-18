Status: CLAIMED 2026-12-18T02:07:25Z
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
- [ ] Pasting the guide's image example shows the "Ảnh 1" panel; picking a 4000×3000 JPEG stores a WebP ≤ 150 KB and the question shows it, cropped as written.
- [ ] Editor text never contains base64; saving keeps the pictures; thumbnails replace/delete work; crop frame rewrites the numbers.
- [ ] A set with pictures shares via short link (or HTML file when too big / offline); never as `#s=`.
- [ ] HTML export and backup round-trip a set with 2 pictures.
- [ ] No horizontal scroll at 360px with a wide picture; `npm run verify` passes; initial JS still ≤ 90 KB gzip.

## Log
