# Retro Hoops

A mobile-first arcade basketball game prototype built with HTML Canvas and vanilla JavaScript.

**Play locally:** open the project with a local development server (for example, VS Code Live Server), then visit the served address on your phone or computer. ES modules require a local web server; opening `index.html` directly may not work.

## Controls
- **Left side:** hold and drag the virtual joystick to move your player.
- **Right side:** tap to pass to a teammate.
- **Right side:** swipe upward to shoot.
- **Pause:** use the pause button in the top-right.

## Current prototype
- Responsive canvas basketball court.
- Five players per side and a sixth-man roster slot.
- Fictional city-based teams (Boston Bees, Los Angeles Stars, Chicago Forge, New York Empire, Miami Waves, Golden State Comets, Dallas Outlaws, Philadelphia Liberty).
- Basic movement, passing, shooting, shot scoring, game clock and pause/restart.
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

## Next development milestones
1. Improve possession changes, rebounds, steals and defensive AI.
2. Add player selection and sixth-man substitutions.
3. Add player attributes, stamina and shot types.
4. Add menus, team selection, settings and game modes.
5. Replace placeholder player shapes with original sprite art and animations.
6. Add sound effects, polish and persistent settings.

## Notes
This is an early playable foundation, not a finished or balanced basketball simulation. The game uses original fictional team identities and does not use official NBA logos or player likenesses.
