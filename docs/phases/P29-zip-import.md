Status: DONE
Needs: -
Touches: src/lib/zip.ts (new), src/lib/ingest.ts, src/views/Home/** (file picker/drop only), src/views/Editor/** (file picker/drop only), src/core/parse.ts (file-name refs), public/clinder-guide.md (Ảnh section), src/core/*.test.ts, tests/e2e/images.mjs
Model: Sonnet 5.5 · medium — small, fully specified, testable
Chain: no
Deploy: yes · Screenshots: ≤2 as 1 contact sheet
Read: docs/spec/images.md, P23 Log

## Why
Main path stays the same (paste text or open .txt). Zip is a secondary path for AIs that can run code and make files
(e.g. the user's paid Gemini with tasks, ChatGPT, Claude): they crop the figures themselves and return ONE .zip with the set
text + the pictures. Opening it gives a finished set with pictures, no manual attaching.

## Do
- `src/lib/zip.ts`: minimal ZIP reader on platform APIs (central directory + `DecompressionStream('deflate-raw')`, stored
  entries too). No dependency. Lazy-loaded. Caps: entry ≤ 20 MB, total ≤ 60 MB, ≤ 200 entries; reject `..` paths; ignore
  `__MACOSX/`, dotfiles, folders (pictures may sit in any subfolder).
- Zip contents: one `.txt`/`.md` = the set (several → the largest, warning). Pictures: jpg/jpeg/png/webp/gif (first frame).
- Matching pictures to references — flexible, in this order:
  1. A reference may name the file directly: `![Hình 3.2](anh:hinh-3-2.png)` (case-insensitive, folders ignored, extension
     optional). On import the app numbers these and rewrites them to `anh:N`.
  2. `anh:N` matches a file whose name holds the number N (`1.png`, `anh-2.jpg`, `hinh_03.webp`).
  3. Still-missing numbers are filled by unnumbered pictures in name order.
  Crop `@x,y,w,h` still applies on top. Unused pictures: one warning line, dropped. Missing: the normal "Ảnh N" tiles.
- All pictures go through the existing compression → `@anh N` lines.
- UI: keep "Dán nội dung" and "Mở tệp .txt" as the main actions; add one quiet secondary action "Mở tệp .zip" next to them
  (Home and Editor). Drag & drop of a .zip, or of a .txt + several pictures together, follows the same rules.
- Guide, "Ảnh" section (short, keep the existing no-code path first):
  - If the material contains figures the questions need and the user's request doesn't say what to do with pictures:
    - an AI that CAN run code and create files asks ONE short question before writing: whether to include the pictures as a
      .zip (default: yes). If yes: crop each needed figure, name files clearly (e.g. hinh-3-2.png), reference them by file
      name, return one .zip = set .txt + pictures.
    - an AI that CANNOT create files does not ask: it writes `anh:N` references as now and ends with one line telling the
      user which photos to add (e.g. "Ảnh cần thêm: ảnh 1 = trang 12, ảnh 2 = trang 15").
  - Never put image data in the text.

## Done when
- [x] Unit tests: zip reader (stored + deflate, macOS zip with __MACOSX, nested folder, bad path rejected, caps); matching by file name, by number, unnumbered fill, conflicts, rewrite to `anh:N`.
- [x] e2e: open a script-made zip (text referencing one picture by file name and one by number) → both show; HTML export still shows them.
- [x] Guide example parses (guide test); initial JS unchanged (zip code lazy); `npm run verify` passes.

## Log
- Added src/lib/zip.ts (reader), src/core/zipmatch.ts (pure matching), src/lib/pictureset.ts (lazy glue); ingest.ts: openFilesInto/startWithZip.
- No parse.ts change: named refs are rewritten to `anh:N` before parsing. Several .txt in a zip → largest, toast note.
- UI: "Mở tệp .zip" on EmptyDesk and Editor; drop of .zip or .txt + pictures on Home/Editor. Guide §5.7 extended.
- Zip64 / encrypted zips rejected with a toast. Tests: zip.test.ts, zipmatch.test.ts, e2e images.mjs (zip case). Initial JS unchanged.
