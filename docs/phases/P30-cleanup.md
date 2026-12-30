Status: TODO
Needs: -
Touches: src/views/Challenge/**, src/modes/**, src/views/Home/** (progress strip only), src/play/Flash.svelte, src/play/Rate.svelte, src/state/progress*.ts, src/core/srs*.ts, src/state/router.svelte.ts, src/App.svelte, related tests, docs/FORMAT.md (if it mentions rating)
Model: Sonnet 5.5 · low — removals and one small replacement, all checkable by tests
Chain: no
Deploy: no · Screenshots: ≤2 (start panel without strip, flash swipe) as 1 contact sheet
Read: docs/spec/v3-look.md §3

## Do
- Remove Thử thách entirely (views, core challenge*.ts, registry entry, route, tests). Keep `src/games/shared/QuestionCard` only if Xếp khối imports it (it does today) — move it to `src/games/shared/` unchanged.
- Remove "Ôn câu cần ôn" mode and the due/SRS machinery used only by it and by Dễ/Khó.
- Flash cards: drop Dễ/Khó rating; swipe right = nhớ, left = chưa nhớ (buttons too); chưa nhớ cards come back once at the end of the session.
- Replace the 64-tick strip on the start panel with one line "Lần trước <score> · <n> câu sai" + button "Làm lại <n> câu sai" (hidden before the first attempt).
- Old stored data with SRS fields must still load (ignore unknown fields).
## Done when
- [ ] No reference to challenge/review/due/Rate left (`grep -ri`); routes to them redirect to the set.
- [ ] Flash swipe works with touch and keyboard (←/→); session repeat tested.
- [ ] `npm run verify` and `npm run e2e` pass (drop the challenge e2e script).
## Log
