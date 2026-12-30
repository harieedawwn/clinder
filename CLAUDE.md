# clinder

Static web app (GitHub Pages, no backend): users get `public/clinder-guide.md`, give it + study material to any AI,
paste the AI's text output here, and it becomes interactive quizzes / essay-study cards they can share by link or HTML file.
UI language: Vietnamese. Code, comments, commit messages: English.

## Commands
- `npm run dev` · `npm run verify` (= check + test + build; must pass before every commit)

## Where things are (details: docs/ARCH.md)
- `src/core/` pure TS logic + tests (parse, grade, share) · `src/play/` one component per question kind + registry
- `src/views/` screens · `src/ui/` shared components · `src/state/` rune stores · `src/lib/` browser helpers · `src/styles/` tokens
- `src/core/embeds/` + `src/embeds/` `:::` blocks drawn by the app (mind map, geo, plot, bbt, chart, timeline, flow) · `src/modes/` mode registry
- Plan: one file per phase in docs/phases/ (Status/Needs/Touches header) · history: docs/HISTORY.md · user notes: docs/INBOX.md
- Specs: docs/FORMAT.md (text format, grading, share codec) · docs/DESIGN.md (look, motion, sound, words) · docs/spec/*.md (embeds, modes, ui-refresh, notes, backlog)
- Executor prompt: `.claude/commands/phase.md` (user runs `/phase P##`) · handoff for a new manager chat: docs/HANDOFF.md

## Rules
- Svelte 5 runes only (`$state`, `$derived`, `$props`, `$effect`); no Svelte 4 stores/syntax. TypeScript strict.
- No new runtime dependencies without a strong reason (bundle budget in ARCH). Prefer platform APIs.
- Keep files small and single-purpose (< ~300 lines). New question kind = parser case + `src/play/<Kind>.svelte` + registry line + guide section + tests. New embed = `src/core/embeds/<name>.ts` + `src/embeds/<Name>.svelte` + registry lines + guide example + tests.
- AIs never write HTML/SVG for content: anything visual is a declarative `:::` embed (docs/spec/embeds.md). Embed errors are warnings with line numbers, never crashes.
- `public/clinder-guide.md` and `src/core/parse.ts` must stay in sync (a test parses every guide example).
- Follow docs/DESIGN.md strictly, especially the "do not" list. All user-facing strings Vietnamese, from the Words list when possible.
- Content from links/files is untrusted: render only through `src/render/` (sanitized).
- Hash routing only; never read data from `location.search`.
- **Portrait only** (user decision 2026-12-30): design, build and test upright screens only; no landscape layouts, no landscape checks. Details: docs/DESIGN.md "Screen".
- Mobile overflow: every `display: grid` container sets `grid-template-columns: minmax(0, 1fr)` (or explicit columns); flex/grid children holding text get `min-width: 0`. After UI changes, check at 360px that `scrollWidth == clientWidth` with a long title and formulas.
- Screenshots: never Read single screenshots; tile them with `tools/contact_sheet.py` (crop to the changed area) and Read only the sheet. "Unchanged" checks are text: shoot `before` from the clean checkout before editing, then `tools/imgdiff.py before after`. Run servers in the background; kill any command running over 3 minutes. UI work: `python3 tools/slop_scan.py src` before finishing.

## Workflow
- Work on `main`, push with `git push origin HEAD:main`. Commit: `Pxx: <summary>`; add `[deploy]` only when the phase says Deploy: yes (CI deploys only then).
- Don't read whole folders "to get familiar" — open what the current task needs (grep/glob first).
- Ask the user nothing during a phase unless truly blocked; make sensible decisions and note them in the phase file's Log.

## Compact instructions
Keep: current phase id + its Done-when status, files changed, failing tests. Drop: file dumps, screenshots, logs.
