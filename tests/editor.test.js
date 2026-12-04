import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createEditor, toggleWall, setWall, setStart, setExit, setBpm,
  isSolvableEditor, toJSON, fromJSON, editorToLevel,
} from '../src/core/index.js';

test('editor creates grid with start/exit', () => {
  const ed = createEditor({ cols: 5, rows: 5, bpm: 120 });
  assert.equal(ed.cols, 5);
  assert.equal(ed.bpm, 120);
  assert.ok(ed.start); assert.ok(ed.exit);
  assert.ok(isSolvableEditor(ed));
});

test('toggleWall flips and guards start/exit', () => {
  const ed = createEditor({ cols: 5, rows: 5 });
  assert.equal(toggleWall(ed, 2, 2), true);
  assert.equal(ed.cells[2][2], 1);
  assert.equal(toggleWall(ed, 2, 2), true);
  assert.equal(ed.cells[2][2], 0);
  assert.equal(toggleWall(ed, ed.start.x, ed.start.y), false);
  assert.equal(toggleWall(ed, ed.exit.x, ed.exit.y), false);
});

test('setStart/setExit validate bounds and walls', () => {
  const ed = createEditor({ cols: 5, rows: 5 });
  setWall(ed, 2, 2, true);
  assert.equal(setStart(ed, 2, 2), false);
  assert.equal(setStart(ed, 2, 3), true);
  assert.equal(setExit(ed, 2, 3), false); // same as start
  assert.equal(setExit(ed, 4, 4), true);
});

test('setBpm clamps', () => {
  const ed = createEditor({ cols: 5, rows: 5, bpm: 100 });
  assert.equal(setBpm(ed, 500), 240);
  assert.equal(setBpm(ed, 10), 40);
  assert.equal(setBpm(ed, 'abc'), 100);
});

test('solvability reflects walls', () => {
  const ed = createEditor({ cols: 5, rows: 5 });
  // wall off exit column
  for (let y = 0; y < 5; y++) setWall(ed, 4, y, true);
  // exit at (3,3)? move exit to (3,3)
  setExit(ed, 3, 3);
  assert.equal(isSolvableEditor(ed), true);
  for (let y = 0; y < 5; y++) setWall(ed, 2, y, true);
  assert.equal(isSolvableEditor(ed), false);
});

test('JSON round-trip', () => {
  const ed = createEditor({ cols: 5, rows: 5, bpm: 130, seed: 42 });
  toggleWall(ed, 2, 2);
  const json = toJSON(ed);
  const ed2 = fromJSON(JSON.parse(JSON.stringify(json)));
  assert.equal(ed2.bpm, 130);
  assert.equal(ed2.seed, 42);
  assert.equal(ed2.cells[2][2], 1);
  assert.deepEqual(ed2.start, ed.start);
  assert.deepEqual(ed2.exit, ed.exit);
});

test('fromJSON rejects invalid', () => {
  assert.throws(() => fromJSON(null));
  assert.throws(() => fromJSON({ cols: 2, rows: 2, cells: [] }));
  assert.throws(() => fromJSON({ cols: 5, rows: 5, cells: [[0]], start: {x:1,y:1}, exit:{x:3,y:3} }));
});

test('editorToLevel produces game-ready level', () => {
  const ed = createEditor({ cols: 5, rows: 5, bpm: 110, seed: 7 });
  const lvl = editorToLevel(ed);
  assert.equal(lvl.bpm, 110);
  assert.equal(lvl.cells.length, 5);
  assert.ok(lvl.start && lvl.exit);
});
