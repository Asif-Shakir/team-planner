import type { KeyValueStorage } from './key-value-storage';
import {
  applyTheme,
  createThemeStore,
  detectTheme,
  THEME_INIT_SCRIPT,
  THEME_KEY,
} from './theme-store';

const browserStorage: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function setSystemTheme(dark: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: dark && query.includes('dark'),
  })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
  delete document.documentElement.dataset.theme;
  setSystemTheme(false);
});
afterEach(() => {
  delete document.documentElement.dataset.theme;
  Reflect.deleteProperty(window, 'matchMedia');
});

describe('detectTheme', () => {
  it('is light when nothing says otherwise', () => {
    Reflect.deleteProperty(window, 'matchMedia');
    expect(detectTheme()).toBe('light');
  });

  it('follows the system setting', () => {
    setSystemTheme(true);
    expect(detectTheme()).toBe('dark');
  });

  it('prefers the theme the page is already showing', () => {
    setSystemTheme(true);
    document.documentElement.dataset.theme = 'light';
    expect(detectTheme()).toBe('light');
  });
});

describe('theme store', () => {
  it('starts from the system setting when nothing is saved', () => {
    setSystemTheme(true);
    expect(createThemeStore(browserStorage).get()).toBe('dark');
  });

  it('starts from the saved choice, even when the system says otherwise', () => {
    setSystemTheme(true);
    window.localStorage.setItem(THEME_KEY, 'light');
    expect(createThemeStore(browserStorage).get()).toBe('light');
  });

  it('puts a chosen theme on the page and remembers it', () => {
    createThemeStore(browserStorage).set('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('applyTheme sets the attribute the stylesheet listens to', () => {
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('fades the colours while the theme changes, then stops', () => {
    vi.useFakeTimers();
    applyTheme('dark');
    expect(document.documentElement).toHaveClass('theme-fade');
    vi.advanceTimersByTime(400);
    expect(document.documentElement).not.toHaveClass('theme-fade');
    vi.useRealTimers();
  });
});

describe('THEME_INIT_SCRIPT', () => {
  function runScript() {
    delete document.documentElement.dataset.theme;
    new Function(THEME_INIT_SCRIPT)();
    return document.documentElement.dataset.theme;
  }

  it.each([
    ['nothing saved, system light', null, false],
    ['nothing saved, system dark', null, true],
    ['saved light, system dark', 'light', true],
    ['saved dark, system light', 'dark', false],
    ['a saved value that is not a theme', 'blue', true],
  ])('picks the same theme as the app does: %s', (_name, saved, systemDark) => {
    setSystemTheme(systemDark);
    window.localStorage.clear();
    if (saved) window.localStorage.setItem(THEME_KEY, saved);

    const fromScript = runScript();

    delete document.documentElement.dataset.theme;
    expect(fromScript).toBe(createThemeStore(browserStorage).get());
  });

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => runScript()).not.toThrow();
  });
});
