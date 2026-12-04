import test from 'node:test';
import assert from 'node:assert/strict';
import { createScoreStore, levelKey, SCORES_VERSION } from '../src/core/scores.js';

function memStorage() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k,v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

test('levelKey is stable and includes seed', () => {
  const a = levelKey({ cols: 9, rows: 9, bpm: 100, seed: 7 });
  const b = levelKey({ cols: 9, rows: 9, bpm: 100, seed: 7 });
  const c = levelKey({ cols: 9, rows: 9, bpm: 100, seed: 8 });
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test('recordRun creates entry and keeps bests', () => {
  const s = createScoreStore({ storage: memStorage() });
  const r1 = s.recordRun('k', { score: 100, maxCombo: 5, accuracy: 0.8, timeMs: 5000 });
  assert.equal(r1.bestScore, 100);
  assert.equal(r1.runs, 1);
  const r2 = s.recordRun('k', { score: 50, maxCombo: 8, accuracy: 0.6, timeMs: 4000 });
  assert.equal(r2.bestScore, 100);
  assert.equal(r2.bestCombo, 8);
  assert.equal(r2.bestAccuracy, 0.8);
  assert.equal(r2.bestTimeMs, 4000);
  assert.equal(r2.runs, 2);
});

test('getBest returns null for unknown key', () => {
  const s = createScoreStore({ storage: memStorage() });
  assert.equal(s.getBest('nope'), null);
});

test('persistence across store instances sharing storage', () => {
  const storage = memStorage();
  createScoreStore({ storage }).recordRun('k', { score: 42, maxCombo: 2, accuracy: 1, timeMs: 1000 });
  const s2 = createScoreStore({ storage });
  assert.equal(s2.getBest('k').bestScore, 42);
});

test('corrupt storage falls back to empty', () => {
  const storage = memStorage();
  storage.setItem('pulsemaze.scores.v1', 'not json{');
  const s = createScoreStore({ storage });
  assert.equal(s.getBest('k'), null);
  assert.deepEqual(s.listBests(), {});
});

test('clear removes all entries', () => {
  const s = createScoreStore({ storage: memStorage() });
  s.recordRun('a', { score: 1, maxCombo: 1, accuracy: 1, timeMs: 1 });
  s.clear();
  assert.deepEqual(s.listBests(), {});
});

test('recordRun requires key and stats', () => {
  const s = createScoreStore({ storage: memStorage() });
  assert.throws(() => s.recordRun('', {}));
  assert.throws(() => s.recordRun('k', null));
});

test('SCORES_VERSION exported', () => {
  assert.equal(SCORES_VERSION, 1);
});
