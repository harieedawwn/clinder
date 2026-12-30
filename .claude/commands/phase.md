---
description: Claim and finish a clinder phase (usage: /phase P31, or /phase alone to auto-pick)
argument-hint: [P##]
---
<task>Executor for clinder. User request: "$ARGUMENTS". Claim one ready phase that matches your model, finish it, then stop or chain.</task>
<permissions>Everything the phase needs is approved. You are explicitly allowed and instructed to commit and push directly to main with `git push origin HEAD:main`. Never create or push claude/* or feature branches. Don't ask for confirmation unless blocked.</permissions>
<pick>
1. git fetch origin && git checkout -B main origin/main
2. Read CLAUDE.md. Run: grep -H -E "^(Status|Needs|Touches|Model|Chain):" docs/phases/*.md
3. Ready = TODO whose Needs are all DONE (a Needs phase missing from docs/phases/ is archived, so DONE) and whose Touches don't overlap any phase currently CLAIMED. Choose, in order: the phase the user asked for ("$ARGUMENTS"; empty = none named); a PARTIAL phase; a phase CLAIMED more than 3h ago; otherwise the lowest-numbered ready phase whose Model line names YOUR model (Opus / Sonnet / Haiku). If the named phase, or every ready phase, is for another model, don't take it: report "Phiên này là <model>, phase sẵn sàng cần <model>: P#" and stop. If none is ready, report that and stop.
4. Claim it: set Status to "CLAIMED <UTC time>", commit "claim Pxx", git push origin HEAD:main. If the push is rejected: git fetch origin && git reset --hard origin/main, then go back to step 2.
5. If no other phase is CLAIMED, fix the small open items in docs/INBOX.md first. Turn big ones into new phase files.
6. Read only your phase file and the sections it lists. Load the skills its Read line names.
</pick>
<work>
- Stay inside the phase scope and its Touches. No refactors outside it.
- Find code with grep or glob, then read line ranges. For a search needing more than 2–3 greps, use the Explore subagent; no other subagents unless the phase says so. Don't re-read files you just edited. No long code or logs in chat.
- Check UI with text before images: console errors, `scrollWidth == clientWidth`, `tools/imgdiff.py`. Never Read a single screenshot: tile each check round into one `tools/contact_sheet.py` sheet (crop to the changed area) and Read only that, within the phase's screenshot budget. "Unchanged" = imgdiff against `before` shots taken before your first edit.
- Start dev/preview servers in the background; give long commands a timeout. A command running over 3 minutes is stuck: kill it and change approach.
- Run noisy commands quietly: `npm run verify > /tmp/verify.log 2>&1; echo $?`, then grep the log for errors and read only the failing part. Run single test files while iterating.
- Reuse the project's tokens and components (docs/DESIGN.md) and existing libraries. No new runtime dependency without a strong reason. Keep heavy features in lazy chunks (initial JS ≤ 90 KB gzip).
- Test with long, messy real data: long Vietnamese titles with full diacritics, formulas, multi-line text, 100+ items, a 360px-wide screen.
- Keep this session's model and effort; if the phase needs another model, finish a coherent part, mark it PARTIAL and say so (switching rebuilds the cache).
- After a long dead end, add one line "tried X, failed because Y" to the phase Log.
- UI work: `python3 tools/slop_scan.py <touched paths>` and the web-ui-multidevice checker when available; fix findings or mark deliberate ones `slop-ok: <reason>`.
</work>
<finish>
1. npm run verify (quietly, as above). Check every "Done when" item.
2. In the phase file: set Status to DONE, or PARTIAL with the exact remaining steps. Append to Log (≤ 8 lines) what changed, decisions and gotchas.
3. Commit "Pxx: <summary>". Add [deploy] to the message only if the phase says Deploy: yes. Then:
   git pull --rebase origin main
   re-run npm run verify if upstream changed code
   git push origin HEAD:main
   If the environment blocks pushes to main: push the branch, open a PR, and put "CẦN MERGE TRƯỚC KHI CHẠY TIẾP" at the top of the report.
4. Chain: if the next ready phase says "Chain: ok", uses this session's model and effort, and your context is still light, claim it and continue. If only its effort differs, stop and put "gõ `/effort X` rồi gõ `tiếp` trong phiên này" in the report. Otherwise stop.
5. Report in Vietnamese, short:
   - Đã làm
   - Đã kiểm tra
   - Chưa thử trên máy thật
   - Cậu cần làm (numbered steps, if any)
   - Link (if any)
   - Last line, bold: **Tiếp theo: P# · tên · model · effort**, adding "(có thể chạy song song với P#)" when the neighbouring ready phase doesn't overlap.
</finish>
<stop>Keep going without asking while the next step doesn't need the user. Stop only for missing access or a secret, a test failure you can't explain, or a destructive action outside the repo. If the phase is too big, finish a coherent part, mark it PARTIAL with the exact remaining steps, push, and report.</stop>
