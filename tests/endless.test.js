import { test } from 'node:test';
import assert from 'node:assert/strict';
import { difficultyFor, generateEndlessLevel, endlessSolvable } from '../src/core/endless.js';

test('difficulty ramp increases with index', () => {
  const d0 = difficultyFor(0), d5 = difficultyFor(5), d10 = difficultyFor(10);
  assert.ok(d5.bpm > d0.bpm);
  assert.ok(d10.bpm > d5.bpm);
  assert.ok(d10.cols >= d0.cols);
  assert.ok(d10.rampTo > d10.bpm);
});

test('difficulty clamps at max', () => {
  const d = difficultyFor(100);
  assert.equal(d.cols, 15);
  assert.equal(d.bpm, 180);
  assert.equal(d.rampTo, 220);
});

test('generateEndlessLevel is deterministic for same seed+index', () => {
  const a = generateEndlessLevel({ seed: 42, index: 3 });
  const b = generateEndlessLevel({ seed: 42, index: 3 });
  assert.equal(a.seed, b.seed);
  assert.deepEqual(a.cells, b.cells);
  assert.deepEqual(a.start, b.start);
  assert.deepEqual(a.exit, b.exit);
  assert.equal(a.bpm, b.bpm);
});

test('different seeds/indices give different levels', () => {
  const a = generateEndlessLevel({ seed: 1, index: 0 });
  const b = generateEndlessLevel({ seed: 2, index: 0 });
  const c = generateEndlessLevel({ seed: 1, index: 1 });
  assert.notDeepEqual(a.cells, b.cells);
  assert.notDeepEqual(a.cells, c.cells);
});

test('endless levels are solvable across indices', () => {
  for (let i = 0; i < 10; i++) {
    const lvl = generateEndlessLevel({ seed: 7, index: i });
    assert.ok(endlessSolvable(lvl), `level ${i} solvable`);
  }
});

test('endless level carries ramp metadata', () => {
  const lvl = generateEndlessLevel({ seed: 5, index: 2 });
  assert.equal(lvl.endless, true);
  assert.equal(lvl.endlessIndex, 2);
  assert.ok(lvl.rampTo > lvl.bpm);
  assert.ok(lvl.rampBeats >= 1);
});
