# Retro Hoops release checklist

Current target: browser-based prototype hosted on GitHub Pages; installable landscape PWA. Native store distribution, minimum supported hardware, frame-rate/battery targets, and publication date still require owner decisions.

## Candidate verification
1. Start from a clean checkout of the candidate commit and preserve a known-good commit SHA.
2. Run all tests (Node 24): `for suite in tests/*.mjs; do node "$suite" || exit; done`. A static client has no compile step.
3. Run browser integration checks on desktop and representative phone/tablet landscape sizes; include career creation, Tip Off, active-game pause/resume, settings, rotation, back navigation, trading, draft, and no eligible players.
4. Check offline shell install, cold offline reload, save reload, save migration and full storage handling. Never clear existing players' saves as part of a release.
5. Physically test iPhone/iPad Safari and installed web app; check frame pacing, touch response, interruptions, battery, memory, and hardware-dependent accessibility. Simulated viewports are not substitutes for these.
6. Conduct supervised newcomer and returning-player sessions; collect consented feedback about controls, clarity, fun and difficulty. Re-test any fixes.
7. Validate screenshot/branding/credits/license/privacy copy and confirm rights to game assets before publication. Do not claim store or device compatibility without evidence.

## GitHub workflow
The repository checks workflow runs every test on main pushes, pull requests, version tags and manual runs. Use the successful `verify` result as the pre-release gate. GitHub Pages currently publishes main, independently of this workflow; the owner should require the status check before merging protected-branch PRs, or configure a test-gated Pages Actions deployment, if automated enforcement is desired. Do not assume workflow success means Pages delivered the code.

For a verified release, push an annotated tag on the exact tested commit (e.g. `git tag -a v0.1.0 <sha> -m "First verified preview"; git push origin v0.1.0`). Keep tags immutable; release notes must state remaining limitations. Don't tag an unapproved release.

After Pages succeeds, compare the exact live HTML, JS, CSS, service-worker and manifest bytes with the intended commit (cache-busting GET), then exercise New Game and Continue in a fresh browser and test an already-installed offline client. Record exact SHA, workflow conclusion, URL, timestamp, evidence, and limitations in Devroom. Bump the service-worker cache version whenever shell assets change.

## Rollback
If a regression is confirmed, identify the last known-good commit, retain newer commits, and use a reviewed revert (not a force-push) of the offending changes. Preserve save-schema compatibility; if an older version cannot decode newer progress, prepare a compatibility fix rather than reverting blindly. Test legacy/current saves before publishing. Re-run CI and Pages verification, then compare deployed bytes and test online plus offline refresh. Record the rollback commit and remaining risk in Devroom.
