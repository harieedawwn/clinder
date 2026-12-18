# Images in sets (P23)

Goal: a set can show the user's own pictures (textbook figures, photos of notes, maps, lab setups). The AI that writes the set
cannot output image files, so it only *references* pictures by number; the user supplies the files in the app.

## Key decision: images live inside the source text
Everything in clinder (storage, share links, backup, HTML export, player.html) already carries the set as one source string.
So images are appended to the source as data lines, and every existing path keeps working without new plumbing:

```
@anh 1: data:image/webp;base64,UklGR...
@anh 2: data:image/jpeg;base64,/9j/4A...
```
- Lines start with `@anh <n>:` and sit at the very end of the source (the app appends/rewrites them; AIs never write them).
- Allowed MIME: image/webp, image/jpeg, image/png only. Anything else = warning, line ignored.
- Parser keeps them out of the question text; `types.ts` gets `images: Map<number, string>` (data URL) on the parsed set.

## How the AI refers to a picture (guide section + parser)
- In any markdown text (prompt, option, explanation, note): `![mô tả ngắn](anh:1)`.
- Optional crop, in percent of the original picture, x,y,w,h: `![Hình 3.2](anh:1@12,30,50,40)`. The AI estimates it from the photo
  it was given; the user can fix it in the app. Out-of-range values are clamped, warning with line number, never a crash.
- `http(s)` image URLs keep working as today.
- Guide (`public/clinder-guide.md`): short section "Ảnh": when the material has a figure the question needs, number the user's
  photos in the order received (ảnh 1 = first photo) and reference them; crop when the photo is a full page. Add one example
  that the guide test parses.

## Adding pictures in the app
- After paste (and in the editor), when the text references `anh:N` that has no `@anh N` line, show one compact panel:
  a tile per missing number ("Ảnh 1", "Ảnh 2"…), tap to pick a file, or paste / drop an image. Set can be saved without them;
  missing pictures render as a quiet placeholder box with the alt text.
- Editor: an "Thêm ảnh" action inserts a new `![](anh:N)` at the cursor and stores the file. The textarea never shows base64:
  `@anh` lines are hidden from the editable text and re-appended on save; a strip of thumbnails shows the stored pictures
  (tap = replace / delete).
- Crop fix: tapping a cropped picture in the editor preview opens a crop frame (drag the 4 corners on the full picture);
  "Lưu" rewrites the `@x,y,w,h` in that reference. Keep it simple; no zoom/rotate.

## Compression (lazy-loaded module, not in the initial bundle)
- Decode with `createImageBitmap`, longest side ≤ 1280 px, encode WebP q≈0.8 via canvas (`toBlob`), JPEG fallback when WebP
  encoding isn't supported (old Safari). Target ≤ 150 KB per picture; if larger, step quality down to 0.6, then size to 1024.
- Strip EXIF (canvas re-encode does it). Respect orientation (`imageOrientation: 'from-image'`).

## Rendering
- `src/render/` resolves `anh:N[@crop]` to the data URL; crop is drawn with CSS (`object-view-box` where supported, else a
  wrapper with overflow hidden + scaled/translated img). No new canvas per render.
- Sanitizer: allow `data:image/(webp|jpeg|png);base64,` in img src only (nothing else gets data: URLs).
- Images are tappable to view full screen (pinch-zoom by the browser).

## Sharing and size
- Long link `#s=`: if the source has `@anh` lines, it is too big by design → use the short link path; if short links are off,
  the share sheet offers the HTML file and says pictures need the file ("Ảnh chỉ đi kèm khi gửi tệp").
- Short link (Firestore document limit 1 MiB): if the compressed payload > 900 KB, re-compress pictures to 1024 px / q0.6 for the
  shared copy; still too big → error toast "Bộ quá nặng để tạo link. Gửi tệp HTML" and offer the HTML file.
- Backup `.json` and HTML export carry the source as-is (pictures included).
- Library list and summaries must not parse/scan base64 repeatedly: strip `@anh` lines before summarizing.

## Tests
- Parser: references, crop parsing/clamping, `@anh` lines extracted and kept out of text, bad MIME warning, missing picture.
- Share: source with pictures never produces a `#s=` link; short-link payload under the cap after re-compression (pure size logic).
- Render: sanitizer allows only the three data:image types in img src.
