import { DEFAULT_THEME, isTheme, type Theme } from '@/domain/theme';
import type { KeyValueStorage } from './key-value-storage';
import { createPreferenceStore, type PreferenceStore } from './preference-store';

export const THEME_KEY = 'team-planner:v1:theme';

export function detectTheme(): Theme {
  if (typeof document !== 'undefined') {
    const shown = document.documentElement.dataset.theme;
    if (isTheme(shown)) return shown;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return DEFAULT_THEME;
}

const FADE_CLASS = 'theme-fade';
const FADE_MS = 320;

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.add(FADE_CLASS);
  root.dataset.theme = theme;
  window.setTimeout(() => root.classList.remove(FADE_CLASS), FADE_MS);
}

export function createThemeStore(
  storage: KeyValueStorage,
  onChange: (theme: Theme) => void = applyTheme,
): PreferenceStore<Theme> {
  return createPreferenceStore<Theme>({
    storage,
    key: THEME_KEY,
    isValid: isTheme,
    fallback: detectTheme,
    onChange,
  });
}

export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})();`;
