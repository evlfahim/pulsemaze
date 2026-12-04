// Web Audio engine: melody/bass/drums synced to the beat clock.
// Framework-free-ish: AudioContext is injected so it is testable headlessly.
import { eventsForBeat, scheduleBeats } from '../core/audio.js';

export function createAudioEngine({ ctx = null, muted = false, volume = 0.5 } = {}) {
  let audioCtx = ctx;
  let isMuted = muted;
  let master = null;

  function ensureCtx() {
    if (!audioCtx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (!master && audioCtx) {
      master = audioCtx.createGain();
      master.gain.value = volume;
      master.connect(audioCtx.destination);
    }
    return audioCtx;
  }

  async function resume() {
    const c = ensureCtx();
    if (c && c.state === 'suspended') await c.resume();
    return c;
  }

  function setMuted(m) {
    isMuted = !!m;
    if (master) master.gain.value = isMuted ? 0 : volume;
  }

  function setVolume(v) {
    volume = v;
    if (master) master.gain.value = isMuted ? 0 : volume;
  }

  function tone({ freq, time, dur = 0.18, type = 'triangle', gain = 0.25 }) {
    const c = ensureCtx();
    if (!c || isMuted) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(gain, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g); g.connect(master);
    osc.start(time); osc.stop(time + dur + 0.02);
  }

  function noise({ time, dur = 0.08, gain = 0.2, filterFreq = 6000 }) {
    const c = ensureCtx();
    if (!c || isMuted) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(time); src.stop(time + dur + 0.02);
  }

  function kick({ time }) {
    const c = ensureCtx();
    if (!c || isMuted) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
    g.gain.setValueAtTime(0.6, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(g); g.connect(master);
    osc.start(time); osc.stop(time + 0.2);
  }

  function snare({ time }) {
    noise({ time, dur: 0.12, gain: 0.25, filterFreq: 1800 });
  }

  function hat({ time }) {
    noise({ time, dur: 0.04, gain: 0.12, filterFreq: 8000 });
  }

  // Schedule one beat's events at audio-context time `when` (seconds).
  function playBeat(events, when) {
    if (isMuted) return;
    tone({ freq: events.melody.freq, time: when, dur: 0.22, type: 'triangle', gain: 0.22 });
    tone({ freq: events.bass.freq, time: when, dur: 0.3, type: 'sawtooth', gain: 0.14 });
    for (const d of events.drums) {
      if (d.type === 'kick') kick({ time: when });
      else if (d.type === 'snare') snare({ time: when });
      else if (d.type === 'hat') hat({ time: when });
    }
  }

  // Schedule all beats fired by a clock update. `nowMs` is performance.now();
  // audio time is mapped via ctx.currentTime + (beatTime - nowMs)/1000.
  function scheduleFired(fired, nowMs) {
    const c = ensureCtx();
    if (!c) return [];
    const scheduled = scheduleBeats(fired);
    for (const s of scheduled) {
      const when = c.currentTime + Math.max(0, (s.time - nowMs) / 1000);
      playBeat(s.events, when);
    }
    return scheduled;
  }

  return {
    resume, setMuted, setVolume, playBeat, scheduleFired,
    get muted() { return isMuted; },
    get ctx() { return audioCtx; },
  };
}
