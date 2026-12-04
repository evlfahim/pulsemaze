// Endless mode: seeded procedural levels with a difficulty ramp.
// Framework-free: no DOM access. Deterministic for a given (seed, index).
import { createRng, hashSeed } from './rng.js';
import { generateLevel, isSolvable } from './maze.js';

// Difficulty ramp: each level grows the maze, raises BPM and the tempo ramp.
export function difficultyFor(index) {
  const i = Math.max(0, index | 0);
  const cols = Math.min(15, 7 + Math.floor(i / 2));
  const rows = Math.min(15, 7 + Math.floor(i / 2));
  const bpm = Math.min(180, 92 + i * 6);
  const rampTo = Math.min(220, bpm + 24 + i * 4);
  const rampBeats = 24 + Math.min(24, i * 2);
  return { index: i, cols, rows, bpm, rampTo, rampBeats };
}

// Deterministic level for a given seed + index.
export function generateEndlessLevel({ seed = 1, index = 0 } = {}) {
  const d = difficultyFor(index);
  const levelSeed = hashSeed(`endless:${seed}:${d.index}`);
  const level = generateLevel({ cols: d.cols, rows: d.rows, seed: levelSeed, bpm: d.bpm });
  level.endless = true;
  level.endlessIndex = d.index;
  level.rampTo = d.rampTo;
  level.rampBeats = d.rampBeats;
  level.seed = levelSeed;
  return level;
}

// Check solvability of an endless level (sanity helper).
export function endlessSolvable(level) {
  return isSolvable(level, level.start, level.exit);
}
