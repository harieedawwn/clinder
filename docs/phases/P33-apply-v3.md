Status: CLAIMED 2026-12-30 16:03 UTC
Needs: P31, P30
Touches: src/styles/**, src/ui/**, src/lib/motion*.ts, src/lib/vt.ts, public/*.svg, public/icons/**, public/bg/**, scripts/icons.mjs, scripts/og.mjs, index.html, src/views/** (except src/views/Challenge), docs/DESIGN.md
Model: Sonnet 5.5 · medium — the look is decided and built as components in P31; this phase lifts it into the system and applies it to every screen. Stop and mark PARTIAL after part A if context gets heavy.
Chain: no
Deploy: yes · Screenshots: ≤8 (library, mode picker, question, result, settings, editor, Lướt đề, answer key) at 360px as 1 contact sheet, plus 2 at 1440px
Read: docs/spec/v3-look.md (all), P31 Log + the user's picks (docs/INBOX.md or P31 Log), docs/ref/gu/README.md; load skills art-direction, web-ui-multidevice

## Do
### A. Foundation
Lift the chosen pieces from src/lab/look into the real system: tokens (both themes + palettes), silk/ink background layer,
Glass surface component with performance tiers, Phosphor fill icon component (replace all icons), motion primitives (view
transition helpers for the 6 signatures, springs, press), new app icon + favicons + OG image, TopBar without the underlined
wordmark. Update docs/DESIGN.md to v3 (keep it short; replace outdated parts).
### B. Screens
Redesign screens with the v3 system: library, mode picker (square tiles with mini previews, glass sheet, big option controls, "Tất cả phần" sheet), player (ink-spread answer, sheet-turn next question), result (odometer score, dealt wrong list), settings (grouped like gu anh/06), editor and share sheets. Wire the 6 signature transitions.
### C. Answer key
Apply the chosen correct-row style to the answer key, Lướt đề and print.

## Done when
- [ ] All screens still work with the new tokens/icons (no screen redesign yet); contrast checked in both themes.
- [ ] Initial JS ≤ 90 KB gzip; background image ≤ 60 KB per theme; no idle animation.
- [ ] slop_scan clean; `npm run verify` and `npm run e2e` pass.
- [ ] Every interaction animates (≤ 200 ms for frequent ones), reduced motion falls back to fades; no horizontal scroll at 360px; both themes.
- [ ] slop_scan clean; `npm run verify` and `npm run e2e` pass.

## Log
