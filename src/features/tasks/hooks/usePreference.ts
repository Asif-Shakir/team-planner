import { useSyncExternalStore } from 'react';
import { type PreferenceStore } from '@/data/preference-store';

export function usePreference<T extends string>(
  store: PreferenceStore<T>,
  serverValue: T,
): readonly [T, (value: T) => void] {
  const value = useSyncExternalStore(store.subscribe, store.get, () => serverValue);
  return [value, store.set];
}
