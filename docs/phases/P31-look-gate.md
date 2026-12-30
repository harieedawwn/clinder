Status: CLAIMED 2026-12-30 15:38
Needs: -
Touches: src/lab/look/** (new), src/main.ts (lab entry; router/App left to P30), scripts/look/** (new), public/look/** (preview assets), docs/ref/look-gate-*.png
Model: Opus 5.5 · medium — first-time aesthetics; this page decides the whole v3 look
Chain: no
Deploy: yes (hidden route #/lab/look) · Screenshots: ≤ 8, as 2 contact sheets (light, dark), also committed as docs/ref/look-gate-light.png / -dark.png
Read: docs/spec/v3-look.md (all), docs/ref/gu/README.md + its images; load skills art-direction, web-ui-multidevice, logo-maker

## Do
Build ONE preview page `#/lab/look` (real tokens, real Vietnamese content, phone-first) with a switcher for each choice:
1. Background: silk (light + dark, from a committed generator script) vs ink wash.
2. App icon: 3 variants of the 3 closer cards with light and depth (large, 180, 32, 16, light/dark) — no wordmark underline.
3. Mode picker as a glass sheet over the library: square tiles with mini previews, options as big switches, "Tất cả phần" control.
4. Answer key row: 3 styles for the correct option (spec §3).
5. Motion: buttons that replay the 6 signature transitions (spec §2) on real components.
6. Palette: current vs refined v3 colours.
Build the pieces as real, reusable tokens/components in src/lab/look so P33 (Sonnet) can lift the chosen pieces. No changes to real screens.
## Done when
- [ ] Page works at 360px and 1440px, light and dark; glass falls back to solid under reduced transparency.
- [ ] Contact sheets committed; report gives the link https://harieedawwn.github.io/clinder/#/lab/look and lists the choices for the user (A/B/C per item).
- [ ] slop_scan clean (glass marked `slop-ok: user asked`); `npm run verify` passes.
## Log
