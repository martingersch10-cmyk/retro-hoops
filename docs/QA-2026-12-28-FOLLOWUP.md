# Retro Hoops follow-up QA — 2026-12-28

Baseline: 2a7747ea38ab93744345550455fb5d2d1913c998 (previous checklist candidate; all 17 suites and five exact live shell assets reverified before changing anything). Scope: remaining independently actionable Devroom items, not final publication or physical-device certification.

## Objective gameplay correction

The movement code previously deducted stamina and marked movement even if an AI player was already at its destination or clamped against the court edge. This also allowed stationary players to enter movement-related injury checks. Fatigue now depends on actual displacement, preserving existing fatigue coefficients, approximate 60 Hz movement threshold, the opponent drain advantage and approved quarter/halftime recovery. Actual movement drains at the same rate at 30/60/120 Hz; stationary and boundary fixtures conserve stamina, including joystick input against the edge, and paused state never regenerates.

Twelve seeded full games finished (same test sequences before/after). Metrics are from scripted controlled browser/JS fixtures, not human playtests. Two-minute quarters with substitutions/timeout rotation remain demanding; injuries and fatigue are still significant. Five-minute-quarter scripted games show up to eight injuries. The injury-rate/condition/stamina coefficients and player-rest balance remain open to representative playtests; do not infer acceptable difficulty or tune blindly.

## Accessibility and onboarding

- Motion effects: System default / Reduced / Full. Reduced suppresses decorative motion and urgent-clock flashing, retaining essential action cues and shot/game timing. Existing colorblind shape/color indicators have stronger contrast; music and SFX volume settings remain independent, with separately named controls and mute behavior. Settings persist and legacy defaults follow the system.
- Twelve paginated, interactive tutorial lessons cover the approved controls and major career/game mechanics; old six lesson indexes and two approved Practice choices remain. Correct answers persist and repeats do not inflate progress.
- Corrected documentation: Q162 specifies autosave only, and Q260 approves a career *statistics* JSON report, not a restorable save/import. In-progress gameplay checkpoints occur at quarter breaks, not every touch.

## Proposed release and user testing

See [release acceptance and playtest pack](RELEASE-ACCEPTANCE-PLAYTEST.md). Suggested PWA-first plan, physical iOS/device and battery checks, performance/viewport goals, player feedback script and rights/credits/privacy checklist are proposals. No human playtests, store submission, formal release tag or physical-device certification occurred.

## Compact menu corrections

- Back from the Roster's Contracts tab now returns to HQ (same parent as Roster Statistics); direct Front Office Contracts return there. Team Practice Playbook returns to Team Practice; career history/statistics return to Manager Career overview.
- Main-menu Settings now works before selecting a career. It hides slot-specific tutorial and save management, and Back returns to slot selection. Empty/occupied fixtures retained exact non-settings browser storage. Short-landscape slot buttons and Settings remain tappable.
- Pregame Tip Off and Back and the substitutions Close button remain onscreen and reachable at 667×320. Legacy off-menu controls no longer intercept the pregame Back; the bench panel has a fixed close footer.
- Record book now groups career/single-season/single-game/average records into separate pages, retaining the team selector; button configuration separates the four control editors and preserves changes. Browser tests verified all groups and control positions.
- Broad fresh-career layout audit measured 97 compact pages across four emulated desktop/tablet/phone viewports. No actual page/body scrolling, offscreen footer or JS errors in these fixtures, but some 667×320 pages remained too heavily scaled to be readable (roster, contracts, standings, playoffs, stats, achievements, development, trades, draft and manager career). Do not mark universal compact-menu readiness completed. Some approved full Pause/settings actions remain gaps; a general mid-match Save & Quit is not implemented and must not be represented as resumable at an arbitrary frame.

Combined-candidate verification: 19 repository suites; desktop/844×390 accessibility controls and persisted settings; 667×320 empty/occupied main settings without career mutations; 667×320 overlay taps; 844×390 and 667×320 record/control pagination. Independent tutorial candidate tested all 12 lessons and practice/reload checks at desktop and both phone-sized viewports. Actual physical-device QA remains open.
