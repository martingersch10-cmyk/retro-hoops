# Inbound Resume visibility regression (2026-12-30)

Baseline: e59af972164a2fa90604d3b71523c4778a91e978.

During opponent inbounds, the normal action group is hidden until the ball is passed in. Manual Pause, background interruption, and Timeout all previously revealed this group immediately on Resume even though the inbound was not complete. The Resume handlers now apply the existing inbound-side visibility convention. Own inbounds and ordinary play continue to expose the actions on Resume. The opponent inbound's timing and player eligibility, timeout costs, stamina recovery, quarter checkpoint format and game rules are unchanged.

Regression coverage:
- `tests/q281-290.mjs`: actual DOM-stub handlers, opponent/home inbounds, interruption, timeout count and ordinary play. The additional assertions fail on the original runtime.
- `tests/browser/inbound-resume.cjs`: fresh careers, real mouse/touch actions at 1280×720, 844×390 and 667×320, opponent and own inbounds, interruption, normal Pause, quarter break and overtime jump sequence. The test holds the clock during reproducibility fixtures and then allows normal inbound completion.
- Full existing repository checks and broad regressions, with the three pre-existing legacy UI expectations tracked separately.
- Service-worker shell revision v11; no save data migration.

These are automated software/browser checks, not physical-device certification. The separate 80-degree Court Lab remains a preview and is not included.
