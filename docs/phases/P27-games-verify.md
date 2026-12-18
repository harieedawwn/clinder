Status: DONE
Needs: P23, P26
Touches: tests/**, plus fixes anywhere they are needed
Model: Sonnet 5.5 · high — finding bugs is the whole job; a builder grading its own game ships broken loops
Chain: no
Deploy: yes · Screenshots: ≤6 as 1 contact sheet
Read: docs/spec/games.md, docs/spec/images.md, P23–P26 Logs

## Do
Report only spec gaps, missing edge-case tests, and correctness or data-loss bugs. Skip style. Paste the command output that proves each claim. Then fix what you found.
- Playwright scripts (Chrome for Testing) that play each game start→finish on a 360×780 viewport: Leo thang (win + fall to safe point), Ba chặng, Rút thẻ, Xếp khối (seeded run to stage 3 with one tool, one revive, kill the tab mid-run and resume).
- Invariants checked by script: score never negative; tool/revive limits hold; board unchanged after a wrong answer; no console errors; no horizontal scroll; initial JS ≤ 90 KB gzip.
- Images (P23): paste→attach→share short link→open in a fresh context shows the picture; HTML export shows it offline.

## Done when
- [x] All scripts pass (`npm run build && npm run e2e`; engine soak in vitest); every finding fixed or listed with reason.
- [x] Commit with [deploy]; report lists what still needs a real phone (sound by ear, drag feel, Zalo).

## Log
- Scripts: tests/e2e/{games,blocks,images,bundle}.mjs (Playwright, 360×780, static server over dist/, run `npm run e2e` after build); engine soak in src/core/blocks/soak.test.ts (40 seeded bot runs, tools/revive limits, wrong answer leaves board, save/resume identical).
- FIXED (real bug): QuestionCard resolved twice per "Tiếp tục" click (button + tap-anywhere bubbling) → every right answer with an explanation skipped a step (Leo thang 12→6 clicks, Rút thẻ drew twice). Now a `done` flag.
- FIXED: Xếp khối question panel threw "reading 'item' of null" when an answer closed it (props read `q` while torn down); panel props now read a retained `shown`.
- FIXED: vt.ts left skipped view transitions as unhandled rejections (console error on fast navigation).
- FIXED: deserialize() accepted corrupt saves (bad tray cells, ink 99) that would crash the canvas on resume; now validated → null → fresh run.
- NOT FIXED (P28): real initial JS = 103.4 KB gzip (entry 73.1 + preloaded svelte runtime 25.8 + 4.5), earlier phases counted the entry only.
- Not testable here: short-link share of pictures (needs Firestore); the file/HTML path is covered. Tried a drag bot first with positions()[0].x: Cell is a tuple, bot bug not game bug.
