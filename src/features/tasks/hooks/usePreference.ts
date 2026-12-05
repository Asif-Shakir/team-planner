import { useSyncExternalStore } from 'react';
import { type PreferenceStore } from '@/data/preference-store';

/**
 * A remembered setting as React state: `[value, setValue]`.
 *
 * The server cannot know what the visitor chose, so it renders `serverValue`. React uses that
 * same value while hydrating and only then switches to the saved one, which keeps the server
 * and browser HTML identical and avoids hydration errors.
 */
export function usePreference<T extends string>(
  store: PreferenceStore<T>,
  serverValue: T,
): readonly [T, (value: T) => void] {
  const value = useSyncExternalStore(store.subscribe, store.get, () => serverValue);
  return [value, store.set];
}
