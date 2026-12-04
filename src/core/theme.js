// Theme resolution: light/dark with localStorage persistence and prefers-color-scheme fallback.
export const THEME_KEY = 'pulsemaze.theme';

export function resolveTheme(stored, prefersDark = true) {
  if (stored === 'light' || stored === 'dark') return stored;
  return prefersDark ? 'dark' : 'light';
}

export function toggleTheme(current) {
  return current === 'dark' ? 'light' : 'dark';
}

export function applyTheme(theme, storage = null) {
  if (storage) { try { storage.setItem(THEME_KEY, theme); } catch {} }
  return theme;
}
