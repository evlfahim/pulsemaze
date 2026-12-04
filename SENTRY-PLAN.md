# PulseMaze

> A browser maze where pulses (beats) reveal hidden paths, so rhythm is the mechanic, not just the music.

Task: PulseMaze: browser maze where pulses reveal hidden paths; better than generic mazes by making rhythm the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- beat-maze: adds a real maze grid with hidden walls instead of a single auto-advancing line, and makes the beat the reveal mechanic rather than a scoring garnish
- evlfahim/plan GearMaze: combines timing-gated gates with pulse-driven path reveal and a built-in level editor, plus keyboard-only accessibility
- 71ming/arcade-lab: one focused, polished game with local best scores and a level editor instead of a generic 11-game grab-bag
- Rhythm-Sanghi/AccessMaze: keyboard-only play, focus indicators and local evidence-style run stats built in from day one

## Features
- Grid maze where walls/paths are hidden until a pulse (beat) sweeps the grid and reveals a radius
- BPM-synced pulses with Web Audio synth (melody/bass/drums), tempo ramps per level
- Turn/move on the beat: stepping on-beat scores combo, off-beat steps cost energy
- Hidden-path reveal: pulses light up the corridor ahead of the player, fog-of-war style
- Level editor: paint walls, set BPM, place start/exit, export/import JSON levels
- Keyboard-only play (arrows/WASD + space), focus indicators, reduced-motion option
- Local best scores per level (localStorage), run stats (accuracy, combo, time)
- Procedural level generator with seeded RNG for endless mode
- Single-page app, no build step, runs from file:// or any static server

## Stack
Plain TypeScript-free web app (HTML/CSS/JS modules) with Web Audio API, no dependencies, no build step; optional tiny Node static server for local dev

## Becoming a plugin
Core logic (maze grid, pulse scheduler, scoring, level editor model) lives in a framework-free core module (src/core/) with no DOM access, so it can be wrapped as a browser extension, itch.io embed, or npm package; UI layer (src/ui/) consumes the core via a small event API

## Steps
- [x] 1. Scaffold project: index.html, src/core/, src/ui/, tests/, README.md; add a tiny static server (node server.js) and a test runner (node --test)
- [x] 2. Implement core maze model: grid, walls, start/exit, seeded RNG generator; unit-test generation and solvability
- [x] 3. Implement pulse scheduler: BPM-driven beat clock, pulse radius reveal, tempo ramps; unit-test beat timing and reveal radius
- [x] 4. Implement player movement: grid stepping, on-beat/off-beat scoring, combo, energy; unit-test scoring rules
- [x] 5. Build UI: canvas/DOM grid renderer, fog-of-war reveal, HUD (score, combo, BPM, energy), keyboard-only controls with focus indicators
- [ ] 6. Add Web Audio synth: melody/bass/drums synced to beat clock, reduced-motion/mute toggles; verify audio scheduling with a headless timing test
- [ ] 7. Add level editor: paint walls, set BPM/start/exit, JSON import/export, save to localStorage; unit-test editor model
- [ ] 8. Add local best scores and run stats (accuracy, max combo, time); unit-test persistence layer
- [ ] 9. Add endless mode with seeded procedural levels and difficulty ramp; unit-test determinism
- [ ] 10. Polish: light/dark theme, reduced-motion, mobile touch, accessibility audit (keyboard-only run, focus order)
- [ ] 11. Write README: how to run locally, how to play, how to turn core into a plugin (npm package / browser extension / embed)
