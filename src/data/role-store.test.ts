import type { KeyValueStorage } from './key-value-storage';
import { DEFAULT_ROLE, createRoleStore } from './role-store';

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

describe('role store', () => {
  it('defaults to Owner when nothing is saved', () => {
    expect(createRoleStore(browserStorage).getRole()).toBe(DEFAULT_ROLE);
    expect(DEFAULT_ROLE).toBe('owner');
  });

  it('remembers the chosen role after a refresh', () => {
    createRoleStore(browserStorage).setRole('guest');
    expect(createRoleStore(browserStorage).getRole()).toBe('guest');
  });

  it('ignores a saved value that is not a real role', () => {
    window.localStorage.setItem('team-planner:v1:role', 'admin');
    expect(createRoleStore(browserStorage).getRole()).toBe('owner');
  });

  it('tells subscribers when the role changes, until they unsubscribe', () => {
    const store = createRoleStore(browserStorage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setRole('member');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setRole('guest');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  describe('when storage is blocked', () => {
    it('carries on without error and starts as Owner', () => {
      const store = createRoleStore(blockedStorage);
      expect(store.getRole()).toBe('owner');
      expect(() => store.setRole('member')).not.toThrow();
    });

    it('still lets the role be switched for the rest of the visit', () => {
      const store = createRoleStore(blockedStorage);
      store.setRole('guest');
      expect(store.getRole()).toBe('guest');
    });
  });
});
