# PulseMaze

A browser maze where pulses (beats) reveal hidden paths — rhythm is the mechanic, not just the music.

## Run locally

```sh
npm start          # tiny static server on http://localhost:8080/
# or just open index.html (no build step)
```

## Test

```sh
npm test           # node --test tests/
```

## Play

Arrow keys / WASD to move, Space to pulse, E for the level editor. Beats reveal hidden walls; stepping on-beat builds combo.

### Best scores & run stats
When a run ends (win or energy depletion), the run is recorded to localStorage (`pulsemaze.scores.v1`) keyed by level (`cols x rows @ bpm, seed`). The HUD shows the best score, max combo, best accuracy and best time for the current level.

### Endless mode
Press the **Endless** button (or toggle it) to start a seeded procedural run. Each level grows the maze, raises BPM and the tempo ramp. Press **Enter** after a win to advance to the next level; **R** restarts the current level. Deterministic per seed: `generateEndlessLevel({ seed, index })`.

### Level editor
Press **E** (or the Editor button) to open the editor. Paint walls by dragging, switch to **Set start** / **Set exit** modes, adjust BPM with the +/- buttons, then **Export JSON** (clipboard) or **Import JSON** (paste). **Save** stores the level in localStorage; **Play** starts a run with the edited level.

## Layout

- `src/core/` — framework-free logic (maze, pulses, scoring, scores, editor model, endless), no DOM
- `src/ui/` — DOM/canvas UI consuming the core
- `tests/` — node:test unit tests
- `server.js` — dependency-free static dev server

## Plugin path

The core in `src/core/` has no DOM access and can be wrapped as an npm package, browser extension, or itch.io embed.

## Accessibility & polish
- Light/dark theme toggle (persisted to localStorage, falls back to `prefers-color-scheme`)
- Reduced-motion toggle (persisted via body class; also honors `prefers-reduced-motion`)
- Touch controls (arrow buttons + pulse) shown on coarse pointers / small screens
- Keyboard-only play: arrows/WASD, Space, E, R, Enter; skip link; focus-visible indicators; editor dialog traps focus via Escape and returns focus to the trigger
- HUD uses `role="meter"` for energy and `aria-live="polite"` for updates

## Audio
Web Audio synth (melody/bass/drums) synced to the beat clock. Melody walks a minor pentatonic scale per beat, bass plays the bar root, drums fire kick/snare/hat per bar. Mute toggle in the footer. Reduced-motion toggle disables pulse flash animation.

Core audio logic (`src/core/audio.js`) is framework-free and headless-testable; the Web Audio wrapper (`src/ui/audio.js`) injects the AudioContext so it can be stubbed in tests.
