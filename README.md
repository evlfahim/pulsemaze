# PulseMaze

**A browser maze where pulses (beats) reveal hidden paths — rhythm is the mechanic, not just the music.**

![PulseMaze desktop](docs/screenshots/desktop.png)

![PulseMaze mobile](docs/screenshots/mobile.png)

## Why PulseMaze?

Most rhythm games are a single auto-advancing line; most mazes are static. PulseMaze fuses the two: the beat is the reveal mechanic.

| | PulseMaze | Generic maze | Beat-maze | Rhythm-Sanghi/AccessMaze |
|---|---|---|---|---|
| Maze grid with hidden walls | ✅ | ✅ | ❌ | ✅ |
| Beat-driven path reveal (fog-of-war) | ✅ | ❌ | ❌ | ❌ |
| On-beat stepping scoring (combo/energy) | ✅ | ❌ | ✅ | ❌ |
| Web Audio synth synced to beat clock | ✅ | ❌ | ✅ | ❌ |
| Level editor (paint walls, BPM, start/exit, JSON) | ✅ | ❌ | ❌ | ❌ |
| Keyboard-only + focus indicators | ✅ | ❌ | ❌ | ✅ |
| Local best scores & run stats | ✅ | ❌ | ❌ | ✅ |
| Seeded procedural endless mode | ✅ | ❌ | ❌ | ❌ |
| No build step / zero dependencies | ✅ | ✅ | ✅ | ✅ |

## Features

- **Grid maze** — walls/paths hidden until a pulse sweeps the grid and reveals a radius around the player
- **BPM-synced pulses** — Web Audio synth (melody/bass/drums), tempo ramps per level
- **On-beat movement** — stepping on-beat builds combo and score; off-beat steps cost energy
- **Fog-of-war reveal** — pulses light up the corridor ahead of the player
- **Level editor** — paint walls, set BPM, place start/exit, export/import JSON
- **Keyboard-only play** — arrows/WASD + Space, focus indicators, reduced-motion option
- **Local best scores** — per-level best score, max combo, accuracy and time (localStorage)
- **Endless mode** — seeded procedural levels with difficulty ramp
- **Single-page app** — no build step, runs from `file://` or any static server

## Install & run

Requires Node.js (for the dev server and tests). The game itself is plain HTML/CSS/JS modules — no build step, no dependencies.

```sh
npm install        # (optional — no dependencies to install)
npm start          # tiny static server on http://localhost:8080/
```

Or just open `index.html` directly in a browser.

## Tests

```sh
npm test           # node --test tests/
```

## Play

- **Arrow keys / WASD** — move
- **Space** — pulse (manual reveal)
- **E** — level editor
- **Enter** — next level (endless mode)
- **R** — restart current level

Beats fire on a BPM-synced clock; each beat reveals a radius of hidden walls around the player. Stepping on-beat builds combo and score; off-beat steps cost energy. Reach the exit before energy runs out.

### Best scores & run stats

When a run ends (win or energy depletion), the run is recorded to localStorage (`pulsemaze.scores.v1`) keyed by level (`cols x rows @ bpm, seed`). The HUD shows the best score, max combo, best accuracy and best time for the current level.

### Endless mode

Press the **Endless** button to start a seeded procedural run. Each level grows the maze, raises BPM and the tempo ramp. Press **Enter** after a win to advance; **R** restarts the current level. Deterministic per seed: `generateEndlessLevel({ seed, index })`.

### Level editor

Press **E** (or the Editor button) to open the editor. Paint walls by dragging, switch to **Set start** / **Set exit** modes, adjust BPM with the +/- buttons, then **Export JSON** (clipboard) or **Import JSON** (paste). **Save** stores the level in localStorage; **Play** starts a run with the edited level.

## Layout

- `src/core/` — framework-free logic (maze, pulses, scoring, scores, editor model, endless, audio, theme), no DOM access
- `src/ui/` — DOM/canvas UI consuming the core
- `tests/` — node:test unit tests
- `server.js` — dependency-free static dev server

## Core API (framework-free)

Everything in `src/core/` is plain ES modules with no DOM access; time and storage are injected, so it is fully testable in Node.

```js
import {
  CORE_VERSION,
  // maze
  createGrid, buildPerfectMaze, generateLevel, findPath, isSolvable, inBounds, isPath, CELL,
  // pulses
  createPulseClock, revealCells, pulseRadius,
  // player
  createPlayer, move, accuracy, runStats, PLAYER_DEFAULTS,
  // scores
  createScoreStore, levelKey, SCORES_VERSION,
  // audio
  SCALE, midiToFreq, melodyNote, bassNote, drumsForBeat, eventsForBeat, scheduleBeats,
  // editor
  createEditor, toggleWall, setWall, setStart, setExit, setBpm, isSolvableEditor,
  toJSON, fromJSON, editorToLevel, EDITOR_VERSION,
  // endless
  difficultyFor, generateEndlessLevel, endlessSolvable,
  // theme
  THEME_KEY, resolveTheme, toggleTheme, applyTheme,
  // rng
  createRng, hashSeed,
} from './src/core/index.js';
```

## Plugin path

The core in `src/core/` has no DOM access and can be wrapped as an npm package, browser extension, or itch.io embed.

### npm package

The core is already a plain ES-module package (`"type": "module"`). To publish/consume it:

1. Add an `exports` map and `main`/`module` entry pointing at `src/core/index.js` (e.g. `"exports": { ".": "./src/core/index.js" }`).
2. `npm pack` and install the tarball, or publish to a registry.
3. Consumers import the core directly:

```js
import { generateLevel, createPulseClock, createPlayer, move } from 'pulsemaze/core';
```

Because the core never touches `window`/`document`/`localStorage`, it runs in Node, workers, Deno, Bun, and browsers alike. Storage and time are injected (`createScoreStore({ storage })`, `clock.update(nowMs)`), so consumers can wire their own persistence and clock.

### Browser extension

Wrap the core in a content script or extension page:

- **Manifest V3**: add `src/core/` as a module (`"type": "module"` in the extension's `package.json` or a `<script type="module">` in the page).
- Use the core for maze generation, beat scheduling and scoring; render with the extension's own DOM/canvas.
- Inject `localStorage` (or `chrome.storage.local`) as the `storage` argument to `createScoreStore`, and the extension's clock as `nowMs` to `createPulseClock`.
- No build step required — ship the `src/core/` files as-is.

### itch.io embed / iframe

The game is a single static page (`index.html` + `src/`), so it can be embedded directly:

```html
<iframe src="https://your-host/pulsemaze/" width="100%" height="640" frameborder="0"></iframe>
```

Or serve `index.html` from any static host (GitHub Pages, Netlify, itch.io HTML5). For a custom embed, import the core and render your own UI — the core has no DOM dependencies, so it works inside any host page.

## Accessibility & polish

- Light/dark theme toggle (persisted to localStorage, falls back to `prefers-color-scheme`)
- Reduced-motion toggle (persisted via body class; also honors `prefers-reduced-motion`)
- Touch controls (arrow buttons + pulse) shown on coarse pointers / small screens
- Keyboard-only play: arrows/WASD, Space, E, R, Enter; skip link; focus-visible indicators; editor dialog traps focus via Escape and returns focus to the trigger
- HUD uses `role="meter"` for energy and `aria-live="polite"` for updates

## Audio

Web Audio synth (melody/bass/drums) synced to the beat clock. Melody walks a minor pentatonic scale per beat, bass plays the bar root, drums fire kick/snare/hat per bar. Mute toggle in the footer. Reduced-motion toggle disables pulse flash animation.

Core audio logic (`src/core/audio.js`) is framework-free and headless-testable; the Web Audio wrapper (`src/ui/audio.js`) injects the AudioContext so it can be stubbed in tests.

## License

MIT
