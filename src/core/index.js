// Framework-free core: no DOM access. Wraps maze, pulses, scoring, editor model.
export const CORE_VERSION = '0.3.0';
export { createRng, hashSeed } from './rng.js';
export {
  CELL,
  createGrid,
  inBounds,
  isPath,
  buildPerfectMaze,
  findPath,
  isSolvable,
  generateLevel,
} from './maze.js';
export { revealCells, createPulseClock, pulseRadius } from './pulse.js';
export { createPlayer, move, accuracy, runStats, DEFAULTS as PLAYER_DEFAULTS } from './player.js';
