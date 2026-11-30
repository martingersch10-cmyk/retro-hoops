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
- 30 fictional city-based teams with original nicknames.
- Six-player roster data for every team: five starters plus one sixth man. The home team has a manual in-game substitution panel: open BENCH / SUBS and tap SUB OUT beside the starter you want to replace.
- Basic movement, passing, shooting, scoring, game clock, and pause/restart.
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
1. Add in-game player selection and sixth-man substitutions.
2. Improve possession changes, rebounds, steals, blocks, and defensive AI.
3. Add player attributes, stamina, and shot types.
4. Add team selection, season mode, schedule, standings, and playoffs.
5. Replace placeholder player shapes with original pixel-art sprites and animations.
6. Add sound effects, polish, and persistent saves.

All team identities and player names are fictional. The project uses original branding and does not use official NBA logos or player likenesses.
