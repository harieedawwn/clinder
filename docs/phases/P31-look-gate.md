Status: DONE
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
- [x] Page works at 360px and 1440px, light and dark; glass falls back to solid under reduced transparency.
- [x] Contact sheets committed; report gives the link https://harieedawwn.github.io/clinder/#/lab/look and lists the choices for the user (A/B/C per item).
- [x] slop_scan clean (glass marked `slop-ok: user asked`); `npm run verify` passes.
## Log
- USER PICK, icon: "Bậc" (stepped cards), back cards honey + fired clay (`public/look/icon.svg`, `icon-small.svg` for 16–32 px; generator `scripts/look/icons.mjs`). The other two variants and the blue cards were rejected and removed.
- Still open for the user: Nền (Lụa / Mực loang), Màu (Đang dùng / Mới), Chọn cách học (Hai cột / Ba cột), Đáp án (Phiếu tô / Khối đặc / Dạ quang). The page's "Sao chép" button gives the picks as text. Page defaults: Lụa, Mới, Hai cột, Phiếu tô.
- Mounted from `src/main.ts`, not router/App (P30 held those). P33: delete that branch with `src/lab/look`.
- Backgrounds are laid over --bg with multiply (light) / screen (dark), so one picture tints to every palette; ≤ 25 KB each. `body` must have no background or it hides the z-index:-1 layer.
- Sheets morph with transform + clip-path (`motion.ts` cover/fly), not View Transitions: a VT snapshot loses backdrop-filter and cannot be reversed midway. Theme switch still uses `themeReveal`.
- Refraction only on Chromium with a mouse; the frame probe drops lens → blur → solid. Reduced transparency → solid.
- Avoid class names .stack .ink .fall .dragging in new components: global styles in desk.css/motion.css hit them.
- Not tried on real phones (Safari glass, frame rate).
