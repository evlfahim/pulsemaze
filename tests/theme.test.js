import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme, toggleTheme, applyTheme, THEME_KEY } from '../src/core/theme.js';

test('resolveTheme honors stored value', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
});
test('resolveTheme falls back to prefers-color-scheme', () => {
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
  assert.equal(resolveTheme('bogus', false), 'light');
});
test('toggleTheme flips', () => {
  assert.equal(toggleTheme('dark'), 'light');
  assert.equal(toggleTheme('light'), 'dark');
});
test('applyTheme persists to storage', () => {
  const store = new Map();
  const storage = { setItem: (k, v) => store.set(k, v) };
  applyTheme('light', storage);
  assert.equal(store.get(THEME_KEY), 'light');
});
