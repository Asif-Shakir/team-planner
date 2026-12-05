import type { KeyValueStorage } from './key-value-storage';

export interface PreferenceStore<T extends string> {
  get(): T;
  set(value: T): void;
  subscribe(listener: () => void): () => void;
}

interface PreferenceOptions<T extends string> {
  storage: KeyValueStorage;
  key: string;
  isValid: (value: unknown) => value is T;
  fallback: () => T;
  onChange?: (value: T) => void;
}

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
      } catch {}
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
