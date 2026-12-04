import type { KeyValueStorage } from './key-value-storage';
import { DEFAULT_ROLE, createRoleStore } from './role-store';

const browserStorage: KeyValueStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

describe('role store', () => {
  it('defaults to Owner when nothing is saved', () => {
    expect(createRoleStore(browserStorage).load()).toBe(DEFAULT_ROLE);
    expect(DEFAULT_ROLE).toBe('owner');
  });

  it('remembers the chosen role after a refresh', () => {
    createRoleStore(browserStorage).save('guest');
    expect(createRoleStore(browserStorage).load()).toBe('guest');
  });

  it('ignores a saved value that is not a real role', () => {
    window.localStorage.setItem('team-planner:v1:role', 'admin');
    expect(createRoleStore(browserStorage).load()).toBe('owner');
  });

  it('carries on without error when storage is blocked', () => {
    const blocked: KeyValueStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    const store = createRoleStore(blocked);

    expect(() => store.save('member')).not.toThrow();
    expect(store.load()).toBe('owner');
  });
});
