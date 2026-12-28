# Retro Hoops

A mobile-first, touch-controlled arcade basketball and franchise management game with original fictional teams and pixel-art presentation.

**Play:** https://martingersch10-cmyk.github.io/retro-hoops/

## Current design

- Five-on-five overhead basketball, with passing, shooting, rebounding, defense, fouls, substitutions, play calling, stamina and overtime.
- Franchise HQ main menu with three browser-local career slots managed from Settings, 20 fictional teams and a combined playable/simulated season, playoffs and championship history.
- Compact franchise menus, player development and practice, roster management, contracts, emergency replacements and a three-round draft.
- Player-for-draft-pick sales with protected players, stable offers and eligibility checks.
- Responsive touch-first browser game with an offline PWA shell after first successful online load.

For exact approved rules and menu behavior (including which earlier decisions have been superseded), see [approved product specification](docs/APPROVED_SPEC.md). This is a work in progress; final graphics, physical-device testing, user playtesting and launch decisions remain.

## Run locally

Serve the repository using a static HTTP server, e.g. `python3 -m http.server 8000`, then open http://localhost:8000. For touch controls, use a landscape viewport; the in-game control guide and settings explain the available actions. Career progress is local to the browser. Career progress is saved automatically; clearing browser data can remove it. The career statistics export is a report, not a restorable save.

## Test and release

Use Node.js 24:

```sh
for suite in tests/*.mjs; do node "$suite" || exit; done
```

See the [release checklist and rollback procedure](docs/RELEASE.md) and [publication materials draft](docs/PUBLICATION-DRAFT.md). A successful test run alone does not verify that the same commit is deployed. Do not treat emulator tests as physical-device certification.

All team identities and player names are fictional. This project does not use official NBA team identities or player likenesses. Final asset credits and licensing are tracked for publication.
