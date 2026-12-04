import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPulseClock, revealCells, pulseRadius, generateLevel } from '../src/core/index.js';

test('clock fires beats at 60000/bpm intervals', () => {
  const clock = createPulseClock({ bpm: 120, startTime: 0 });
  const r = clock.update(250); // 500ms per beat
  assert.equal(r.fired.length, 1);
  assert.equal(r.fired[0].index, 0);
  const r2 = clock.update(600);
  assert.equal(r2.fired.length, 1);
  assert.equal(r2.fired[0].index, 1);
});

test('clock fires multiple beats when time jumps', () => {
  const clock = createPulseClock({ bpm: 60, startTime: 0 });
  const r = clock.update(3500);
  assert.equal(r.fired.length, 4); // beats at 0,1000,2000,3000
});

test('tempo ramp increases BPM over rampBeats', () => {
  const clock = createPulseClock({ bpm: 60, rampTo: 120, rampBeats: 4, startTime: 0 });
  const r = clock.update(10000);
  const bpms = r.fired.map(f => f.bpm);
  assert.ok(bpms[0] < bpms[bpms.length - 1]);
  assert.equal(clock.bpm, 120);
});

test('phase is 0..1 within a beat', () => {
  const clock = createPulseClock({ bpm: 100, startTime: 0 });
  clock.update(0);
  const r = clock.update(300); // interval 600ms
  assert.ok(r.phase >= 0 && r.phase <= 1);
});

test('timeToNextBeat is non-negative', () => {
  const clock = createPulseClock({ bpm: 100, startTime: 0 });
  clock.update(0);
  assert.ok(clock.timeToNextBeat(0) >= 0);
});

test('reset re-anchors the clock', () => {
  const clock = createPulseClock({ bpm: 100, startTime: 0 });
  clock.update(5000);
  clock.reset(10000);
  assert.equal(clock.beatIndex, 0);
  assert.equal(clock.nextBeatTime, 10000);
});

test('revealCells returns cells within radius', () => {
  const lvl = generateLevel({ cols: 4, rows: 4, seed: 3 });
  const cells = revealCells(lvl, { x: 5, y: 5 }, 2);
  assert.ok(cells.length > 0);
  for (const c of cells) {
    const d = Math.hypot(c.x - 5, c.y - 5);
    assert.ok(d <= 2 + 1e-9);
  }
  // center included
  assert.ok(cells.some(c => c.x === 5 && c.y === 5));
});

test('revealCells clips at grid bounds', () => {
  const lvl = generateLevel({ cols: 4, rows: 4, seed: 3 });
  const cells = revealCells(lvl, { x: 0, y: 0 }, 3);
  for (const c of cells) {
    assert.ok(c.x >= 0 && c.y >= 0 && c.x < lvl.cols && c.y < lvl.rows);
  }
});

test('pulseRadius grows with combo and caps', () => {
  assert.equal(pulseRadius({ base: 2.5, combo: 0 }), 2.5);
  assert.ok(pulseRadius({ base: 2.5, combo: 5 }) > 2.5);
  assert.equal(pulseRadius({ base: 2.5, combo: 1000, max: 5 }), 5);
});
