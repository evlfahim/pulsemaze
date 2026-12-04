import { test } from 'node:test';
import assert from 'node:assert/strict';
import { melodyNote, bassNote, drumsForBeat, eventsForBeat, scheduleBeats, midiToFreq, createPulseClock } from '../src/core/index.js';

test('midiToFreq: A4 = 440', () => {
  assert.ok(Math.abs(midiToFreq(69) - 440) < 1e-6);
});

test('melody is deterministic and in-scale', () => {
  const a = melodyNote(3), b = melodyNote(3);
  assert.equal(a.midi, b.midi);
  assert.ok(a.midi >= 60);
});

test('bass stays in root octave', () => {
  const n = bassNote(5);
  assert.ok(n.midi >= 48 && n.midi < 60);
});

test('drums: kick on beats 0 and 2, snare on 2, hat every beat', () => {
  const d0 = drumsForBeat(0).map(d => d.type);
  assert.ok(d0.includes('kick') && d0.includes('hat'));
  const d2 = drumsForBeat(2).map(d => d.type);
  assert.ok(d2.includes('kick') && d2.includes('snare'));
  const d1 = drumsForBeat(1).map(d => d.type);
  assert.ok(!d1.includes('kick') && !d1.includes('snare') && d1.includes('hat'));
});

test('eventsForBeat returns melody+bass+drums', () => {
  const e = eventsForBeat(4);
  assert.ok(e.melody.freq > 0 && e.bass.freq > 0 && e.drums.length >= 1);
});

test('scheduleBeats sorts by time and maps fired beats', () => {
  const clock = createPulseClock({ bpm: 120, startTime: 0 });
  const r = clock.update(1000);
  const sched = scheduleBeats(r.fired);
  assert.equal(sched.length, r.fired.length);
  for (let i = 1; i < sched.length; i++) assert.ok(sched[i].time >= sched[i-1].time);
});

test('headless timing: beats fire at 60000/bpm spacing', () => {
  const clock = createPulseClock({ bpm: 100, startTime: 0 });
  const r = clock.update(6000);
  const times = r.fired.map(f => f.time);
  for (let i = 1; i < times.length; i++) {
    assert.ok(Math.abs((times[i] - times[i-1]) - 600) < 1e-6);
  }
});
