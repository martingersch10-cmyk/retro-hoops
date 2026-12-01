# Retro Hoops

A mobile-first, pixel-art arcade basketball game prototype built with HTML Canvas and vanilla JavaScript.

## Play
https://martingersch10-cmyk.github.io/retro-hoops/

## Controls
- **Left side:** Hold and drag the virtual joystick to move.
- **Right side:** Tap to pass to a teammate.
- **Right side:** Swipe upward to shoot.
- **Pause:** Use the pause button in the top-right.

## Current prototype
- Responsive canvas basketball court.
- Five players per side on the court.
- 20 fictional city-based teams with original nicknames, split into 10 Eastern and 10 Western Conference teams.
- Eight-player roster data for every team: five starters and three reserves. The home team has a manual substitution panel and automatically replaces injured starters when a healthy reserve is available.
- Basic movement, passing, shooting, scoring, game clock, and pause/restart.
- Player attributes, stamina, condition, morale, XP, coaching and athletic-trainer progression.
- Injury events, multi-day recovery, healthy-lineup checks, and trainer-level recovery bonuses.
- Player and staff salary controls with a team payroll overview.
- 20-team league structure: Eastern Conference (10) and Western Conference (10).
- Season hub with a 20-round schedule: each team plays every other team once plus one rematch (10 home, 10 away).
- Simulated league-wide results, conference standings, and season player leaders (points, rebounds, assists, steals).
- Top-four-per-conference playoffs, conference finals, best-of-five championship finals, and an eight-player rookie draft.
- Playable season fixtures: play your franchise's scheduled game on the court; the remaining games in that round are simulated and standings/player stats update from the real result.
- Franchise selector for all 20 teams, with a separate exhibition opponent selector.
- Local career save/resume using this browser's storage, including season progress, team roster, player condition, coaching, and free-agent signings.
- Free-agent market with six fictional players and a 10-player roster limit.
- Touch-first controls; keyboard support is not required.

## Project structure
```
index.html
style.css
src/
  controls.js
  game.js
  teams.js
```

## Next milestones
1. Improve possession changes, rebounds, steals, blocks, and defensive AI.
2. Expand roster management with player releases, trades, and contract negotiations.
3. Replace placeholder player shapes with original pixel-art sprites and animations.
4. Add sound effects and final polish.

All team identities and player names are fictional. The project uses original branding and does not use official NBA logos or player likenesses.

### Phase 7 — pixel-art and audio polish

- Procedurally generated crisp pixel-art player sprites with distinct skin tones, team uniforms, jersey numbers, and simple facial details.
- Animated idle, running, dribbling, and shooting poses; pixel basketball with a rotating flight animation.
- Original synthesized arcade sound effects for passing, shooting, scoring, steals, blocks, and the final buzzer. Sound is off until enabled with the on-screen toggle.
- Graphics and sound are generated in the browser; no external image or audio assets are required.


## Franchise Manager Mode

- The game opens at a franchise start screen: create a new career, continue a browser save, or import a save file.
- A new career begins by selecting one of the 20 fictional franchises.
- Each career generates a 20-game regular season for every team, with a full franchise schedule, league standings and simulated league results.
- The Front Office hub includes an overview dashboard, roster, schedule, standings, player stats, free agency, playoffs and draft.
- Career progress autosaves in the browser on this device. Use **Export Save File** to download a portable `.json` career file, and **Import Save File** to continue it on another device/browser.
- Scheduled games can be launched from the schedule or dashboard; the basketball match itself remains a separate activity within the manager career.
