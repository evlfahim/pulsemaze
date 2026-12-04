// Level editor UI: paint walls, set BPM/start/exit, JSON import/export, localStorage.
import {
  createEditor, toggleWall, setStart, setExit, setBpm,
  isSolvableEditor, toJSON, fromJSON, editorToLevel,
} from '../core/index.js';

const STORAGE_KEY = 'pulsemaze.editor.level';

export function createEditorUI({ onPlay }) {
  let ed = loadSaved() || createEditor({ cols: 9, rows: 9, bpm: 100 });
  let mode = 'paint'; // 'paint' | 'start' | 'exit'
  let overlay = null;
  let canvas = null;
  let ctx = null;
  let statusEl = null;
  let bpmLabel = null;
  let dragging = false;
  let dragWall = true;

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return fromJSON(JSON.parse(raw));
    } catch { return null; }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(toJSON(ed))); } catch {}
  }

  function build() {
    overlay = document.createElement('div');
    overlay.id = 'editor-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Level editor');
    overlay.innerHTML = `
      <div class="editor-panel">
        <h2>Level editor</h2>
        <div class="editor-toolbar">
          <button type="button" data-act="mode-paint">Paint walls</button>
          <button type="button" data-act="mode-start">Set start</button>
          <button type="button" data-act="mode-exit">Set exit</button>
          <span class="editor-sep"></span>
          <button type="button" data-act="bpm-down">BPM −</button>
          <span class="editor-bpm"></span>
          <button type="button" data-act="bpm-up">BPM +</button>
        </div>
        <div class="editor-canvas-wrap"></div>
        <div class="editor-status" role="status"></div>
        <div class="editor-toolbar">
          <button type="button" data-act="export">Export JSON</button>
          <button type="button" data-act="import">Import JSON</button>
          <button type="button" data-act="save">Save</button>
          <button type="button" data-act="play">Play</button>
          <button type="button" data-act="close">Close</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    canvas = document.createElement('canvas');
    canvas.id = 'editor-canvas';
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Editor grid. Click cells to paint.');
    overlay.querySelector('.editor-canvas-wrap').appendChild(canvas);
    ctx = canvas.getContext('2d');
    statusEl = overlay.querySelector('.editor-status');
    bpmLabel = overlay.querySelector('.editor-bpm');

    overlay.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act) return;
      if (act === 'mode-paint') mode = 'paint';
      else if (act === 'mode-start') mode = 'start';
      else if (act === 'mode-exit') mode = 'exit';
      else if (act === 'bpm-down') setBpm(ed, ed.bpm - 5);
      else if (act === 'bpm-up') setBpm(ed, ed.bpm + 5);
      else if (act === 'export') exportJSON();
      else if (act === 'import') importJSON();
      else if (act === 'save') { save(); flash('Saved.'); }
      else if (act === 'play') { save(); close(); onPlay(editorToLevel(ed)); }
      else if (act === 'close') close();
      syncToolbar(); draw(); updateStatus();
    });

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      const cell = cellFromEvent(e);
      if (!cell) return;
      dragWall = mode === 'paint' ? ed.cells[cell.y][cell.x] !== 1 : true;
      applyCell(cell);
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const cell = cellFromEvent(e);
      if (!cell) return;
      applyCell(cell);
    });
    canvas.addEventListener('pointerup', () => { dragging = false; });
    canvas.addEventListener('pointerleave', () => { dragging = false; });

    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        const focusables = overlay.querySelectorAll('button, canvas, [tabindex]:not([tabindex="-1"])');
        if (!focusables.length) return;
        const first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function cellFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const cell = canvas._cell || 20;
    const x = Math.floor((e.clientX - rect.left) / cell);
    const y = Math.floor((e.clientY - rect.top) / cell);
    if (x < 0 || y < 0 || x >= ed.cols || y >= ed.rows) return null;
    return { x, y };
  }

  function applyCell({ x, y }) {
    if (mode === 'paint') {
      const isWall = ed.cells[y][x] === 1;
      if (isWall !== dragWall) toggleWall(ed, x, y);
    } else if (mode === 'start') {
      setStart(ed, x, y);
    } else if (mode === 'exit') {
      setExit(ed, x, y);
    }
    draw(); updateStatus();
  }

  function resize() {
    const maxW = Math.min(560, window.innerWidth - 48);
    const cell = Math.max(14, Math.floor(Math.min(maxW / ed.cols, 420 / ed.rows)));
    canvas.width = cell * ed.cols; canvas.height = cell * ed.rows;
    canvas.style.width = canvas.width + 'px';
    canvas.style.height = canvas.height + 'px';
    canvas._cell = cell;
  }

  function draw() {
    if (!canvas) return;
    resize();
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    const pal = light
      ? { wall:'#c9cfe6', path:'#ffffff', grid:'#d4d9ec', start:'#0d8a6a', exit:'#b8860b' }
      : { wall:'#232842', path:'#141a2e', grid:'#1d2338', start:'#5ef2c8', exit:'#ffd166' };
    const cell = canvas._cell;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < ed.rows; y++) {
      for (let x = 0; x < ed.cols; x++) {
        const isWall = ed.cells[y][x] === 1;
        const isStart = x === ed.start.x && y === ed.start.y;
        const isExit = x === ed.exit.x && y === ed.exit.y;
        ctx.fillStyle = isWall ? pal.wall : pal.path;
        ctx.fillRect(x * cell, y * cell, cell, cell);
        ctx.strokeStyle = pal.grid;
        ctx.strokeRect(x * cell + 0.5, y * cell + 0.5, cell - 1, cell - 1);
        if (isStart) { ctx.fillStyle = pal.start; ctx.beginPath(); ctx.arc(x * cell + cell / 2, y * cell + cell / 2, cell * 0.3, 0, Math.PI * 2); ctx.fill(); }
        if (isExit) { ctx.fillStyle = pal.exit; ctx.beginPath(); ctx.arc(x * cell + cell / 2, y * cell + cell / 2, cell * 0.3, 0, Math.PI * 2); ctx.fill(); }
      }
    }
  }

  function updateStatus() {
    if (!statusEl) return;
    const ok = isSolvableEditor(ed);
    statusEl.textContent = ok ? 'Solvable ✓' : 'No path from start to exit';
    statusEl.classList.toggle('warn', !ok);
    bpmLabel.textContent = ed.bpm + ' BPM';
  }

  function syncToolbar() {
    overlay.querySelectorAll('[data-act^="mode-"]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.act === 'mode-' + mode));
    });
  }

  function flash(msg) {
    if (statusEl) statusEl.textContent = msg;
    setTimeout(() => updateStatus(), 1200);
  }

  function exportJSON() {
    const json = JSON.stringify(toJSON(ed), null, 2);
    try {
      navigator.clipboard?.writeText(json);
      flash('JSON copied to clipboard');
    } catch {
      window.prompt('Copy JSON:', json);
    }
  }

  function importJSON() {
    const raw = window.prompt('Paste level JSON:');
    if (!raw) return;
    try {
      ed = fromJSON(JSON.parse(raw));
      resize(); draw(); updateStatus(); syncToolbar();
      flash('Imported.');
    } catch (err) {
      flash('Invalid JSON: ' + err.message);
    }
  }

  function open() {
    if (overlay) return;
    build();
    syncToolbar(); draw(); updateStatus();
    const first = overlay.querySelector('[data-act="mode-paint"]');
    first?.focus();
  }

  function close() {
    if (!overlay) return;
    const prev = document.activeElement;
    overlay.remove();
    overlay = null; canvas = null; ctx = null; statusEl = null; bpmLabel = null;
    if (prev && prev.focus) prev.focus();
  }

  return {
    open, close,
    isOpen: () => !!overlay,
    getLevel: () => editorToLevel(ed),
    getEditor: () => ed,
  };
}
