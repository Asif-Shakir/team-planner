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
