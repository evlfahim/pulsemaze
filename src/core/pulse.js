// Pulse scheduler: BPM-driven beat clock, tempo ramps, pulse reveal radius.
// Framework-free: no DOM access. Time is injected (ms) so it is fully testable.

// Euclidean reveal: all cells within `radius` cells of center (inclusive).
export function revealCells(grid, center, radius) {
  const out = [];
  const r = Math.ceil(radius);
  for (let y = Math.max(0, center.y - r); y <= Math.min(grid.rows - 1, center.y + r); y++) {
    for (let x = Math.max(0, center.x - r); x <= Math.min(grid.cols - 1, center.x + r); x++) {
      const dx = x - center.x, dy = y - center.y;
      if (dx * dx + dy * dy <= radius * radius + 1e-9) out.push({ x, y });
    }
  }
  return out;
}

// Beat clock. Time is injected via update(nowMs). Beats fire at interval 60000/bpm.
// Optional tempo ramp: bpm increases linearly from bpm to rampTo over rampBeats beats.
export function createPulseClock({ bpm = 100, rampTo = null, rampBeats = 16, startTime = 0 } = {}) {
  if (!(bpm > 0)) throw new Error('bpm must be > 0');
  if (rampTo != null && !(rampTo > 0)) throw new Error('rampTo must be > 0');
  const state = {
    bpm,
    rampTo,
    rampBeats: Math.max(1, rampBeats | 0),
    startTime,
    beatIndex: 0,
    nextBeatTime: startTime,
    lastBeatTime: null,
    lastBeatIndex: -1,
  };

  function bpmAtBeat(index) {
    if (state.rampTo == null) return state.bpm;
    const t = Math.min(1, index / state.rampBeats);
    return state.bpm + (state.rampTo - state.bpm) * t;
  }

  function intervalMs(index) {
    return 60000 / bpmAtBeat(index);
  }

  // Advance the clock to nowMs. Returns pulses fired since last call.
  function update(nowMs) {
    const fired = [];
    let guard = 0;
    while (nowMs >= state.nextBeatTime && guard++ < 10000) {
      fired.push({ index: state.beatIndex, time: state.nextBeatTime, bpm: bpmAtBeat(state.beatIndex) });
      state.lastBeatTime = state.nextBeatTime;
      state.lastBeatIndex = state.beatIndex;
      state.beatIndex++;
      state.nextBeatTime += intervalMs(state.beatIndex - 1);
    }
    const elapsed = nowMs - state.startTime;
    const interval = intervalMs(state.beatIndex);
    const phase = interval > 0 ? Math.min(1, Math.max(0, (nowMs - (state.nextBeatTime - interval)) / interval)) : 0;
    return {
      fired,
      beatIndex: state.beatIndex,
      phase,
      bpm: bpmAtBeat(state.beatIndex),
      nextBeatTime: state.nextBeatTime,
      elapsed,
    };
  }

  // Time until next beat (ms), clamped >= 0.
  function timeToNextBeat(nowMs) {
    return Math.max(0, state.nextBeatTime - nowMs);
  }

  // Snap: re-anchor the clock (e.g. after a level restart).
  function reset(startTime = 0) {
    state.startTime = startTime;
    state.beatIndex = 0;
    state.nextBeatTime = startTime;
    state.lastBeatTime = null;
    state.lastBeatIndex = -1;
  }

  return {
    update,
    timeToNextBeat,
    reset,
    get beatIndex() { return state.beatIndex; },
    get bpm() { return bpmAtBeat(state.beatIndex); },
    get nextBeatTime() { return state.nextBeatTime; },
    get lastBeatTime() { return state.lastBeatTime; },
  };
}

// Pulse radius: base radius in cells, grows slightly with combo (capped).
export function pulseRadius({ base = 2.5, combo = 0, max = 5, perCombo = 0.1 } = {}) {
  return Math.min(max, base + Math.max(0, combo) * perCombo);
}
