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

### Level editor
Press **E** (or the Editor button) to open the editor. Paint walls by dragging, switch to **Set start** / **Set exit** modes, adjust BPM with the +/- buttons, then **Export JSON** (clipboard) or **Import JSON** (paste). **Save** stores the level in localStorage; **Play** starts a run with the edited level.

## Layout

- `src/core/` — framework-free logic (maze, pulses, scoring, editor model), no DOM
- `src/ui/` — DOM/canvas UI consuming the core
- `tests/` — node:test unit tests
- `server.js` — dependency-free static dev server

## Plugin path

The core in `src/core/` has no DOM access and can be wrapped as an npm package, browser extension, or itch.io embed.

## Audio
Web Audio synth (melody/bass/drums) synced to the beat clock. Melody walks a minor pentatonic scale per beat, bass plays the bar root, drums fire kick/snare/hat per bar. Mute toggle in the footer. Reduced-motion toggle disables pulse flash animation.

Core audio logic (`src/core/audio.js`) is framework-free and headless-testable; the Web Audio wrapper (`src/ui/audio.js`) injects the AudioContext so it can be stubbed in tests.
