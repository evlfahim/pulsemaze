import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlayer, move, accuracy, runStats, createPulseClock, generateLevel } from '../src/core/index.js';

function flatGrid(cols, rows) {
  const cells = Array.from({ length: rows }, () => new Array(cols).fill(0));
  return { cols, rows, cells };
}

test('move steps onto a path cell', () => {
  const grid = flatGrid(5, 5);
  const p = createPlayer({ start: { x: 1, y: 1 } });
  const clock = createPulseClock({ bpm: 120, startTime: 0 });
  clock.update(0);
  const r = move(p, grid, 1, 0, 0, clock);
  assert.equal(r.moved, true);
  assert.equal(p.x, 2);
  assert.equal(p.steps, 1);
});

test('move blocked by wall does not step or score', () => {
  const grid = flatGrid(5, 5);
  grid.cells[1][2] = 1; // wall
  const p = createPlayer({ start: { x: 1, y: 1 } });
  const r = move(p, grid, 1, 0, 0, null);
  assert.equal(r.moved, false);
  assert.equal(r.reason, 'wall');
  assert.equal(p.x, 1);
  assert.equal(p.blocked, 1);
  assert.equal(p.score, 0);
});

test('on-beat step increases combo and score', () => {
  const grid = flatGrid(5, 5);
  const p = createPlayer({ start: { x: 1, y: 1 } });
  const clock = createPulseClock({ bpm: 120, startTime: 0 });
  clock.update(0);
  const r = move(p, grid, 1, 0, 0, clock); // exactly on beat 0
  assert.equal(r.onBeat, true);
  assert.equal(p.combo, 1);
  assert.ok(r.gained > 10); // base + combo bonus
});

test('off-beat step resets combo and costs energy', () => {
  const grid = flatGrid(5, 5);
  const p = createPlayer({ start: { x: 1, y: 1 } });
  const clock = createPulseClock({ bpm: 60, startTime: 0 }); // 1000ms interval
  clock.update(0);
  move(p, grid, 1, 0, 0, clock); // on-beat
  const r = move(p, grid, 1, 0, 500, clock); // mid-beat, off
  assert.equal(r.onBeat, false);
  assert.equal(p.combo, 0);
  assert.ok(p.energy < 100);
});

test('energy reaching zero kills player', () => {
  const grid = flatGrid(5, 5);
  const p = createPlayer({ start: { x: 1, y: 1 }, maxEnergy: 10 });
  const clock = createPulseClock({ bpm: 60, startTime: 0 });
  clock.update(0);
  move(p, grid, 1, 0, 500, clock); // off-beat, -12 energy -> dead
  assert.equal(p.dead, true);
  const r = move(p, grid, 1, 0, 500, clock);
  assert.equal(r.reason, 'dead');
});

test('accuracy and runStats reflect steps', () => {
  const grid = flatGrid(5, 5);
  const p = createPlayer({ start: { x: 1, y: 1 } });
  const clock = createPulseClock({ bpm: 120, startTime: 0 });
  clock.update(0);
  move(p, grid, 1, 0, 0, clock);
  move(p, grid, 1, 0, 250, clock); // off-beat (interval 500, window 120)
  const stats = runStats(p);
  assert.equal(stats.steps, 2);
  assert.equal(stats.onBeat, 1);
  assert.equal(stats.offBeat, 1);
  assert.equal(accuracy(p), 0.5);
  assert.equal(stats.maxCombo, 1);
});

test('move works on a generated maze', () => {
  const level = generateLevel({ cols: 4, rows: 4, seed: 7 });
  const p = createPlayer({ start: level.start });
  const clock = createPulseClock({ bpm: 100, startTime: 0 });
  clock.update(0);
  // step in any valid direction
  let moved = false;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const r = move(p, level, dx, dy, 0, clock);
    if (r.moved) { moved = true; break; }
  }
  assert.ok(moved);
});
