import { StorageError } from '@/domain/errors';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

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
