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
- Season hub fixtures are currently simulated; the separate exhibition mode remains the live on-court game.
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
2. Add full franchise selection and playable season fixtures.
3. Add persistent career saves and deeper roster/draft management.
4. Replace placeholder player shapes with original pixel-art sprites and animations.
5. Add sound effects, polish, and persistent saves.

All team identities and player names are fictional. The project uses original branding and does not use official NBA logos or player likenesses.
