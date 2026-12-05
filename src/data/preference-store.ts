import type { KeyValueStorage } from './key-value-storage';

/**
 * A small setting remembered between visits, shaped for React's `useSyncExternalStore`:
 * `get` is the current value and `subscribe` announces changes.
 */
export interface PreferenceStore<T extends string> {
  get(): T;
  set(value: T): void;
  subscribe(listener: () => void): () => void;
}

interface PreferenceOptions<T extends string> {
  storage: KeyValueStorage;
  key: string;
  isValid: (value: unknown) => value is T;
  /** Used when nothing valid is saved. A function, so it is only worked out when needed. */
  fallback: () => T;
  /** Runs after every change, for example to apply the new theme to the page. */
  onChange?: (value: T) => void;
}

/**
 * Remembers one choice (the role, a filter, the theme) so a refresh does not reset it.
 *
 * These are conveniences, and losing one costs nothing. So any storage problem or unexpected
 * stored value quietly falls back to the default instead of raising an error. The choice is
 * also held in memory, so a browser that blocks storage can still change it during the visit;
 * it just is not remembered afterwards.
 */
export function createPreferenceStore<T extends string>({
  storage,
  key,
  isValid,
  fallback,
  onChange,
}: PreferenceOptions<T>): PreferenceStore<T> {
  let current: T | null = null;
  const listeners = new Set<() => void>();

  function readStored(): T {
    try {
      const stored = storage.getItem(key);
      return isValid(stored) ? stored : fallback();
    } catch {
      return fallback();
    }
  }

  return {
    get() {
      current ??= readStored();
      return current;
    },
    set(value) {
      current = value;
      try {
        storage.setItem(key, value);
      } catch {
        // Not remembering the choice is harmless.
      }
      onChange?.(value);
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
