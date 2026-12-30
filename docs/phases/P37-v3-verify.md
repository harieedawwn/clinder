Status: CLAIMED 2026-12-30T17:50Z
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
- [ ] All scripts pass; findings fixed or listed; commit with [deploy]; report lists what needs a real phone.
## Log
