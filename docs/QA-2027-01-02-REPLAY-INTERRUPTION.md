# QA: interruption during highlight replay (January 2, 2027)

Baseline: [9339149](https://github.com/martingersch10-cmyk/retro-hoops/commit/9339149799887d79f5ee6b94a75c1c96a62ee3e4).

## Problem and fix

Q281 requires interrupted play to wait for Resume. An optional live highlight already sets the shared pause flag; the background/pagehide handler previously returned early and the replay restored unpaused play on Skip or expiry. The patch records an interruption only during a running game's replay and passes it to the existing interruption screen when the replay closes. Duplicate notifications are idempotent. It preserves normal replay, automatic game-winning replay, the existing inbound-side controls fix, and quarter-only game checkpoints. Replay can still be skipped immediately. No gameplay rules, save schema, camera, court or menu design changed. Service worker shell cache advances from v11 to v12.

## Verification

- Dependency-free Q281–290 test exercises production replay, interruption, expiry, Skip and Resume handlers. The new assertion fails the baseline and passes the candidate.
- Browser regression at 1280×720, 844×390 and 667×320 uses disposable careers, actual Tip Off/Jump, a deterministic made dunk via the scoring handler, real click/tap of the offered replay, tab switches and dispatched visibility/pagehide events. Headless Chromium does not change document visibility upon tab switching; simulated events exercise the actual game handlers, not native device lifecycle. No physical phone claim.
- Baseline: 15 failures (five interruptions per viewport) and six ordinary/postgame controls passed.
- Candidate: 21/21 browser scenarios passed. All 15 interruption scenarios kept the inbound timer, ball coordinates, score, game clock, stamina and timeout count frozen until the actual Resume tap; correct inbound-side controls returned. Ordinary/postgame replay and ordinary interruption controls passed.
- Whole-game harness: 118/121; the same three legacy UI assumptions as the pre-change baseline (old contract extension label/tab, old trade inbox layout, old dashboard fan-target card). All 20 dependency-free repository suites passed.
- Physical iPhone/iPad app-switching and hardware acceptance remain open; existing production career data has not been accessed.
- Offline synthetic career at 667×320: v11 → v12 cache upgrade preserved selected Franchise HQ; offline Continue → Tip Off → Jump passed.
