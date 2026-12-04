import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashSeed, generateLevel, isSolvable, findPath, CELL } from '../src/core/index.js';

test('rng is deterministic', () => {
  const a = createRng(42), b = createRng(42);
  for (let i = 0; i < 10; i++) assert.equal(a(), b());
});

test('hashSeed is stable and differs by string', () => {
  assert.equal(hashSeed('maze'), hashSeed('maze'));
  assert.notEqual(hashSeed('maze'), hashSeed('maze2'));
});

test('generateLevel produces a solvable maze', () => {
  for (const seed of [1, 7, 42, 1337]) {
    const lvl = generateLevel({ cols: 6, rows: 6, seed });
    assert.equal(lvl.cols, 13);
    assert.equal(lvl.rows, 13);
    assert.ok(isSolvable(lvl, lvl.start, lvl.exit));
    const path = findPath(lvl, lvl.start, lvl.exit);
    assert.ok(path.length >= 2);
    assert.deepEqual(path[0], lvl.start);
    assert.deepEqual(path[path.length - 1], lvl.exit);
  }
});

test('same seed gives identical maze', () => {
  const a = generateLevel({ cols: 5, rows: 5, seed: 99 });
  const b = generateLevel({ cols: 5, rows: 5, seed: 99 });
  assert.deepEqual(a.cells, b.cells);
});

test('different seeds give different mazes', () => {
  const a = generateLevel({ cols: 5, rows: 5, seed: 1 });
  const b = generateLevel({ cols: 5, rows: 5, seed: 2 });
  assert.notDeepEqual(a.cells, b.cells);
});

test('start and exit are PATH cells', () => {
  const lvl = generateLevel({ cols: 4, rows: 4, seed: 5 });
  assert.equal(lvl.cells[lvl.start.y][lvl.start.x], CELL.PATH);
  assert.equal(lvl.cells[lvl.exit.y][lvl.exit.x], CELL.PATH);
});
