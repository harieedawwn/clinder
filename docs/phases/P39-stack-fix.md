Status: CLAIMED 2026-12-31T01:47Z
Needs: -
Touches: src/views/Play/**, src/play/**, src/ui/**, src/views/Home/**, src/state/**, src/core/** (bug fix only)
Model: Sonnet 5.5 · medium — reproduce-and-fix plus one well-defined UI change
Chain: no
Deploy: yes · Screenshots: ≤4 as 1 contact sheet (360px + 1440px, mid-transition frame)
Read: docs/DESIGN.md (v3, motion), docs/INBOX.md; load skills art-direction, web-ui-multidevice

## Why
User (31/12): "bộ clinder nó đang bị lỗi, fix nhanh" + wants the study screen shown as a stack of cards, without lag.

## Do
### A. Fix the broken set first (priority)
- Reproduce on the live build and locally: open each sample set and a user-style set (paste, open from link, open .zip, resume) through library → mode picker → every study mode → result. Collect console errors, failed loads, stuck screens. Check data migration from older saves (v2 → v3 fields, removed SRS/challenge data).
- Fix the root cause, add a regression test. If docs/INBOX.md has a newer description from the user, start from that.
### B. Study screen as a card stack
- The current question sits on a card with 2 cards peeking behind it (offset + slight scale/rotation, static, no blur, no shadow stacking beyond one soft shadow), showing how many are left.
- Next question: top card flies off (swipe or button) with a spring, the next one rises into place. Swipe on phone with 1:1 finger follow; buttons/keyboard on desktop. Previous question = card returns from the side.
- Performance: transforms/opacity only, max 3 card DOM nodes mounted, behind cards render only their surface (no content), no backdrop-filter on cards; reduced motion = crossfade.
- Works for every kind (mcq, tf, short, cloze, order, group, flash, essay cards) and both themes.
## Done when
- [ ] Root cause named in the Log; regression test; all study modes run start→finish with no console error (e2e).
- [ ] Card swap ≤ 4 ms script at CPU 4×, no layout shift; no horizontal scroll at 360px.
- [ ] `npm run verify` and `npm run e2e` pass; deploy.
## Log
