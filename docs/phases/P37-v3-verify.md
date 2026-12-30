Status: DONE
Needs: P36
Touches: tests/**, plus fixes anywhere needed
Model: Sonnet 5.5 · high — finding bugs is the whole job
Chain: no
Deploy: yes · Screenshots: ≤8 as 1 contact sheet
Read: docs/spec/v3-look.md, docs/spec/blocks-v3.md, P30–P36 Logs

## Do
Report only spec gaps, missing edge-case tests, and correctness or data-loss bugs. Skip style. Paste the command output that proves each claim. Then fix what you found.
Playwright at 360×780 (phone) and 1440×900 (desktop, mouse + keyboard), both themes: library → mode picker → each mode start→finish; flash swipe repeat; Lướt đề; Xếp khối seeded runs in 3 different biomes with different lối chơi and relics (place, clear, burst, bomb, chain, Xưởng, rescue, lose path, phá đảo, resume). Performance: initial JS ≤ 90 KB gzip; game chunk load time; 4× CPU throttle fps during the nuke; glass fallback path.
## Done when
- [x] All scripts pass; findings fixed or listed; commit with [deploy]; report lists what needs a real phone.
## Log
- Fixed: hiding/closing a tab that had only read a set wrote stale progress over it (a whole attempt lost); stale library index did the same to sets added elsewhere. `flush()` now writes only real changes, cards use `peekProgress`, the index is re-read on return.
- Fixed: "Làm lại" after Ôn thẻ replayed the whole set; TypeError on every "Tiếp tục" in a Xếp khối question; "Làm lại N câu sai" ignored the shuffle switch.
- Engine clean: 250 fuzz runs, no unsavable state; `resume.test.ts` keeps that. New e2e: flows, runs, data, perf (`npm run e2e`, ~5 min in all).
- Measured (software GL): game ready ~3 s (CPU 4x, 6 Mbit/s); nuke script p95 4–5 ms, a few 30–90 ms frames on the first blast only; glass goes solid as specified.
- Left, not fixed: backup has no Xếp khối run / Sổ mỏ (spec silent); a dig answer is recorded on "Tiếp tục", so killing the tab on the explanation re-asks it; buying in Xưởng mid-blast briefly over-counts coins; game chunk is still precached.
- Needs a real phone: fps with GPU, touch drag, Safari glass, sounds by ear.
