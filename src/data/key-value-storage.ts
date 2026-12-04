import { StorageError } from '@/domain/errors';

/** The two storage operations the app needs, so tests can swap in a fake. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Wraps the browser's localStorage.
 *
 * localStorage is only touched inside these methods, never when this module loads or when
 * the object is created. That keeps server rendering safe: the server has no `window`,
 * and nothing here runs there until something actually reads or writes.
 *
 * Browsers can also throw when storage is blocked (private modes, strict cookie settings),
 * so access is wrapped and reported as a StorageError the UI can explain.
 */
export function createBrowserStorage(): KeyValueStorage {
  return {
    getItem: (key) => getLocalStorage().getItem(key),
    setItem: (key, value) => getLocalStorage().setItem(key, value),
  };
}

function getLocalStorage(): Storage {
  if (typeof window === 'undefined') {
    throw new StorageError('Browser storage is not available on the server');
  }
  try {
    return window.localStorage;
  } catch (cause) {
    throw new StorageError('Browser storage is blocked', { cause });
  }
}
