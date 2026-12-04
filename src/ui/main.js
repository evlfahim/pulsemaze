// UI entry point. Consumes src/core via a small event API.
import { createAudioEngine } from './audio.js';
import { createEditorUI } from './editor.js';
import {
  CORE_VERSION,
  generateLevel,
  generateEndlessLevel,
  createPulseClock,
  revealCells,
  pulseRadius,
  createPlayer,
  move,
  runStats,
  createScoreStore,
  levelKey,
  THEME_KEY,
  resolveTheme,
  toggleTheme,
  applyTheme,
} from '../core/index.js';

const $ = (id) => document.getElementById(id);
const hud = $('hud');
const boardWrap = $('board-wrap');
const btnMute = $('btn-mute');
const btnMotion = $('btn-motion');
const btnTheme = $('btn-theme');
const btnEditor = $('btn-editor');
const btnEndless = $('btn-endless');
const touchControls = $('touch-controls');

// Theme
const themeStorage = (typeof localStorage !== 'undefined') ? localStorage : null;
const prefersDark = !window.matchMedia || window.matchMedia('(prefers-color-scheme: light)').matches === false;
let theme = resolveTheme(themeStorage ? themeStorage.getItem(THEME_KEY) : null, prefersDark);
function setTheme(t){ theme = t; document.documentElement.setAttribute('data-theme', t); applyTheme(t, themeStorage); btnTheme.setAttribute('aria-pressed', String(t === 'light')); btnTheme.textContent = t === 'light' ? 'Dark theme' : 'Light theme'; }

const audio = createAudioEngine({ muted: false });
const scoreStore = createScoreStore({ storage: (typeof localStorage !== 'undefined') ? localStorage : null });

const editor = createEditorUI({
  onPlay: (level) => {
    state.endless = false;
    if (btnEndless) { btnEndless.setAttribute('aria-pressed', 'false'); btnEndless.textContent = 'Endless'; }
    state.level = level;
    state.player = createPlayer({ start: level.start });
    state.clock = createPulseClock({ bpm: level.bpm, rampTo: level.bpm + 30, rampBeats: 32, startTime: performance.now() });
    state.revealed = new Set();
    state.pulseFlash = 0;
    state.lastBeatIndex = -1;
    state.running = true;
    state.won = false;
    state.startTime = performance.now();
    state.recorded = false;
    revealAround(state.player.x, state.player.y, pulseRadius({ combo: 0 }));
    resizeCanvas();
    updateHud();
  },
});

// ---------- Game state ----------
const state = {
  level: null,
  player: null,
  clock: null,
  revealed: new Set(),
  pulseFlash: 0,        // 0..1 visual pulse flash
  lastBeatIndex: -1,
  running: false,
  won: false,
  startTime: 0,
  recorded: false,
  muted: false,
  reducedMotion: typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  endless: false,
  endlessIndex: 0,
  endlessSeed: (Math.random() * 1e9) | 0,
};

function key(x, y) { return x + ',' + y; }

function newGame(seed = 1, bpm = 100) {
  state.endless = false;
  state.level = generateLevel({ cols: 9, rows: 9, seed, bpm });
  state.player = createPlayer({ start: state.level.start });
  state.clock = createPulseClock({ bpm: state.level.bpm, rampTo: state.level.bpm + 30, rampBeats: 32, startTime: performance.now() });
  state.revealed = new Set();
  state.pulseFlash = 0;
  state.lastBeatIndex = -1;
  state.running = true;
  state.won = false;
  state.startTime = performance.now();
  state.recorded = false;
  revealAround(state.player.x, state.player.y, pulseRadius({ combo: 0 }));
  updateHud();
}

function startEndless(index) {
  const lvl = generateEndlessLevel({ seed: state.endlessSeed, index });
  state.level = lvl;
  state.endless = true;
  state.endlessIndex = index;
  state.player = createPlayer({ start: lvl.start });
  state.clock = createPulseClock({ bpm: lvl.bpm, rampTo: lvl.rampTo, rampBeats: lvl.rampBeats, startTime: performance.now() });
  state.revealed = new Set();
  state.pulseFlash = 0;
  state.lastBeatIndex = -1;
  state.running = true;
  state.won = false;
  state.startTime = performance.now();
  state.recorded = false;
  revealAround(state.player.x, state.player.y, pulseRadius({ combo: 0 }));
  resizeCanvas();
  updateHud();
}

function revealAround(x, y, radius) {
  const cells = revealCells(state.level, { x, y }, radius);
  for (const c of cells) state.revealed.add(key(c.x, c.y));
}

// ---------- Canvas renderer ----------
const canvas = document.createElement('canvas');
canvas.id = 'board';
canvas.tabIndex = 0;
canvas.setAttribute('role', 'img');
canvas.setAttribute('aria-label', 'PulseMaze grid. Use arrow keys or WASD to move.');
boardWrap.appendChild(canvas);
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const maxW = Math.min(720, boardWrap.clientWidth || 720);
  const lvl = state.level;
  if (!lvl) return;
  const cell = Math.max(10, Math.floor(Math.min(maxW / lvl.cols, 520 / lvl.rows)));
  const w = cell * lvl.cols, h = cell * lvl.rows;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = w * dpr; canvas.height = h * dpr;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas._cell = cell;
}

function palette() {
  return theme === 'light'
    ? { fog:'#e8ecf7', wall:'#c9cfe6', path:'#ffffff', exit:'#d8f3e6', exitDot:'#0d8a6a', start:'#0d8a6a', player:'#b8860b', pulse:'rgba(13,138,106,' }
    : { fog:'#0a0c16', wall:'#232842', path:'#141a2e', exit:'#1d3a2f', exitDot:'#5ef2c8', start:'#5ef2c8', player:'#ffd166', pulse:'rgba(94,242,200,' };
}

function draw() {
  const lvl = state.level;
  if (!lvl) return;
  const pal = palette();
  const cell = canvas._cell || 20;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const t = performance.now();
  for (let y = 0; y < lvl.rows; y++) {
    for (let x = 0; x < lvl.cols; x++) {
      const isPath = lvl.cells[y][x] === 0;
      const seen = state.revealed.has(key(x, y));
      const px = x * cell, py = y * cell;
      if (!seen) {
        ctx.fillStyle = pal.fog;
        ctx.fillRect(px, py, cell, cell);
        continue;
      }
      if (!isPath) {
        ctx.fillStyle = pal.wall;
        ctx.fillRect(px, py, cell, cell);
        continue;
      }
      // path cell
      const isStart = x === lvl.start.x && y === lvl.start.y;
      const isExit = x === lvl.exit.x && y === lvl.exit.y;
      ctx.fillStyle = isExit ? pal.exit : pal.path;
      ctx.fillRect(px, py, cell, cell);
      if (isExit) {
        ctx.fillStyle = pal.exitDot;
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell / 2, cell * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      if (isStart) {
        ctx.strokeStyle = pal.start;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
      }
    }
  }
  // player
  const p = state.player;
  const px = p.x * cell, py = p.y * cell;
  const pulse = state.reducedMotion ? 0 : state.pulseFlash;
  ctx.fillStyle = pal.player;
  ctx.beginPath();
  ctx.arc(px + cell / 2, py + cell / 2, cell * (0.32 + pulse * 0.12), 0, Math.PI * 2);
  ctx.fill();
  if (pulse > 0) {
    ctx.strokeStyle = `${pal.pulse}${pulse * 0.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell / 2, cell * (0.4 + (1 - pulse) * 1.6), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function recordRun() {
  if (!state.level || !state.player || state.recorded) return;
  state.recorded = true;
  const stats = runStats(state.player);
  const timeMs = performance.now() - state.startTime;
  try {
    scoreStore.recordRun(levelKey(state.level), { ...stats, timeMs });
  } catch { /* ignore */ }
}

// ---------- HUD ----------
function updateHud() {
  const p = state.player;
  if (!p) return;
  const stats = runStats(p);
  const bpm = state.clock ? state.clock.bpm : state.level.bpm;
  const energyPct = Math.round((p.energy / p.maxEnergy) * 100);
  hud.innerHTML = '';
  const mk = (label, value) => {
    const d = document.createElement('div');
    d.className = 'hud-item';
    const l = document.createElement('span'); l.className = 'hud-label'; l.textContent = label;
    const v = document.createElement('span'); v.className = 'hud-value'; v.textContent = value;
    d.append(l, v);
    return d;
  };
  const items = [];
  if (state.endless) items.push(mk('Level', '#' + (state.endlessIndex + 1)));
  items.push(
    mk('Score', stats.score),
    mk('Combo', 'x' + stats.combo),
    mk('BPM', Math.round(bpm)),
    mk('Accuracy', Math.round(stats.accuracy * 100) + '%'),
  );
  hud.append(...items);
  const bar = document.createElement('div');
  bar.className = 'energy-wrap';
  bar.setAttribute('role', 'meter');
  bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100');
  bar.setAttribute('aria-valuenow', String(energyPct));
  bar.setAttribute('aria-label', 'Energy');
  const fill = document.createElement('div');
  fill.className = 'energy-fill';
  fill.style.width = energyPct + '%';
  fill.style.background = energyPct > 50 ? '#5ef2c8' : energyPct > 25 ? '#ffd166' : '#ff6b6b';
  bar.appendChild(fill);
  hud.appendChild(bar);
  const best = state.level ? scoreStore.getBest(levelKey(state.level)) : null;
  if (best) {
    const b = document.createElement('div');
    b.className = 'hud-banner';
    b.textContent = `Best: ${best.bestScore} · combo x${best.bestCombo} · ${Math.round(best.bestAccuracy*100)}% · ${best.bestTimeMs ? (best.bestTimeMs/1000).toFixed(1)+'s' : '—'}`;
    hud.appendChild(b);
  }
  if (state.won) {
    const w = document.createElement('div');
    w.className = 'hud-banner';
    w.textContent = state.endless ? 'Level complete! Press Enter for next level.' : 'Level complete! Press R to restart.';
    hud.appendChild(w);
  } else if (p.dead) {
    const d = document.createElement('div');
    d.className = 'hud-banner';
    d.textContent = 'Energy depleted. Press R to restart.';
    hud.appendChild(d);
  }
}

// ---------- Loop ----------
function frame() {
  if (!state.level) { requestAnimationFrame(frame); return; }
  const now = performance.now();
  const res = state.clock.update(now);
  if (res.fired.length) {
    audio.scheduleFired(res.fired, now);
    for (const _ of res.fired) {
      revealAround(state.player.x, state.player.y, pulseRadius({ combo: state.player.combo }));
      state.pulseFlash = 1;
    }
  }
  state.pulseFlash = Math.max(0, state.pulseFlash - 0.04);
  if (state.player && state.player.dead && !state.recorded) { recordRun(); }
  draw();
  updateHud();
  requestAnimationFrame(frame);
}

// ---------- Input ----------
function tryMove(dx, dy) {
  if (!state.running || state.won || state.player.dead) return;
  const now = performance.now();
  const r = move(state.player, state.level, dx, dy, now, state.clock);
  if (r.moved) {
    revealAround(state.player.x, state.player.y, pulseRadius({ combo: state.player.combo }));
    if (state.player.x === state.level.exit.x && state.player.y === state.level.exit.y) {
      state.won = true;
      state.running = false;
      recordRun();
    }
  }
  updateHud();
}

function manualPulse() {
  if (!state.running || state.won || state.player.dead) return;
  revealAround(state.player.x, state.player.y, pulseRadius({ combo: state.player.combo }) + 1);
  state.pulseFlash = 1;
}

window.addEventListener('keydown', (e) => {
  audio.resume();
  const k = e.key;
  if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); tryMove(0, -1); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); tryMove(0, 1); }
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); tryMove(-1, 0); }
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); tryMove(1, 0); }
  else if (k === ' ') { e.preventDefault(); manualPulse(); }
  else if (k === 'r' || k === 'R') { e.preventDefault(); state.endless ? startEndless(state.endlessIndex) : newGame((Math.random() * 1e9) | 0, 100); }
  else if (k === 'Enter') { e.preventDefault(); if (state.endless && state.won) startEndless(state.endlessIndex + 1); }
  else if (k === 'e' || k === 'E') { e.preventDefault(); editor.isOpen() ? editor.close() : editor.open(); }
});

btnMute.addEventListener('click', () => {
  state.muted = !state.muted;
  syncMute();
  btnMute.setAttribute('aria-pressed', String(state.muted));
  btnMute.textContent = state.muted ? 'Unmute' : 'Mute';
});
btnEditor.addEventListener('click', () => { editor.isOpen() ? editor.close() : editor.open(); });

btnEndless.addEventListener('click', () => {
  state.endless = !state.endless;
  btnEndless.setAttribute('aria-pressed', String(state.endless));
  btnEndless.textContent = state.endless ? 'Endless on' : 'Endless';
  if (state.endless) startEndless(0); else newGame((Math.random() * 1e9) | 0, 100);
});

btnMotion.addEventListener('click', () => {
  state.reducedMotion = !state.reducedMotion;
  document.body.classList.toggle('reduced-motion', state.reducedMotion);
  btnMotion.setAttribute('aria-pressed', String(state.reducedMotion));
  btnMotion.textContent = state.reducedMotion ? 'Motion on' : 'Reduced motion';
});

function syncMute() { audio.setMuted(state.muted); }

btnTheme.addEventListener('click', () => setTheme(toggleTheme(theme)));

touchControls.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const dir = btn.dataset.dir;
  if (dir === 'up') tryMove(0, -1);
  else if (dir === 'down') tryMove(0, 1);
  else if (dir === 'left') tryMove(-1, 0);
  else if (dir === 'right') tryMove(1, 0);
  else if (btn.dataset.act === 'pulse') manualPulse();
});

window.addEventListener('resize', resizeCanvas);

// ---------- Boot ----------
setTheme(theme);
if (state.reducedMotion) { document.body.classList.add('reduced-motion'); btnMotion.setAttribute('aria-pressed','true'); btnMotion.textContent='Motion on'; }
newGame(7, 100);
resizeCanvas();
requestAnimationFrame(frame);
