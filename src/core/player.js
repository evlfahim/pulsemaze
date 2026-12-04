// Player movement: grid stepping, on-beat/off-beat scoring, combo, energy.
// Framework-free: no DOM access. Time is injected (ms).
import { isPath } from './maze.js';

export const DEFAULTS = {
  maxEnergy: 100,
  onBeatWindowMs: 120,      // window around a beat counted as "on-beat"
  onBeatScore: 10,
  offBeatScore: 2,
  comboBonusPerStep: 2,     // extra score per combo level on on-beat
  offBeatEnergyCost: 12,
  onBeatEnergyRegen: 4,
  maxCombo: 50,
};

export function createPlayer({ start, maxEnergy = DEFAULTS.maxEnergy } = {}) {
  if (!start) throw new Error('start required');
  return {
    x: start.x,
    y: start.y,
    energy: maxEnergy,
    maxEnergy,
    score: 0,
    combo: 0,
    maxCombo: 0,
    steps: 0,
    onBeat: 0,
    offBeat: 0,
    blocked: 0,
    dead: false,
  };
}

// Distance (ms) from nowMs to the nearest beat (last or next).
function nearestBeatDistance(clock, nowMs) {
  const next = clock.timeToNextBeat(nowMs);
  const last = clock.lastBeatTime != null ? nowMs - clock.lastBeatTime : Infinity;
  return Math.min(next, last);
}

// Try to step one cell. Returns a result object describing what happened.
export function move(player, grid, dx, dy, nowMs, clock, opts = {}) {
  const cfg = { ...DEFAULTS, ...opts };
  if (player.dead) return { moved: false, reason: 'dead', player };
  const nx = player.x + dx, ny = player.y + dy;
  if (!isPath(grid, nx, ny)) {
    player.blocked++;
    return { moved: false, reason: 'wall', player };
  }
  player.x = nx; player.y = ny;
  player.steps++;

  const dist = clock ? nearestBeatDistance(clock, nowMs) : Infinity;
  const onBeat = dist <= cfg.onBeatWindowMs;

  let gained = 0;
  if (onBeat) {
    player.combo++;
    player.maxCombo = Math.max(player.maxCombo, player.combo);
    player.onBeat++;
    gained = cfg.onBeatScore + Math.min(player.combo, cfg.maxCombo) * cfg.comboBonusPerStep;
    player.energy = Math.min(player.maxEnergy, player.energy + cfg.onBeatEnergyRegen);
  } else {
    player.combo = 0;
    player.offBeat++;
    gained = cfg.offBeatScore;
    player.energy = Math.max(0, player.energy - cfg.offBeatEnergyCost);
  }
  player.score += gained;
  if (player.energy <= 0) player.dead = true;

  return {
    moved: true,
    reason: 'ok',
    onBeat,
    beatDistanceMs: dist === Infinity ? null : dist,
    gained,
    combo: player.combo,
    energy: player.energy,
    score: player.score,
    dead: player.dead,
    player,
  };
}

// Accuracy = onBeat / (onBeat + offBeat), 0..1 (1 when no steps yet).
export function accuracy(player) {
  const total = player.onBeat + player.offBeat;
  return total === 0 ? 1 : player.onBeat / total;
}

// Run stats snapshot.
export function runStats(player) {
  return {
    score: player.score,
    steps: player.steps,
    onBeat: player.onBeat,
    offBeat: player.offBeat,
    blocked: player.blocked,
    combo: player.combo,
    maxCombo: player.maxCombo,
    accuracy: accuracy(player),
    energy: player.energy,
    dead: player.dead,
  };
}
