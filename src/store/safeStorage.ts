import type { StateStorage } from 'zustand/middleware';

const mem = new Map<string, string>();
let hasLS = false;
try {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem('__ml4_t', '1');
    window.localStorage.removeItem('__ml4_t');
    hasLS = true;
  }
} catch {
  hasLS = false;
}

export const safeStorage: StateStorage = {
  getItem: (k) => {
    try { return hasLS ? window.localStorage.getItem(k) : mem.get(k) ?? null; }
    catch { return mem.get(k) ?? null; }
  },
  setItem: (k, v) => {
    try { if (hasLS) { window.localStorage.setItem(k, v); return; } } catch { /* noop */ }
    mem.set(k, v);
  },
  removeItem: (k) => {
    try { if (hasLS) { window.localStorage.removeItem(k); return; } } catch { /* noop */ }
    mem.delete(k);
  },
};
