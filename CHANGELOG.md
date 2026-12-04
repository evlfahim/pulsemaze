# Changelog

All notable changes to PulseMaze are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-05

First public release.

### Added

- Grid maze with hidden walls/paths, revealed by BPM-synced pulses (fog-of-war radius)
- Web Audio synth (melody/bass/drums) synced to the beat clock, with tempo ramps per level
- On-beat movement scoring: combo, energy, accuracy, max combo, time
- Seeded procedural level generator (deterministic) with solvability checks
- Level editor: paint walls, set BPM, place start/exit, JSON import/export, localStorage save
- Local best scores per level (localStorage)
- Endless mode: seeded procedural levels with difficulty ramp (size, BPM, ramp)
- Keyboard-only play (arrows/WASD + Space), focus indicators, skip link, aria-live HUD, `role="meter"` energy
- Light/dark theme toggle, reduced-motion option, mobile touch controls
- Framework-free core (`src/core/`) with no DOM access — usable as npm package, browser extension, or itch.io embed
- Tiny dependency-free static dev server (`server.js`)
- Unit test suite (`node --test`)
