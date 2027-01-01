import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeStorage } from './safeStorage';

interface ThemeState {
  theme: 'light' | 'night';
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      toggleTheme: () => {
        const next = get().theme === 'light' ? 'night' : 'light';
        if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', next);
        set({ theme: next });
      },
    }),
    {
      name: 'medilink-v4-theme',
      storage: createJSONStorage(() => safeStorage),
      onRehydrateStorage: () => (s) => {
        if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', s?.theme ?? 'light');
      },
    }
  )
);
