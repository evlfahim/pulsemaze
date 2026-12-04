// Maze grid model: walls, start/exit, solvability. No DOM access.
import { createRng } from './rng.js';

export const CELL = { WALL: 1, PATH: 0 };

export function createGrid(cols, rows) {
  const g = new Array(rows);
  for (let y = 0; y < rows; y++) {
    g[y] = new Array(cols).fill(CELL.PATH);
  }
  return { cols, rows, cells: g };
}

export function inBounds(grid, x, y) {
  return x >= 0 && y >= 0 && x < grid.cols && y < grid.rows;
}

export function isPath(grid, x, y) {
  return inBounds(grid, x, y) && grid.cells[y][x] === CELL.PATH;
}

// Standard perfect maze: grid is (2*cols+1) x (2*rows+1) with walls between.
// We expose cols/rows as the *cell* count and store the full grid.
export function buildPerfectMaze(cols, rows, rng) {
  const W = cols * 2 + 1;
  const H = rows * 2 + 1;
  const cells = new Array(H);
  for (let y = 0; y < H; y++) cells[y] = new Array(W).fill(CELL.WALL);
  const visited = new Array(rows);
  for (let y = 0; y < rows; y++) visited[y] = new Array(cols).fill(false);
  const stack = [[0, 0]];
  visited[0][0] = true;
  cells[1][1] = CELL.PATH;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length) {
    const [cx, cy] = stack[stack.length - 1];
    const neighbors = [];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !visited[ny][nx]) neighbors.push([nx, ny]);
    }
    if (!neighbors.length) { stack.pop(); continue; }
    const [nx, ny] = neighbors[Math.floor(rng() * neighbors.length)];
    // carve wall between (cx,cy) and (nx,ny)
    const cellX = nx * 2 + 1, cellY = ny * 2 + 1;
    const wallGridX = (cx * 2 + 1 + nx * 2 + 1) / 2;
    const wallGridY = (cy * 2 + 1 + ny * 2 + 1) / 2;
    cells[wallGridY][wallGridX] = CELL.PATH;
    cells[cellY][cellX] = CELL.PATH;
    visited[ny][nx] = true;
    stack.push([nx, ny]);
  }
  return { cols: W, rows: H, cells, cellCols: cols, cellRows: rows };
}

export function findPath(grid, start, end) {
  // BFS over PATH cells
  const key = (x, y) => y * grid.cols + x;
  const prev = new Map();
  const q = [[start.x, start.y]];
  const seen = new Set([key(start.x, start.y)]);
  while (q.length) {
    const [x, y] = q.shift();
    if (x === end.x && y === end.y) {
      const path = [];
      let cur = [x, y];
      while (cur) {
        path.push({ x: cur[0], y: cur[1] });
        const p = prev.get(key(cur[0], cur[1]));
        cur = p || null;
      }
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!isPath(grid, nx, ny)) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      seen.add(k);
      prev.set(k, [x, y]);
      q.push([nx, ny]);
    }
  }
  return null;
}

export function isSolvable(grid, start, end) {
  return findPath(grid, start, end) !== null;
}

// Build a full level: maze + start + exit + metadata.
export function generateLevel({ cols = 8, rows = 8, seed = 1, bpm = 100 } = {}) {
  const rng = createRng(seed);
  const maze = buildPerfectMaze(cols, rows, rng);
  // start = top-left cell, exit = bottom-right cell (full-grid coords)
  const start = { x: 1, y: 1 };
  const exit = { x: maze.cols - 2, y: maze.rows - 2 };
  return {
    cols: maze.cols,
    rows: maze.rows,
    cells: maze.cells,
    cellCols: cols,
    cellRows: rows,
    start,
    exit,
    bpm,
    seed,
  };
}
