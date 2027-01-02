# Optional browser regressions

For the Settings → Interactive Tutorial → Back flow, install `playwright-core` and `@sparticuz/chromium` in a disposable Node project (Linux), then run this script with NODE_PATH pointing at that project's node_modules. No real career data is loaded or modified.

```sh
RETRO_REPO="$PWD" NODE_PATH=/path/to/disposable/node_modules node tests/browser/tutorial.cjs
```

The script uses exact local repository bytes, fresh Chromium contexts and real touch taps at desktop and phone-sized viewports. It does not certify physical Safari devices. The dependency-free rules and shell suites run in CI separately.

The court hit-test regression selects a displayed defender with a real pointer/tap on desktop and a 2× DPR phone viewport. It injects a deterministic fixture into a local browser route (not the production build).

```sh
RETRO_REPO="$PWD" NODE_PATH=/path/to/disposable/node_modules node tests/browser/court-tap.cjs
```

The timeout regression checks that manual Pause and dead-ball Timeout remain separately reachable and exercise their actual buttons, including phone-sized viewports.

```sh
RETRO_REPO="$PWD" NODE_PATH=/path/to/disposable/node_modules node tests/browser/timeout.cjs
```

Follow-up optional browser checks (same disposable dependency setup and NODE_PATH): `accessibility.cjs`, `tutorial-comprehensive.cjs`, `main-settings.cjs`, `compact-overlays.cjs`, `compact-pagination.cjs`, and `menu-audit.cjs`. The last emits layout findings, including unreadably scaled pages; a completed audit is not a claim that all menus are release-ready.

For saved career entry and off-day menus, run `continue-flow.cjs` and `off-day.cjs` in the same disposable Node project. Example: `HEIGHT=280 node tests/browser/off-day.cjs rest team individual cancel`. Optional `WEBKIT=1` for off-day/dynamic-menus and `--webkit` for continue-flow require locally available Playwright WebKit; this emulates phone dimensions and is not physical-device certification. The `phone-menu-audit.cjs` and `phone-trade.cjs` regression checks cover compact menu pages and the first trade offer.

The current main menu is Franchise HQ. `main-menu-hq.cjs` checks direct selected-career launch, Main menu navigation, Settings → Manage Careers, slot isolation and retired archive access. `career-recovery.cjs` verifies an unreadable selected test save is not overwritten or silently switched. Both run in desktop or touch browser; set `WEBKIT=1` to use an available Playwright WebKit runner.

The inbound Resume regression uses a disposable game and the actual controls and Pause/Timeout/Resume handlers. The test holds an inbound long enough to tap the controls, then lets the normal inbound pass proceed. It checks opponent and own inbounds, interrupted sessions, live play, quarter breaks and overtime tip-off.

```sh
RETRO_REPO="$PWD" NODE_PATH=/path/to/disposable/node_modules node tests/browser/inbound-resume.cjs
```

The replay interruption regression seeds earned dunk highlights through the scoring handler, opens the actual replay via mouse/touch, simulates visibility/pagehide notifications and switches tabs. It checks both inbound sides, replay expiry and Skip, frozen clock/ball until Resume, no timeout or stamina change, ordinary Skip and postgame replay. The headless shell does not emit native visibility events when switching tabs, so lifecycle notifications are explicitly dispatched; verify actual app switching on physical iOS separately.

```sh
RETRO_REPO="$PWD" NODE_PATH=/path/to/disposable/node_modules node tests/browser/replay-interrupt.cjs
```
