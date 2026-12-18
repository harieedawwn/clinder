Status: CLAIMED 05:20Z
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
- [ ] All scripts pass in CI-like run; every finding fixed or listed with reason.
- [ ] Commit with [deploy]; report lists what still needs a real phone (sound by ear, drag feel, Zalo).

## Log
