Status: TODO
Needs: -
Touches: public/clinder-guide.md, src/core/guide*.test.ts, docs/FORMAT.md (only if a contradiction is found)
Model: Sonnet 5.5 · high — writing for other AIs needs care and the guide test must keep passing
Chain: no
Deploy: no · Screenshots: none
Read: docs/FORMAT.md, docs/spec/embeds.md, docs/spec/images.md, current public/clinder-guide.md

## Do
Rewrite the guide so any AI (ChatGPT, Gemini, Claude, small models) knows exactly which tool to use in every situation:
- A decision table "tình huống → dùng gì": every question kind and every `:::` embed, when to use and when NOT to.
- Per-subject recipes (Toán, Lý, Hóa, Sinh, Sử, Địa, Văn, Anh, Tin, GDCD): typical content → best kinds + embeds, one tiny example each.
- Choosing kinds by learning goal (nhớ khái niệm, hiểu bản chất, vận dụng tính toán, so sánh, trình tự, viết luận).
- Pictures: no-code path and the zip path (already there; keep, tighten).
- Common mistakes with a wrong/right pair each; a final self-check list the AI runs before answering.
- Remove anything about rating cards Dễ/Khó, Thử thách or "ôn câu cần ôn" (removed in P30).
- Keep it scannable: short sections, tables, examples that the guide test parses. Vietnamese, plain and friendly.
## Done when
- [ ] Every kind and embed appears in the decision table; every example parses (guide test).
- [ ] Guide length reasonable for a chat paste (target ≤ ~1.5× current); `npm run verify` passes.
## Log
