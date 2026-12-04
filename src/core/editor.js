// Level editor model: paint walls, set BPM/start/exit, JSON import/export.
// Framework-free: no DOM access.
import { CELL, createGrid, inBounds, isPath, findPath } from './maze.js';

export const EDITOR_VERSION = 1;

export function createEditor({ cols = 9, rows = 9, bpm = 100, start = null, exit = null, cells = null, seed = null } = {}) {
  if (!(cols >= 3 && rows >= 3)) throw new Error('cols/rows must be >= 3');
  const grid = cells ? normalizeCells(cells, cols, rows) : createGrid(cols, rows).cells;
  const startPt = start || { x: 1, y: 1 };
  const exitPt = exit || { x: cols - 2, y: rows - 2 };
  const ed = {
    cols,
    rows,
    bpm: clampBpm(bpm),
    cells: grid,
    start: { x: startPt.x, y: startPt.y },
    exit: { x: exitPt.x, y: exitPt.y },
    seed,
  };
  return ed;
}

function normalizeCells(cells, cols, rows) {
  if (!Array.isArray(cells) || cells.length !== rows) throw new Error('cells must be rows x cols');
  return cells.map((row, y) => {
    if (!Array.isArray(row) || row.length !== cols) throw new Error('cells row length mismatch');
    return row.map((v) => (v === CELL.WALL ? CELL.WALL : CELL.PATH));
  });
}

function clampBpm(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return 100;
  return Math.min(240, Math.max(40, v));
}

export function toggleWall(ed, x, y) {
  if (!inBounds(ed, x, y)) return false;
  if (x === ed.start.x && y === ed.start.y) return false;
  if (x === ed.exit.x && y === ed.exit.y) return false;
  ed.cells[y][x] = ed.cells[y][x] === CELL.WALL ? CELL.PATH : CELL.WALL;
  return true;
}

export function setWall(ed, x, y, isWall) {
  if (!inBounds(ed, x, y)) return false;
  if (x === ed.start.x && y === ed.start.y) return false;
  if (x === ed.exit.x && y === ed.exit.y) return false;
  ed.cells[y][x] = isWall ? CELL.WALL : CELL.PATH;
  return true;
}

export function setStart(ed, x, y) {
  if (!inBounds(ed, x, y)) return false;
  if (ed.cells[y][x] === CELL.WALL) return false;
  if (x === ed.exit.x && y === ed.exit.y) return false;
  ed.start = { x, y };
  return true;
}

export function setExit(ed, x, y) {
  if (!inBounds(ed, x, y)) return false;
  if (ed.cells[y][x] === CELL.WALL) return false;
  if (x === ed.start.x && y === ed.start.y) return false;
  ed.exit = { x, y };
  return true;
}

export function setBpm(ed, bpm) {
  ed.bpm = clampBpm(bpm);
  return ed.bpm;
}

export function isSolvableEditor(ed) {
  return findPath(ed, ed.start, ed.exit) !== null;
}

export function toJSON(ed) {
  return {
    version: EDITOR_VERSION,
    cols: ed.cols,
    rows: ed.rows,
    bpm: ed.bpm,
    seed: ed.seed,
    start: { ...ed.start },
    exit: { ...ed.exit },
    cells: ed.cells.map((row) => row.slice()),
  };
}

export function fromJSON(obj) {
  if (!obj || typeof obj !== 'object') throw new Error('invalid level');
  const cols = obj.cols | 0, rows = obj.rows | 0;
  if (!(cols >= 3 && rows >= 3)) throw new Error('invalid cols/rows');
  if (!Array.isArray(obj.cells) || obj.cells.length !== rows) throw new Error('invalid cells');
  const ed = createEditor({ cols, rows, bpm: obj.bpm ?? 100, start: obj.start, exit: obj.exit, cells: obj.cells, seed: obj.seed ?? null });
  if (!ed.start || !ed.exit) throw new Error('missing start/exit');
  if (!inBounds(ed, ed.start.x, ed.start.y) || !inBounds(ed, ed.exit.x, ed.exit.y)) throw new Error('start/exit out of bounds');
  if (ed.cells[ed.start.y][ed.start.x] === CELL.WALL) throw new Error('start on wall');
  if (ed.cells[ed.exit.y][ed.exit.x] === CELL.WALL) throw new Error('exit on wall');
  return ed;
}

export function editorToLevel(ed) {
  return {
    cols: ed.cols,
    rows: ed.rows,
    cells: ed.cells.map((r) => r.slice()),
    start: { ...ed.start },
    exit: { ...ed.exit },
    bpm: ed.bpm,
    seed: ed.seed,
  };
}
