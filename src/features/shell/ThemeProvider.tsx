'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { createBrowserStorage } from '@/data/key-value-storage';
import type { PreferenceStore } from '@/data/preference-store';
import { createThemeStore } from '@/data/theme-store';
import { DEFAULT_THEME, type Theme } from '@/domain/theme';
import { usePreference } from '@/features/tasks/hooks/usePreference';

interface ThemeValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

/**
 * Holds the chosen theme (light or dark) and saves it. The page already has the right theme
 * before React starts (see THEME_INIT_SCRIPT), so this only has to follow along and let the
 * toggle change it. Tests pass their own `store`.
 */
export function ThemeProvider({
  children,
  store,
}: {
  children: ReactNode;
  store?: PreferenceStore<Theme>;
}) {
  const [themeStore] = useState(() => store ?? createThemeStore(createBrowserStorage()));
  const [theme, setTheme] = usePreference(themeStore, DEFAULT_THEME);

  return (
    <ThemeContext
      value={{
        theme,
        setTheme,
        toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
      }}
    >
      {children}
    </ThemeContext>
  );
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
}
