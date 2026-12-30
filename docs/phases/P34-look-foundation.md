Status: TODO
Needs: P32, P30
Touches: src/styles/**, src/ui/**, src/lib/motion*.ts, src/lib/vt.ts, public/*.svg, public/icons/**, public/bg/**, scripts/icons.mjs, scripts/og.mjs, index.html, src/views/TopBar.svelte
Model: Opus 5.5 · medium — the design system everything else uses; taste-critical
Chain: no
Deploy: no · Screenshots: ≤6 as 1 contact sheet
Read: docs/spec/v3-look.md, P32 Log + the user's picks in docs/INBOX.md or the phase Log; load skills art-direction, web-ui-multidevice

## Do
Lift the chosen pieces from src/lab/look into the real system: tokens (both themes + palettes), silk/ink background layer,
Glass surface component with performance tiers, Phosphor fill icon component (replace all icons), motion primitives (view
transition helpers for the 6 signatures, springs, press), new app icon + favicons + OG image, TopBar without the underlined
wordmark. Update docs/DESIGN.md to v3 (keep it short; replace outdated parts).
## Done when
- [ ] All screens still work with the new tokens/icons (no screen redesign yet); contrast checked in both themes.
- [ ] Initial JS ≤ 90 KB gzip; background image ≤ 60 KB per theme; no idle animation.
- [ ] slop_scan clean; `npm run verify` and `npm run e2e` pass.
## Log
