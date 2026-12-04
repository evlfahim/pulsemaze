// Audio scheduler: framework-free, no DOM/AudioContext access.
// Maps beat indices to melody/bass/drum events. Time is injected so it is testable.

// Minor pentatonic scale (semitones from root).
export const SCALE = [0, 3, 5, 7, 10];

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Deterministic melody: walks the scale by beat index (seeded pattern).
export function melodyNote(beatIndex, { root = 60, scale = SCALE } = {}) {
  const step = (beatIndex * 7 + Math.floor(beatIndex / 4) * 3) % (scale.length * 2);
  const octave = Math.floor(step / scale.length);
  const semitone = scale[step % scale.length];
  const midi = root + 12 + semitone + octave * 12;
  return { midi, freq: midiToFreq(midi), semitone };
}

// Bass: root note of the current "bar" (4 beats), one octave down.
export function bassNote(beatIndex, { root = 48, scale = SCALE } = {}) {
  const bar = Math.floor(beatIndex / 4);
  const degree = scale[bar % scale.length];
  const midi = root + degree;
  return { midi, freq: midiToFreq(midi), degree };
}

// Drums: kick on beats 0 and 2 of each bar, hat on off-beats (every beat), snare on beat 2.
export function drumsForBeat(beatIndex) {
  const inBar = beatIndex % 4;
  const drums = [];
  if (inBar === 0 || inBar === 2) drums.push({ type: 'kick' });
  if (inBar === 2) drums.push({ type: 'snare' });
  drums.push({ type: 'hat' });
  return drums;
}

// Build the full event list for a beat.
export function eventsForBeat(beatIndex, opts = {}) {
  return {
    beatIndex,
    melody: melodyNote(beatIndex, opts),
    bass: bassNote(beatIndex, opts),
    drums: drumsForBeat(beatIndex),
  };
}

// Schedule events for all beats fired by a clock update.
// Returns [{ time, beatIndex, events }] sorted by time.
export function scheduleBeats(fired, opts = {}) {
  return fired.map((f) => ({
    time: f.time,
    beatIndex: f.index,
    events: eventsForBeat(f.index, opts),
  })).sort((a, b) => a.time - b.time);
}
