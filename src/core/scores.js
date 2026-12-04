// Local best scores + run stats persistence. Framework-free: storage is injected.
// Storage shape: a Map-like with getItem/setItem/removeItem (e.g. localStorage).

export const SCORES_VERSION = 1;
const KEY = 'pulsemaze.scores.v1';

function defaultStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
  };
}

export function levelKey(level) {
  if (!level) return 'unknown';
  return `${level.cols}x${level.rows}@${level.bpm}s${level.seed ?? 'x'}`;
}

export function createScoreStore({ storage = null } = {}) {
  const store = storage || defaultStorage();

  function load() {
    try {
      const raw = store.getItem(KEY);
      if (!raw) return { version: SCORES_VERSION, levels: {} };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.levels) return { version: SCORES_VERSION, levels: {} };
      return parsed;
    } catch {
      return { version: SCORES_VERSION, levels: {} };
    }
  }

  function save(data) {
    try { store.setItem(KEY, JSON.stringify(data)); } catch { /* storage full/blocked */ }
  }

  function getBest(key) {
    const data = load();
    return data.levels[key] || null;
  }

  // Record a finished run. Keeps the best score; tracks max combo, best accuracy, best time.
  function recordRun(key, stats) {
    if (!key) throw new Error('key required');
    if (!stats) throw new Error('stats required');
    const data = load();
    const prev = data.levels[key] || {
      bestScore: 0, bestCombo: 0, bestAccuracy: 0, bestTimeMs: null, runs: 0, lastScore: 0,
    };
    const timeMs = Number.isFinite(stats.timeMs) ? stats.timeMs : null;
    const next = {
      bestScore: Math.max(prev.bestScore, stats.score || 0),
      bestCombo: Math.max(prev.bestCombo, stats.maxCombo || 0),
      bestAccuracy: Math.max(prev.bestAccuracy, stats.accuracy || 0),
      bestTimeMs: timeMs == null ? prev.bestTimeMs : (prev.bestTimeMs == null ? timeMs : Math.min(prev.bestTimeMs, timeMs)),
      runs: prev.runs + 1,
      lastScore: stats.score || 0,
    };
    data.levels[key] = next;
    save(data);
    return next;
  }

  function listBests() {
    return { ...load().levels };
  }

  function clear() {
    try { store.removeItem(KEY); } catch { /* ignore */ }
  }

  return { getBest, recordRun, listBests, clear };
}
