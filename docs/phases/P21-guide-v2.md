Status: DONE
Needs: P17, P18, P19
Touches: public/clinder-guide.md, src/lib/aiPrompts.ts, src/core/guide.test.ts, public/samples/**, src/views/Guide/**, src/views/Home/** (sample link only)
Model: Sonnet 5.5 · medium — content wiring; the guide text is already written by the manager
Chain: ok
Deploy: no · Screenshots: ≤ 2
Read: docs/spec/guide-v2.md (the new guide, written by the manager), docs/FORMAT.md

## Do
- Replace public/clinder-guide.md with docs/spec/guide-v2.md. Keep its wording; only fix examples that fail to parse and
  tell the user in the report what changed. Then delete docs/spec/guide-v2.md.
- guide.test: every ```text block parses with zero errors AND zero embed warnings.
- `AI_PROMPTS` = four short messages matching guide §1: Làm ngay · Lên kế hoạch trước · Chuyển nguyên văn · Tóm tắt bài học.
  Each ≤ 3 lines, says "Làm theo file clinder-guide.md đính kèm", leaves a blank for môn/lớp/số câu.
- `public/samples/`: one sample set "Bộ mẫu — Vật lí 11: Sóng cơ" (~25 items) that uses every kind and every embed in
  realistic content (reuse guide examples), + `index.json`. "Xem bộ mẫu" opens it as a shared set (not saved until the user saves).

## Done when
- [x] Guide test green; sample set has zero issues; opening the sample from first run works offline (PWA cache includes it).
- [x] `npm run verify` passes.

## Log
- Guide v2 copied verbatim (all 22 examples already parse clean); guide.test now also fails on any W_EMBED_* warning.
- AI_PROMPTS: four prompts (quick/plan/convert/summary), default tab 'quick'.
- Sample: public/samples/vat-li-11-song-co.txt (22 items, 11 kinds + mindmap + all 6 drawn embeds) + index.json; src/core/sample.test.ts guards zero issues.
- "Xem bộ mẫu" (EmptyDesk) → src/lib/sample.ts encodes the sample into a `#s=` link, so it opens as a shared set.
- PWA precache now includes txt/json (dist/sw.js lists the sample). Gotcha: with `axes t u` the plot formula must use `t`.
