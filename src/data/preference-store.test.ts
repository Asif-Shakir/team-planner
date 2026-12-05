import type { KeyValueStorage } from './key-value-storage';
import { createPreferenceStore } from './preference-store';

type Size = 'small' | 'large';
const isSize = (value: unknown): value is Size => value === 'small' || value === 'large';

const browserStorage: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};
const blockedStorage: KeyValueStorage = {
  getItem: () => {
    throw new Error('blocked');
  },
  setItem: () => {
    throw new Error('blocked');
  },
};

const make = (storage: KeyValueStorage, onChange?: (value: Size) => void) =>
  createPreferenceStore<Size>({
    storage,
    key: 'test:size',
    isValid: isSize,
    fallback: () => 'small',
    onChange,
  });

describe('preference store', () => {
  it('starts with the fallback when nothing is saved', () => {
    expect(make(browserStorage).get()).toBe('small');
  });

  it('remembers a choice for the next visit', () => {
    make(browserStorage).set('large');
    expect(window.localStorage.getItem('test:size')).toBe('large');
    expect(make(browserStorage).get()).toBe('large');
  });

  it('ignores a saved value that is not valid', () => {
    window.localStorage.setItem('test:size', 'huge');
    expect(make(browserStorage).get()).toBe('small');
  });

  it('tells subscribers and onChange about each change, until unsubscribed', () => {
    const onChange = vi.fn();
    const store = make(browserStorage, onChange);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.set('large');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('large');

    unsubscribe();
    store.set('small');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('works for the rest of the visit when storage is blocked', () => {
    const store = make(blockedStorage);
    expect(store.get()).toBe('small');
    expect(() => store.set('large')).not.toThrow();
    expect(store.get()).toBe('large');
  });

  it('only works out the fallback when it is needed', () => {
    const fallback = vi.fn(() => 'small' as const);
    window.localStorage.setItem('test:size', 'large');
    createPreferenceStore<Size>({
      storage: browserStorage,
      key: 'test:size',
      isValid: isSize,
      fallback,
    }).get();
    expect(fallback).not.toHaveBeenCalled();
  });
});
