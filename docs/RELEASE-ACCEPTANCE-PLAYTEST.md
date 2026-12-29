# Retro Hoops — proposed release acceptance and player-test pack

Version: 2026-12-28.2 • **Proposed for owner approval, not final launch certification**
Reference navigation candidate: 969477a132c897dcb125562eacc8956831d24fa8 ([commit](https://github.com/martingersch10-cmyk/retro-hoops/commit/969477a132c897dcb125562eacc8956831d24fa8)); use the exact final candidate for acceptance.
Current preview: https://martingersch10-cmyk.github.io/retro-hoops/

This pack turns the remaining Devroom release tasks into reproducible acceptance checks. Work can be prepared without involving players; no physical devices, players, app store, or legal approval were accessed in preparing this pack. Results must remain blank until performed on the final candidate. The earlier approved game and menu requirements still apply.

## 1. Recommended shipping path

Ship a **web/PWA public preview first**, with no paid APIs or native-store commitment. Current GitHub Pages and the landscape standalone manifest are well suited to iPad and iPhone; players can use a browser and optionally add the game to their Home Screen. Offer a desktop browser preview too, with current supported controls only. Keep automatic local saves and the career statistics JSON report; do not introduce accounts, online synchronization or multiplayer for this release. Offline promise: after one complete successful online load and service-worker activation, cold reload and career continuation work without connectivity. First-ever launch offline is not supported. Local storage is not guaranteed against browser/device eviction; clearing browser data or changing devices can lose careers; the statistics report is not a restorable backup.

Publish a playable preview only after physical-device and newcomer checks pass; market as a full release only after remaining art/design approvals, bug fixes, feedback and rights/privacy review. No native App Store, Google Play or Steam submission, age rating, monetization, release tag or final date until explicitly chosen.

### Proposed supported viewport floor — CSS pixels, actual visible landscape area

| Priority | Target | Pass requirements |
|---|---|---|
| Primary | iPhone 667×320 minimum, 844×390 representative | All 22 approved normal landscape menus readable and scroll-free; controls, substitutions, Continue, Back, Pause and Timeout reachable. Safe-area insets and Safari browser bars may shrink available area; record actual available viewport, not marketing resolution. |
| Primary | iPad 1024×768 and 1180×700 representative | Same; complete career and court playable without horizontal/vertical menu scrolling, black margins may letterbox the 16:9 court. |
| Secondary | Desktop 1280×720 minimum test target | Same functionality; mouse input selects intended player; no invented keyboard/gamepad compatibility. |
| Recovery only | Portrait 320×568 and 390×844 | No soft-lock: rotate to landscape and continue; readable guidance or usable menu entry if offered. Don't certify full portrait basketball gameplay. |

These are **suggested bounds**, not a promise that every phone meeting these CSS dimensions runs smoothly. Actual device support depends on hardware, iOS version, browser and memory; record real tested devices/iOS versions and choose the oldest one to claim. Don't declare a specific minimum iOS release without testing. Tablet split view and extremely small landscape areas are not initial targets; check that reopening at full size remains safe.

### Proposed acceptance gates (measure on candidate, not old baseline)

| Metric | Proposed preview target | How to measure |
|---|---|---|
| Startup | Median visible responsive main menu ≤3.0s on stable Wi-Fi; no trial >5s; offline warm/installed relaunch ≤2s median | 3 cold online trials in clean test context, 3 offline relaunches after successful install; time from navigation/app-open to first successful tap; record connection type and device. |
| Game frames | Median ≥55 FPS and p95 frame duration ≤25ms on primary devices; no sustained <30 FPS for >2s or unexplained game freeze >250ms | Measure ≥60s of active five-on-five, including movement, contact, possession changes; exclude explicit pause, replay transitions and page backgrounding. Use device performance recording where available. On older devices failing target, either optimize or explicitly narrow support. |
| Responsiveness | ≥19/20 deliberate input actions recognized correctly; no lost input upon pause/resume, rotation or app switch | 10 direct taps across players (including letterbox near edges), five pass/shoot inputs, five play/timeout/substitute actions in permitted states. Measure input-to-visible response with screen recording if feasible; goal ≤100ms median. |
| Layout | No menu scroll, clipping, overlaps or inaccessible buttons at supported landscape viewports | Inspect every reachable root screen/tab, pagination and fixed footer, with long roster/player names and an injured/expired player. Aim for 44×44 CSS-px primary touch target where layout permits; record exceptions, verify successful taps. |
| Persistence | No save corruption, accidental deletion, cross-slot leakage or lost committed result; no uncaught errors | Test all three slots, two-step delete cancellation, quarter checkpoint, app interruption, offline play/resume and legacy storage migration. Never use the owner's real career for destructive tests. |
| Battery/heat | Suggested initial target ≤10 percentage-points battery drop in 30 min; no thermal warnings or sustained throttling | Standardize 50% screen brightness, Low Power Mode off, Wi-Fi online, note battery health if known and other active processes, record start/end % and heat. Repeat once if result borderline; battery percentage is coarse, not a precise energy benchmark. Test offline separately if useful. |
| Memory | No browser reload/crash or unexpected state loss over 30 min gameplay/career switching and after background/resume | On instrumented device, look for a steadily growing heap after repeat sessions; compare after same return-to-dashboard state (proposed ≤20% growth after 10 cycles). If no instrumentation, record functional observation only; no numeric claim. |
| Release blockers | Zero reproducible progression, save, score/rule, critical input or crash errors on supported devices | Any reproducible soft-lock/save loss/incorrect outcome blocks launch; cosmetic observations logged and explicitly accepted or fixed. CI workflow pass + exact live asset match also required. |

**Why these targets:** the documented local-server Chromium baseline (not live network and not iOS hardware) had first UI visible 201ms at 1280×720 and 348ms at 844×390 touch emulation, 59 FPS average / 17ms p95 during three-second samples at both, with no JS errors. These proposed targets leave headroom without advertising unsupported performance. The stress test included three actual 20-season sim/archive runs with each compact save under 816,000 characters; synthetic three-slot saves fit the five-million-character test quota. That verifies software behavior, not Safari storage policy, battery or real memory. Candidate QA documented actual browser Pause/Timeout at 667×320. Physical hardware measurement remains pending. Source: [QA report](https://github.com/martingersch10-cmyk/retro-hoops/blob/2a7747ea38ab93744345550455fb5d2d1913c998/docs/QA-2026-12-28.md).

## 2. Physical iPhone/iPad acceptance run (about 30–45 min per configuration)

Required configurations: iPhone Safari landscape, iPad Safari landscape, installed Home Screen PWA on both if available. Desktop browser checks supplement rather than replace these. Use a fresh test career, not a real save. Do not remove existing site storage to manufacture a cold load; use a new test browser context/device; do not clear a real player’s storage. Keep network-on and airplane-mode trials separate.

Before starting record: candidate exact full SHA/live hash verification timestamp ______; device model ______; iOS/iPadOS ______; Safari version if available ______; landscape CSS viewport ______; browser or installed ______; connectivity ______; brightness ______; battery start ______.

| Step | Action | Expected |
|---|---|---|
| 1 | Open game in Safari; rotate landscape. Record the shortest actual visible viewport, including browser bars and safe areas. | A valid selected career opens directly to Franchise HQ with no menu scrolling; the career chooser is shown only for first-time setup or recovery when there is no valid selected save. |
| 2 | In a disposable test context, create a test career in an empty slot (from setup or Settings → Manage Careers). Select a team. From Franchise HQ, tap Continue; if the off-day chooser appears, tap Rest Day and advance to game day. Tap Continue to reach pregame, then Tip Off and Jump. | HQ shows five-day timeline; each off-day advancement occurs once. All buttons respond to actual touch; no clipped activity buttons or overlay intercepting touches. On game day the court opens. |
| 3 | Open all dashboard sections, profile tabs, player search and Back, training and practice; test pagination and long names. | Correct return and search; no overflow; practice does not change actual season. |
| 4 | On game day, choose lineup/jersey, Tip Off. Tap two different defenders near left and right court edges; joystick + pass/shoot; try jump pass with both finger release orders. | Controls select intended players and shots/passes occur; no browser gesture hijack. A bad pass may go out, accurate baseline tap should not be wrongly out. |
| 5 | Test normal movement, dribble, free throw, possession arrow, replay score/time and Skip if triggered. | Correct score/clock and arrow; readable shot/FT probability; no stale replay or stuck overlay. |
| 6 | Pause during play; try timeout only on a dead ball; Resume and substitute eligible bench player. | Distinct reachable buttons; live-ball timeout does not act; ineligible cannot enter. |
| 7 | Inspect quarter-break point leaders, no other stats on that screen. Close and reopen at the actual saved quarter checkpoint; tap Resume. Background app (lock screen or app switch) and return; rotate briefly and return. | Saved score and quarter are restored, Resume is fully visible and responds to touch, no accidental touches or soft-lock. |
| 8 | Finish or simulate fixture; review postgame stats, record and timeline. Verify Main menu returns to the same Franchise HQ. Use Settings → Manage Careers to switch between two disposable test slots; reopen the selected valid career. | Result advances once; no double stats or cross-slot leakage; practice changes no record. Valid selected career reopens directly to HQ. |
| 9 | Export the test career statistics JSON report and confirm it contains statistics, not a save; cancel delete first/second confirmation. | Existing slot intact; no accidental deletion. |
| 10 | Complete one initial online load and wait for service-worker/cache readiness. Add to Home Screen on iOS if available, open installed app online. | App launches in landscape/full screen and its own current save behaves consistently; don't assume storage sharing with Safari. |
| 11 | Turn on Airplane Mode (Wi-Fi off too), cold open installed game and continue test career, complete quarter/checkpoint, exit/reopen. Reconnect. | Cached shell usable; progress persists with no network, update path does not wipe it. |
| 12 | Play/use franchise for 30 minutes including repeat menu/game transitions. Record start/end battery and heat, observed stutters, crashes or reloading. | Meets proposed thresholds; annotate any measurement unavailable rather than assuming pass. |

Where foul-out, sudden-death FT, insufficient eligible roster and legacy storage quota are impractical to reproduce manually, keep automated test coverage as evidence and intentionally trigger only if safe in test careers. Never alter the real career to force rare cases. All defects get explicit reproduction instructions and a retest on exact repaired commit.

**Short iPhone reproduction first:** perform steps 1–2 and 7, then verify Main menu returns to the same Franchise HQ and career switching is only in Settings → Manage Careers (step 8). Record the device model, iOS version, Safari versus Home Screen, actual shortest landscape viewport and every tap outcome. This focused check covers the reported iPhone landscape access failure; it is not the full physical-device acceptance pass. See [main-menu QA](https://github.com/martingersch10-cmyk/retro-hoops/blob/969477a132c897dcb125562eacc8956831d24fa8/docs/QA-2026-12-28-MAIN-MENU.md).

**Result template** (one per configuration): Pass / Fail / Not tested; startup times [___,___,___], offline [___,___,___]; frame sample method + median/p95 ___; input recognized ___/20; clipped menus ___; online/offline state ___; battery end ___, drop ___; memory method/observation ___; bugs with timestamps/screenshot ___; retest result ___.

## 3. Supervised newcomer and returning-player playtest script

Suggested first round: 3–5 willing testers, including at least two people unfamiliar with the game and one familiar basketball gamer. Owner chooses/recruits participants; **no outreach performed or authorized by this document**. Use test IDs (P01, P02), not contact details. Ask permission before any recording or screenshots; do not collect unrelated personal information. For minors, arrange consent appropriate to parent/school context. Stop any session on request.

Length 15–20 minutes each. Say: “We're testing the game, not you. Try to think aloud. I'm not going to teach you every control unless you get stuck. It's fine to say something is confusing or frustrating.” Do not lead with suspected bugs or promise rewards.

1. **First 2 minutes:** start from first-time setup in a fresh test context, not another player's existing career. “Start a new career with a team of your choice and get into a match.” Observe where eyes/taps go, time to Tip Off and help needed. Avoid intervening for 60s unless stuck.
2. **Next 5 minutes:** “Try to score, defend and regain possession. Try a pass and a different shot.” Observe controls, player selection, shot feedback, screen clutter, perceived fair vs unfair AI and missed taps.
3. **Next 3 minutes:** “Pause, make a substitution, resume, and try a play.” Observe access, dead-ball expectations and frustration.
4. **Next 4 minutes:** “Find your player stats, look at training, and simulate a game.” Observe search/navigation clarity, timeline, impact of a simulated result and save confidence.
5. **Final 3 minutes:** Let player freely choose next task. Ask neutral questions: “What made sense immediately? What was hard to understand? Which action felt best? Which felt unfair? What would make you want to play one more game?” Ask about difficulty switching or help only after unaided trial.

### Record for every participant

- Anonymous participant ID, newcomer/returning, device/orientation/browser, candidate SHA, start time; no identifiable names.
- For each of four tasks: time, completion independently/with hint/failed, observed actions, number of wrong taps, quote only with permission.
- Ratings 1–5: controls responsiveness; menu clarity; fun; fairness; desire to play again. Record difficulty selected and prior basketball game familiarity as broad category if volunteered.
- Biggest friction (exact screen, interaction, expected/actual); bug reproduction; feature wish versus defect. Capture only authorized footage.
- Observer should not equate a failed shot with a bug. Check repeatability and deliberate risk (bad pass out, contested shot). Verify true defects independently.

**Proposed acceptance after first round:** At least 80% reach Tip Off unaided within 2 minutes; ≥80% successfully pass/shoot and resume after pause within the session; median clarity, responsiveness and fun each ≥4/5, no critical progression/save/rules errors. For n=3 use 3/3 for the 80% target; n=5 use 4/5. This is a small qualitative sample, not statistical proof. Fix top repeated blocker(s), then rerun with at least two fresh testers. Record ratings and examples, not manufactured measurements. Balance changes should be motivated by measured playstyle and owner-approved feel: baseline scripted six matches reached zero stamina and 1–3 injuries each without a healthy rotation, so include deliberate substitutions and compare fatigue/injury rate; don't tune toward an arbitrary win percentage.

## 4. Publication assets and rights verification

Existing draft: [PUBLICATION-DRAFT](https://github.com/martingersch10-cmyk/retro-hoops/blob/2a7747ea38ab93744345550455fb5d2d1913c998/docs/PUBLICATION-DRAFT.md). The proposed initial publication surface is GitHub Pages/web preview. Do not create store listing or commit to native packaging.

| Artifact | Preparation / acceptance |
|---|---|
| Name, logo, icon | Confirm final RETRO HOOPS branding and original icon rights/ownership. Existing manifest provides 192 and 512 px icons; verify actual final artwork and install icon. Name clearance/branding decision remains owner responsibility. |
| Copy | Short description: “Top-down arcade basketball and multi-season franchise management.” Long draft describes verified features only, including offline after first successful load. Clearly identify preview status; no unsupported store/device, networking, multiplayer or monetization claims. |
| Screenshots | Capture exact final live build, no mockups after final art approval. Proposed set: Franchise HQ with five-day timeline, full court in play, player profile, development, trade center, playoff bracket; optional Settings → Manage Careers image separately labeled. Use clean test data, horizontal device-native screenshots, no personally identifiable content or unrelated app UI. Save original files, note commit/device/date; crop only where it doesn't misrepresent gameplay. |
| Trailer (optional, not release requirement) | If desired, capture actual representative play, with original or properly licensed audio. Don't use copyrighted basketball/TV footage or recognizable songs. No trailer needed for first PWA preview. |
| Accessibility/onboarding | Verify Settings/tutorial access, controls help, color/contrast/legibility, mute and motion options where implemented. Label unsupported settings honestly; do not claim full accessibility without tests. |
| Credits and software licenses | Inventory court image, hoop art, icons, sprite art, sound/music/synthesis code and all dependencies. Document title/files/creator/source/license/version/redistribution/attribution evidence. Existing source states fictional teams and LZ-String v1.5.0 MIT (pieroxy); preserve full notice. Confirm every custom asset and any generated artwork terms before public release. Don't assign an open-source project license on owner's behalf. |
| Privacy | Re-audit live network at final SHA. Check actual first-load, gameplay, autosave/statistics export, offline/reconnect traffic; list any external hosts/storage/tracking/identifiers. Current source has browser-local saves/settings, no account requirement, no analytics/ads calls in reviewed source; hosting may process ordinary request logs. Verify provider terms, whether the statistics-export and local-only data statements match browser behavior, data loss caveat, contact/privacy responsibility. Do not claim “no data collected” without evidence. Have owner approve publication copy and applicable legal/child-audience requirements separately. |
| Release metadata | Exact approved SHA, CI success, GitHub Pages live byte match, timestamp, version/tag and changelog, rollback plan, privacy/credits page or link, known limitations, supported device list. Native platform specs and asset dimensions are intentionally deferred until channel choice. |

**Rights log template:** filename / asset type | creator/owner | source or generation provenance | public redistribution permitted? | required attribution/license text | evidence retained | verified by/date. Unverified must remain blank/pending, not presumed licensed.

**Owner decisions still needed (single coherent launch approval):** PWA preview first? Approve proposed viewport floor and targets or revise; which physical iPhone/iPad models are available? Approve standing pose/final art before final screenshots; approve final branding and rights/privacy statement; approve release only after real player feedback and candidate gate. No checklist item requiring those outcomes should be ticked merely because this pack exists.

References: [approved specification](https://github.com/martingersch10-cmyk/retro-hoops/blob/969477a132c897dcb125562eacc8956831d24fa8/docs/APPROVED_SPEC.md), [release procedures](https://github.com/martingersch10-cmyk/retro-hoops/blob/2a7747ea38ab93744345550455fb5d2d1913c998/docs/RELEASE.md), [QA evidence](https://github.com/martingersch10-cmyk/retro-hoops/blob/2a7747ea38ab93744345550455fb5d2d1913c998/docs/QA-2026-12-28.md), [publication draft](https://github.com/martingersch10-cmyk/retro-hoops/blob/2a7747ea38ab93744345550455fb5d2d1913c998/docs/PUBLICATION-DRAFT.md).

