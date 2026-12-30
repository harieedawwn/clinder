Status: DONE
Needs: -
Touches: src/views/Challenge/**, src/modes/**, src/views/Home/** (progress strip only), src/play/Flash.svelte, src/play/Rate.svelte, src/state/progress*.ts, src/core/srs*.ts, src/views/Read/**, src/views/Key/**, src/render/print*.ts, public/clinder-guide.md, src/core/guide*.test.ts, src/state/router.svelte.ts, src/App.svelte, related tests
Model: Sonnet 5.5 · medium — removals, one new functional mode and a guide rewrite, all checkable; the guide gets a careful second read before finishing
Chain: no
Deploy: no · Screenshots: ≤3 as 1 contact sheet
Read: docs/spec/v3-look.md §3, docs/FORMAT.md, docs/spec/embeds.md, docs/spec/images.md

## Do
### A. Cleanup
- Remove Thử thách entirely (views, core challenge*.ts, registry entry, route, tests). Keep `src/games/shared/QuestionCard` only if Xếp khối imports it (it does today) — move it to `src/games/shared/` unchanged.
- Remove "Ôn câu cần ôn" mode and the due/SRS machinery used only by it and by Dễ/Khó.
- Flash cards: drop Dễ/Khó rating; swipe right = nhớ, left = chưa nhớ (buttons too); chưa nhớ cards come back once at the end of the session.
- Replace the 64-tick strip on the start panel with one line "Lần trước <score> · <n> câu sai" + button "Làm lại <n> câu sai" (hidden before the first attempt).
- Old stored data with SRS fields must still load (ignore unknown fields).

### B. Lướt đề (functional only; the v3 restyle comes in P33)
Turn "Đọc bài" into "Lướt đề" (covered answers, tap to reveal, Lật hết, filter Câu hay sai, search, In đề / In đáp án) (keep current styling).

### C. Guide v3
Rewrite the guide so any AI (ChatGPT, Gemini, Claude, small models) knows exactly which tool to use in every situation:
- A decision table "tình huống → dùng gì": every question kind and every `:::` embed, when to use and when NOT to.
- Per-subject recipes (Toán, Lý, Hóa, Sinh, Sử, Địa, Văn, Anh, Tin, GDCD): typical content → best kinds + embeds, one tiny example each.
- Choosing kinds by learning goal (nhớ khái niệm, hiểu bản chất, vận dụng tính toán, so sánh, trình tự, viết luận).
- Pictures: no-code path and the zip path (already there; keep, tighten).
- Common mistakes with a wrong/right pair each; a final self-check list the AI runs before answering.
- Remove anything about rating cards Dễ/Khó, Thử thách or "ôn câu cần ôn" (removed in P30).
- Keep it scannable: short sections, tables, examples that the guide test parses. Vietnamese, plain and friendly.

## Done when
- [x] No reference to challenge/review/due/Rate left (`grep -ri`); routes to them redirect to the set.
- [x] Flash swipe works with touch and keyboard (←/→); session repeat tested.
- [x] `npm run verify` and `npm run e2e` pass (drop the challenge e2e script).
- [x] Reveal works by tap and keyboard; filter uses real progress; print output readable in black and white.
- [x] `npm run verify` passes.
- [x] Every kind and embed appears in the decision table; every example parses (guide test).
- [x] Guide length reasonable for a chat paste (target ≤ ~1.5× current); `npm run verify` passes.

## Log
- Removed Thử thách, "Ôn câu cần ôn", SRS, rating row (now Nhớ / Chưa nhớ, essay cards too). Old `#/challenge/<id>` opens the set in the library; `#/review/<id>` (Xem lại) is a different screen and stays.
- Picker moved to src/core/blocks/picker.ts (Xếp khối used it). Also touched Standalone (Key route for In đề), docs FORMAT/DESIGN/HANDOFF.
- "Câu hay sai" = wrong on the last answer (or card marked Chưa nhớ). Card-only sessions no longer enter history.
- Guide: decision table (test checks every kind/embed), per-subject recipes, mistakes table; 28k → 34k chars. New e2e: tests/e2e/study.mjs.
